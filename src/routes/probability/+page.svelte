<script lang="ts">
	import {
		Badge,
		Button,
		Callout,
		CitationTag,
		Disclosure,
		Icon,
		Kbd,
		Panel,
		PresetMenu,
		RichText,
		Select,
		StepControls,
		Stepper,
		Tabs,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { hasErrors } from '$lib/theory/diagnostics';
	import {
		atomicEventText,
		chainRule,
		checkIndependence,
		conditionalProbability,
		describeEvent,
		eventFacts,
		factorize,
		parseJointText,
		rowsMatching
	} from '$lib/theory/probability';
	import { tool } from '$lib/tools/catalog/probability';
	import CrossTable from '$lib/tools/probability/CrossTable.svelte';
	import DistTable from '$lib/tools/probability/DistTable.svelte';
	import JointTable from '$lib/tools/probability/JointTable.svelte';
	import TableEditor from '$lib/tools/probability/TableEditor.svelte';
	import { NOTES, QUESTIONS } from '$lib/tools/probability/content';
	import { describeMarginalStep, describeStage } from '$lib/tools/probability/describe';
	import { PROBABILITY_PRESETS, matchPreset, presetById } from '$lib/tools/probability/presets';
	import {
		completeProbabilityState,
		defaultProbabilityState,
		isSavedProbabilityState,
		type ProbabilityScenario,
		type ProbabilityTab,
		type SavedProbabilityState
	} from '$lib/tools/probability/state';
	import {
		assignmentText,
		conditionalTitle,
		conditionalView,
		evidenceText,
		fmt,
		freeValuesText,
		marginalView,
		normalizeChoices,
		rowMarks,
		selectTitle,
		sizeText,
		sumText,
		tableCounts,
		tableTitle
	} from '$lib/tools/probability/view';
	import { syncToHash } from '$lib/url-state';

	/** A label as a sentence: a period unless it ends in one already (or ? or !). */
	const sentence = (t: string) => (/[.?!]$/.test(t) ? t : `${t}.`);

	const initial = defaultProbabilityState();

	let text = $state(initial.table);
	let validText = $state(initial.table);
	let tab = $state<ProbabilityTab>(initial.tab);
	let keep = $state(initial.keep);
	let query = $state(initial.query);
	let evidence = $state<Record<string, string>>(initial.evidence);
	let a = $state(initial.a);
	let b = $state(initial.b);
	let x = $state(initial.x);
	let y = $state(initial.y);
	let given = $state(initial.given);
	let order = $state(initial.order);
	let row = $state(initial.row);

	const parsed = $derived(parseJointText(text));
	const textHasErrors = $derived(hasErrors(parsed.diagnostics));
	const valid = $derived(parseJointText(validText));
	const joint = $derived(valid.joint!);
	const texts = $derived(valid.texts);

	const raw = $derived<ProbabilityScenario>({
		table: validText,
		tab,
		keep,
		query,
		evidence,
		a,
		b,
		x,
		y,
		given,
		order,
		row
	});
	const s = $derived(normalizeChoices(joint, raw));
	const names = $derived(joint.variables.map((v) => v.name));

	// Views (recomputed when the table or a choice changes, not per step).
	const m = $derived(marginalView(joint, s.keep));
	const cond = $derived(conditionalView(joint, s.query, s.evidence));
	const facts = $derived(eventFacts(joint, s.a, s.b));
	const ind = $derived(names.length > 1 ? checkIndependence(joint, s.x, s.y, s.given) : null);
	const counts = $derived(tableCounts(joint, s.x, s.y, s.given));
	const chain = $derived(chainRule(joint, s.order, s.row));
	const factors = $derived(factorize(joint, s.order));

	const total = $derived(
		tab === 'marginal' ? m.entries.length : tab === 'conditional' ? cond.stages.length : 1
	);
	const stepper = new Stepper(() => total, { speed: 1 });
	const step = $derived(stepper.index);
	const marks = $derived(rowMarks(joint, s, step));

	syncToHash<SavedProbabilityState>(() => ({ ...s, table: validText, step }), {
		validate: isSavedProbabilityState,
		onLoad(saved) {
			const c = completeProbabilityState(saved);
			load(c);
			stepper.set(c.step);
		}
	});

	const preset = $derived(matchPreset(s) ?? null);

	function load(c: ProbabilityScenario) {
		stepper.pause();
		text = c.table;
		validText = c.table;
		tab = c.tab;
		keep = c.keep;
		query = c.query;
		evidence = c.evidence;
		a = c.a;
		b = c.b;
		x = c.x;
		y = c.y;
		given = c.given;
		order = c.order;
		row = c.row;
	}

	function loadPreset(p: Preset<ProbabilityScenario>) {
		load(p.value);
		stepper.set(0);
	}

	function openPreset(id: string) {
		const p = presetById(id);
		if (p) loadPreset(p);
	}

	function editText(value: string) {
		text = value;
		if (hasErrors(parseJointText(value).diagnostics) || value === validText) return;
		validText = value;
		stepper.set(0);
	}

	function setTab(id: string) {
		tab = id as ProbabilityTab;
		stepper.set(0);
	}

	const toggle = (list: readonly string[], name: string) =>
		list.includes(name) ? list.filter((n) => n !== name) : [...list, name];

	function toggleKeep(name: string) {
		const next = toggle(s.keep, name);
		if (next.length) keep = next;
		stepper.set(0);
	}

	function toggleQuery(name: string) {
		const next = toggle(s.query, name);
		if (!next.length) return;
		query = next;
		const ev = { ...s.evidence };
		delete ev[name];
		evidence = ev;
		stepper.set(0);
	}

	function setEvidence(name: string, value: string) {
		const ev = { ...s.evidence };
		if (value) ev[name] = value;
		else delete ev[name];
		evidence = ev;
		query = s.query.filter((q) => q !== name);
		stepper.set(0);
	}

	function toggleEvent(which: 'a' | 'b', r: number) {
		const list = which === 'a' ? s.a : s.b;
		const next = list.includes(r) ? list.filter((x) => x !== r) : [...list, r];
		if (which === 'a') a = next;
		else b = next;
	}

	function setEvent(which: 'a' | 'b', key: string) {
		if (key === '') return;
		const rows =
			key === '*'
				? []
				: rowsMatching(joint, { [key.split('=')[0]]: key.split('=').slice(1).join('=') });
		if (which === 'a') a = rows;
		else b = rows;
	}

	function setOrderAt(i: number, name: string) {
		const next = [...s.order];
		const j = next.indexOf(name);
		[next[i], next[j]] = [next[j], next[i]];
		order = next;
	}

	const tabs = $derived([
		{ id: 'marginal', label: 'Marginal' },
		{ id: 'conditional', label: 'Conditional' },
		{ id: 'events', label: 'Events' },
		{ id: 'independence', label: 'Independence', disabled: names.length < 2 },
		{ id: 'chain', label: 'Chain rule', disabled: names.length < 2 }
	]);

	const eventOptions = $derived([
		{ value: '', label: 'Choose…' },
		{ value: '*', label: 'Clear' },
		...joint.variables.flatMap((v) =>
			v.values.map((val) => ({ value: `${v.name}=${val}`, label: `${v.name} = ${val}` }))
		)
	]);
	const variableOptions = $derived(names.map((n) => ({ value: n, label: n })));
	const rowOptions = $derived(
		joint.p.map((_, r) => ({ value: r, label: atomicEventText(joint, r) }))
	);

	const stageNames: Record<string, string> = {
		select: 'Select',
		'sum-out': 'Sum out',
		total: 'Sum',
		renormalize: 'Renormalize'
	};
	const stage = $derived(cond.stages[Math.min(step, cond.stages.length - 1)]);
	const stageIndex = (name: string) => cond.stages.indexOf(name as never);

	const pairs = (d: typeof cond.dist) =>
		d.entries.map((e, i) => {
			const qa = Object.fromEntries(d.query.map((v, k) => [v.name, e.values[k]]));
			const cp = conditionalProbability(joint, qa, d.evidence);
			return { label: assignmentText(d.query, e.values), cp, i };
		});

	const fullChain = $derived(
		s.order
			.map((n, i) => (i === 0 ? `P(${n})` : `P(${n} | ${s.order.slice(0, i).join(', ')})`))
			.join(' ')
	);
	const shortChain = $derived(
		factors
			.map((f) =>
				f.parents.length ? `P(${f.variable} | ${f.parents.join(', ')})` : `P(${f.variable})`
			)
			.join(' ')
	);
	const fullCount = $derived(factors.reduce((n, f) => n + f.fullCount, 0));
	const shortCount = $derived(factors.reduce((n, f) => n + f.count, 0));
	const short = $derived(
		chainRule(
			joint,
			s.order,
			s.row,
			factors.map((f) => f.parents)
		)
	);
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu
			presets={PROBABILITY_PRESETS}
			selected={preset?.id ?? null}
			onselect={loadPreset}
			align="end"
		/>
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<div class="layout">
			<Panel title="Joint distribution" subtitle={sizeText(joint)}>
				{#if preset}
					<div class="preset-note">
						<p><strong>{sentence(preset.label)}</strong> {preset.description}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}
				<JointTable
					{joint}
					{texts}
					title={tableTitle(joint.variables)}
					{marks}
					events={tab === 'events' ? { a: s.a, b: s.b, ontoggle: toggleEvent } : undefined}
				/>
				{#if textHasErrors}
					<Callout tone="warn">
						The table text has errors (listed under the editor). The views show the last table
						without errors.
					</Callout>
				{/if}
				<div class="edit">
					<Disclosure summary="Edit table" openSummary="Hide table text" variant="boxed">
						<TableEditor {text} diagnostics={parsed.diagnostics} oninput={editText} />
					</Disclosure>
				</div>
			</Panel>

			<Panel title="Compute" padding="md">
				<Tabs {tabs} value={tab} label="Computation" onchange={setTab}>
					{#snippet children(id)}
						{#if id === 'marginal'}
							<div class="pane">
								<fieldset class="choices">
									<legend>Keep</legend>
									{#each names as n (n)}
										<label class="check">
											<input
												type="checkbox"
												checked={s.keep.includes(n)}
												disabled={s.keep.length === 1 && s.keep.includes(n)}
												onchange={() => toggleKeep(n)}
											/>
											{n}
										</label>
									{/each}
								</fieldset>
								<p class="hint">
									Summing out {names.filter((n) => !s.keep.includes(n)).join(', ') || 'nothing'}.
									<CitationTag cite={{ deck: 'probability', slide: 18 }} />
								</p>
								<StepControls {stepper} ariaLabel="Marginal entries" noun="Entry" showSpeed={false}>
									{#snippet label(i)}{describeMarginalStep(joint, texts, m, i)}{/snippet}
								</StepControls>
								<div class="results">
									<DistTable
										title={tableTitle(m.variables)}
										rows={m.entries.map((e, i) => ({
											label: assignmentText(m.variables, e.values),
											value: fmt(e.value),
											mark: i === step
										}))}
									/>
									{#if joint.variables.length === 2}
										<CrossTable
											{joint}
											{texts}
											activeRows={m.entries[step]?.rows ?? []}
											activeSum={m.variables.length === 1
												? {
														axis: m.variables[0].name === names[0] ? 'row' : 'col',
														index: step
													}
												: null}
										/>
									{/if}
								</div>
								<ol class="sums">
									{#each m.entries as e, i (i)}
										<li class:current={i === step}>
											P({assignmentText(m.variables, e.values)}) = {sumText(texts, e.rows)} = {fmt(
												e.value
											)}
										</li>
									{/each}
								</ol>
							</div>
						{:else if id === 'conditional'}
							{@const d = cond.dist}
							<div class="pane">
								<div class="row-controls">
									<fieldset class="choices">
										<legend>Query</legend>
										{#each names as n (n)}
											<label class="check">
												<input
													type="checkbox"
													checked={s.query.includes(n)}
													disabled={s.query.length === 1 && s.query.includes(n)}
													onchange={() => toggleQuery(n)}
												/>
												{n}
											</label>
										{/each}
									</fieldset>
									<div class="evidence">
										{#each joint.variables.filter((v) => !s.query.includes(v.name)) as v (v.name)}
											<Select
												label="Evidence: {v.name}"
												size="sm"
												options={[
													{ value: '', label: 'not observed' },
													...v.values.map((val) => ({ value: val, label: `${v.name} = ${val}` }))
												]}
												value={s.evidence[v.name] ?? ''}
												onchange={(val) => setEvidence(v.name, val)}
											/>
										{/each}
									</div>
								</div>
								<StepControls {stepper} ariaLabel="Normalization trick" showSpeed={false}>
									{#snippet label(i)}{describeStage(
											joint,
											texts,
											d,
											cond.stages[Math.min(i, cond.stages.length - 1)]
										)}{/snippet}
								</StepControls>
								<div class="stages">
									<div class="stage" class:current={stage === 'select'}>
										<p class="stage-name">1. {stageNames.select}</p>
										<DistTable
											title={selectTitle(joint, d)}
											rows={d.selected.map((sel) => ({
												label: freeValuesText(joint, d.evidence, sel.row),
												value: texts[sel.row]
											}))}
										/>
									</div>
									{#if d.hidden.length}
										<div
											class="stage"
											class:current={stage === 'sum-out'}
											class:later={step < stageIndex('sum-out')}
										>
											<p class="stage-name">2. Sum out {d.hidden.map((v) => v.name).join(', ')}</p>
											<DistTable
												title={`${d.query.map((v) => v.name).join(', ')}, ${Object.entries(
													d.evidence
												)
													.map(([k, v]) => `${k} = ${v}`)
													.join(', ')}`}
												rows={d.summed.map((e) => ({
													label: assignmentText(d.query, e.values),
													value: fmt(e.value)
												}))}
											/>
										</div>
									{/if}
									<div
										class="stage"
										class:current={stage === 'total' || stage === 'renormalize'}
										class:later={step < stageIndex('total')}
									>
										<p class="stage-name">
											{d.hidden.length ? 3 : 2}. {stageNames.renormalize}
										</p>
										<DistTable
											title={conditionalTitle(d)}
											rows={d.entries.map((e) => ({
												label: assignmentText(d.query, e.values),
												value: step >= stageIndex('renormalize') ? fmt(e.value) : '?'
											}))}
											footer={{
												label: `sum = ${evidenceText(d)}`,
												value: step >= stageIndex('total') ? fmt(d.total) : '?'
											}}
										/>
									</div>
								</div>
								{#if d.total > 0 && step >= stageIndex('renormalize')}
									<ul class="formulas" aria-label="Each entry">
										{#each pairs(d) as p (p.i)}
											<li>
												P({p.label} | {Object.entries(d.evidence)
													.map(([k, v]) => `${k} = ${v}`)
													.join(', ') || 'True'}) = {fmt(p.cp.joint)} / {fmt(p.cp.evidence)} =
												<strong>{fmt(p.cp.value)}</strong>
											</li>
										{/each}
									</ul>
								{:else if !(d.total > 0)}
									<Callout tone="warn">
										{evidenceText(d)} = 0: the conditional distribution is not defined.
									</Callout>
								{/if}
								<p class="cite-row">
									<CitationTag cite={{ deck: 'probability', slide: 19 }} />
									<CitationTag cite={{ deck: 'probability', slide: [22, 23] }} />
								</p>
							</div>
						{:else if id === 'events'}
							<div class="pane">
								<p class="hint">
									An event is a set of atomic events: tick them in the A and B columns of the table,
									or start from one value.
								</p>
								<div class="row-controls">
									<Select
										label="Set A to"
										size="sm"
										options={eventOptions}
										value=""
										onchange={(v) => setEvent('a', v)}
									/>
									<Select
										label="Set B to"
										size="sm"
										options={eventOptions}
										value=""
										onchange={(v) => setEvent('b', v)}
									/>
								</div>
								<dl class="facts">
									<div class="wide">
										<dt><Badge tone={0}>A</Badge></dt>
										<dd>{describeEvent(joint, s.a)}</dd>
									</div>
									<div class="wide">
										<dt><Badge tone={2}>B</Badge></dt>
										<dd>{describeEvent(joint, s.b)}</dd>
									</div>
									<div>
										<dt>P(A), P(B)</dt>
										<dd>{fmt(facts.pA)}, {fmt(facts.pB)}</dd>
									</div>
									<div>
										<dt>P(¬A) = 1 − P(A)</dt>
										<dd>{fmt(facts.pNotA)}</dd>
									</div>
									<div>
										<dt>P(A ∧ B)</dt>
										<dd>{fmt(facts.pAandB)}</dd>
									</div>
									<div>
										<dt>P(A ∨ B) = P(A) + P(B) − P(A ∧ B)</dt>
										<dd>
											{fmt(facts.pA)} + {fmt(facts.pB)} − {fmt(facts.pAandB)} = {fmt(facts.pAorB)}
										</dd>
									</div>
									<div>
										<dt>P(A | B) = P(A ∧ B) / P(B)</dt>
										<dd>
											{facts.pB > 0
												? `${fmt(facts.pAandB)} / ${fmt(facts.pB)} = ${fmt(facts.pAgivenB)}`
												: 'not defined: P(B) = 0'}
										</dd>
									</div>
									<div>
										<dt>Product rule: P(A, B) = P(A | B) P(B) = P(B | A) P(A)</dt>
										<dd>
											{facts.pB > 0 && facts.pA > 0
												? `${fmt(facts.pAgivenB)} × ${fmt(facts.pB)} = ${fmt(facts.pBgivenA)} × ${fmt(facts.pA)} = ${fmt(facts.pAandB)}`
												: '—'}
										</dd>
									</div>
								</dl>
								<div class="verdicts">
									<Callout tone="info" plain>
										{#if facts.mutuallyExclusive}
											<strong>Mutually exclusive:</strong> no atomic event is in both, so P(A ∨ B) =
											P(A) + P(B) = {fmt(facts.pA + facts.pB)}.
										{:else}
											<strong>Not mutually exclusive:</strong> they share atomic events with P(A ∧
											B) =
											{fmt(facts.pAandB)}.
										{/if}
									</Callout>
									<Callout tone={facts.independent ? 'success' : 'warn'} plain>
										<strong>{facts.independent ? 'Independent' : 'Not independent'}:</strong>
										P(A ∧ B) = {fmt(facts.pAandB)}
										{facts.independent ? '=' : '≠'} P(A) P(B) = {fmt(facts.pA)} × {fmt(facts.pB)} = {fmt(
											facts.pA * facts.pB
										)}.
									</Callout>
								</div>
								<p class="cite-row">
									<CitationTag cite={{ deck: 'probability', slide: [11, 12] }} />
									<CitationTag cite={{ deck: 'probability', slide: 24 }} />
									<CitationTag cite={{ deck: 'probability', slide: 26 }} />
								</p>
							</div>
						{:else if id === 'independence' && ind}
							<div class="pane">
								<div class="row-controls">
									<Select
										label="X"
										size="sm"
										options={variableOptions}
										value={s.x}
										onchange={(v) => {
											if (v === s.y) y = s.x;
											x = v;
											given = s.given.filter((g) => g !== v);
										}}
									/>
									<Select
										label="Y"
										size="sm"
										options={variableOptions}
										value={s.y}
										onchange={(v) => {
											if (v === s.x) x = s.y;
											y = v;
											given = s.given.filter((g) => g !== v);
										}}
									/>
									<fieldset class="choices">
										<legend>Given</legend>
										{#each names.filter((n) => n !== s.x && n !== s.y) as n (n)}
											<label class="check">
												<input
													type="checkbox"
													checked={s.given.includes(n)}
													onchange={() => (given = toggle(s.given, n))}
												/>
												{n}
											</label>
										{:else}
											<span class="hint">no other variables</span>
										{/each}
									</fieldset>
								</div>
								<Callout tone={ind.independent ? 'success' : 'warn'}>
									<strong>
										{s.x} and {s.y} are {ind.independent ? '' : 'not '}{s.given.length
											? `conditionally independent given ${s.given.join(', ')}`
											: 'independent'}.
									</strong>
									{#if s.given.length}
										{ind.independent
											? `P(${s.x}, ${s.y} | ${s.given.join(', ')}) = P(${s.x} | ${s.given.join(', ')}) P(${s.y} | ${s.given.join(', ')}) for every value.`
											: 'For some values the product differs.'}
									{:else}
										{ind.independent
											? `P(${s.x}, ${s.y}) = P(${s.x}) P(${s.y}) for every pair of values.`
											: 'For some pair of values P(x, y) ≠ P(x) P(y).'}
									{/if}
								</Callout>
								{#each ind.groups as g, gi (gi)}
									{@const zText = s.given.map((n, k) => `${n} = ${g.given[k]}`).join(', ')}
									<div class="group">
										{#if s.given.length}
											<p class="group-title">
												Given {zText} (P = {fmt(g.pz)}){g.skipped ? ': P = 0, skipped' : ''}
											</p>
										{/if}
										{#if !g.skipped}
											<div class="scroll">
												<table class="checks">
													<thead>
														<tr>
															<th scope="col">{s.x}</th>
															<th scope="col">{s.y}</th>
															<th scope="col">P(x, y{zText ? ' | z' : ''})</th>
															<th scope="col"
																>P(x{zText ? ' | z' : ''}) P(y{zText ? ' | z' : ''})</th
															>
															<th scope="col"><span class="visually-hidden">Equal</span></th>
														</tr>
													</thead>
													<tbody>
														{#each g.cells as c, ci (ci)}
															<tr class:differs={!c.equal}>
																<td>{c.x}</td>
																<td>{c.y}</td>
																<td class="num">{fmt(c.pxy)}</td>
																<td class="num">{fmt(c.px)} × {fmt(c.py)} = {fmt(c.product)}</td>
																<td class="mark">
																	{#if c.equal}<Icon name="check" /><span class="visually-hidden"
																			>equal</span
																		>{:else}<Icon name="x" /><span class="visually-hidden"
																			>not equal</span
																		>{/if}
																</td>
															</tr>
														{/each}
													</tbody>
												</table>
											</div>
										{/if}
									</div>
								{/each}
								<p class="counts">
									Numbers to represent {s.given.length
										? `P(${s.x}, ${s.y}, ${s.given.join(', ')})`
										: `P(${s.x}, ${s.y})`}: the full table needs {counts.fullText};
									{s.given.length
										? `P(${s.given.join(', ')}) P(${s.x} | ${s.given.join(', ')}) P(${s.y} | ${s.given.join(', ')})`
										: `P(${s.x}) P(${s.y})`}
									needs {counts.factoredText}{ind.independent
										? '.'
										: ', but that product does not equal this table.'}
								</p>
								<p class="hint">
									Equal means within 0.000001 (typed numbers are rounded).
									<CitationTag cite={{ deck: 'probability', slide: [26, 29] }} />
								</p>
							</div>
						{:else if id === 'chain'}
							<div class="pane">
								<div class="row-controls">
									{#each s.order as n, i (i)}
										<Select
											label="X{i + 1}"
											size="sm"
											options={variableOptions}
											value={n}
											onchange={(v) => setOrderAt(i, v)}
										/>
									{/each}
								</div>
								<div class="row-controls">
									<Select
										label="Atomic event"
										size="sm"
										options={rowOptions}
										value={s.row}
										onchange={(v) => (row = v)}
									/>
								</div>
								<p class="formula">
									<span class="lhs">P({s.order.join(', ')})</span> = {fullChain}
								</p>
								<ol class="factors">
									{#each chain.factors as f, i (i)}
										<li>
											P({f.variable} = {f.value}{f.given.length
												? ` | ${f.given.map((g, k) => `${g} = ${f.givenValues[k]}`).join(', ')}`
												: ''}) = <strong>{fmt(f.probability)}</strong>
										</li>
									{/each}
								</ol>
								<p class="product">
									Product: {chain.factors.map((f) => fmt(f.probability)).join(' × ')} = {fmt(
										chain.product
									)}, the table entry {texts[s.row]}.
								</p>
								<h3 class="sub">With the table’s conditional independences</h3>
								<p class="formula">
									<span class="lhs">P({s.order.join(', ')})</span> = {shortChain}
								</p>
								<ul class="factor-counts">
									{#each factors as f (f.variable)}
										<li>
											{f.parents.length
												? `P(${f.variable} | ${f.parents.join(', ')})`
												: `P(${f.variable})`}:
											<strong>{f.count}</strong>
											{f.count === 1 ? 'number' : 'numbers'}{f.count < f.fullCount
												? ` (instead of ${f.fullCount}: ${f.predecessors
														.filter((p) => !f.parents.includes(p))
														.join(', ')} dropped)`
												: ''}
										</li>
									{/each}
								</ul>
								<p class="counts">
									{factors.map((f) => f.count).join(' + ')} = <strong>{shortCount}</strong> numbers
									instead of {factors.map((f) => f.fullCount).join(' + ')} = {fullCount}. Product
									for this atomic event: {short.factors.map((f) => fmt(f.probability)).join(' × ')} =
									{fmt(short.product)}.
								</p>
								<p class="hint">
									A factor keeps the smallest set of earlier variables S for which the table gives
									P(Xᵢ | X₁, …, Xᵢ₋₁) = P(Xᵢ | S) for every value; among sets of the same size, the
									one with variables earlier in the order.
									<CitationTag cite={{ deck: 'probability', slide: [25, 29] }} />
								</p>
							</div>
						{/if}
					{/snippet}
				</Tabs>
				{#if tab === 'marginal' || tab === 'conditional'}
					<p class="keys">
						With focus in the tool: <Kbd>←</Kbd>
						<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
						<Kbd>End</Kbd> first and last.
					</p>
				{/if}
			</Panel>
		</div>

		<Panel title="From the slides">
			<div class="notes">
				{#each NOTES as note (note.id)}
					<section class="note" aria-labelledby="note-{note.id}">
						<h3 id="note-{note.id}">{note.title}</h3>
						<CitationTag cite={note.cite} />
						<ul>
							{#each note.points as point, i (i)}
								<li><RichText text={point} /></li>
							{/each}
						</ul>
					</section>
				{/each}
			</div>
		</Panel>

		<Panel title="Questions from the slides">
			<div class="questions">
				{#each QUESTIONS as q (q.id)}
					<div class="question">
						<p class="q"><RichText text={q.question} /></p>
						<CitationTag cite={q.cite} />
						<Disclosure openSummary="Hide answer">
							<p><RichText text={q.answer} /></p>
							{#if q.preset}
								{@const p = q.preset}
								<Button size="sm" onclick={() => openPreset(p.id)}>
									{#snippet icon()}<Icon name="play" />{/snippet}
									Load “{p.label}”
								</Button>
							{/if}
						</Disclosure>
					</div>
				{/each}
			</div>
		</Panel>
	</div>
</ToolPage>

<style>
	.tool {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.tool:focus {
		outline: none;
	}
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.layout {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		}
	}
	.preset-note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		margin-bottom: var(--space-3);
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accent);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accent-soft);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.preset-note p {
		margin: 0;
	}
	.edit {
		margin-top: var(--space-3);
	}
	.pane {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		padding-top: var(--space-3);
	}
	.choices {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-3);
		margin: 0;
		padding: 0;
		border: none;
	}
	.choices legend {
		float: left;
		margin-right: var(--space-2);
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.check {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
		font-size: var(--text-sm);
	}
	.row-controls {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-3);
	}
	.evidence {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
	}
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.6;
	}
	.results {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: var(--space-4);
	}
	.sums,
	.factors,
	.factor-counts,
	.formulas {
		margin: 0;
		padding-left: 1.3rem;
		font-size: var(--text-sm);
		line-height: 1.7;
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
	}
	.sums li.current {
		font-weight: 600;
	}
	.stages {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: var(--space-3);
	}
	.stage {
		padding: var(--space-2);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		min-width: 0;
		max-width: 100%;
	}
	.stage.current {
		border-color: var(--active);
		box-shadow: 0 0 0 1px var(--active);
	}
	.stage.later {
		opacity: 0.45;
	}
	.stage-name {
		margin: 0 0 var(--space-1);
		color: var(--text-2);
		font-size: var(--text-xs);
		font-weight: 600;
		letter-spacing: 0.03em;
	}
	.cite-row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0;
	}
	.facts {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
		gap: var(--space-2) var(--space-4);
		margin: 0;
	}
	.facts div {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.facts .wide {
		grid-column: 1 / -1;
		flex-direction: row;
		align-items: baseline;
		gap: var(--space-2);
	}
	.facts dt {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.facts dd {
		margin: 0;
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
	}
	.verdicts {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}
	.group-title {
		margin: 0 0 var(--space-1);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.scroll {
		position: relative;
		max-width: 100%;
		overflow-x: auto;
	}
	.checks {
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	.checks th,
	.checks td {
		padding: 3px var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	.checks th {
		border-bottom-color: var(--border-strong);
		font-weight: 600;
	}
	.checks .num {
		text-align: right;
	}
	.checks .mark {
		color: var(--accept);
	}
	.checks tr.differs td {
		background: var(--reject-soft);
	}
	.checks tr.differs .mark {
		color: var(--reject);
	}
	.counts,
	.product {
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	.formula {
		margin: 0;
		font-family: var(--font-serif);
		font-size: var(--text-base);
		overflow-wrap: anywhere;
	}
	.sub {
		margin: var(--space-2) 0 0;
		font-size: var(--text-base);
	}
	.keys {
		margin: var(--space-3) 0 0;
		color: var(--text-3);
		font-size: var(--text-sm);
		line-height: 1.8;
	}
	@media (hover: none) {
		.keys {
			display: none;
		}
	}
	.notes {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
	}
	@media (min-width: 900px) {
		.notes {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (min-width: 1280px) {
		.notes {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
	}
	.note h3 {
		margin: 0;
		font-size: var(--text-lg);
	}
	.note ul {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.note li + li {
		margin-top: var(--space-1);
	}
	.questions {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4) var(--space-5);
	}
	@media (min-width: 900px) {
		.questions {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.question {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		min-width: 0;
	}
	.q {
		margin: 0;
		font-weight: 500;
	}
	.question :global(.disclosure) {
		align-self: stretch;
	}
	.question :global(.content) {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
	}
	.question :global(.content p) {
		margin: 0;
		font-size: var(--text-sm);
	}
</style>
