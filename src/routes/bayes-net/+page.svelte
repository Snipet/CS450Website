<script lang="ts">
	import {
		Button,
		Callout,
		CitationTag,
		Disclosure,
		Icon,
		IconButton,
		Kbd,
		Panel,
		PresetMenu,
		RichText,
		SegmentedControl,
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
		CAR_ROLES,
		MJABE_NET,
		constructNetwork,
		enumerate,
		isIndependent,
		isQuantified,
		networkPaths,
		nodeOf,
		nonDescendantRule,
		parameterCounts,
		parseNetwork,
		valueText,
		variableText,
		type NetAssignment
	} from '$lib/theory/probability';
	import { tool } from '$lib/tools/catalog/bayes-net';
	import CptTables from '$lib/tools/bayes-net/CptTables.svelte';
	import NetworkEditor from '$lib/tools/bayes-net/NetworkEditor.svelte';
	import NetworkGraph, { type NodeLook } from '$lib/tools/bayes-net/NetworkGraph.svelte';
	import { NOTES, QUESTIONS } from '$lib/tools/bayes-net/content';
	import { describeConstructionStep, describeInferenceStep } from '$lib/tools/bayes-net/describe';
	import { BAYES_NET_PRESETS, matchPreset, presetById } from '$lib/tools/bayes-net/presets';
	import { networkPositions, networkScene } from '$lib/tools/bayes-net/scene';
	import {
		completeBayesNetState,
		defaultBayesNetState,
		isSavedBayesNetState,
		type BayesNetScenario,
		type NetTab,
		type SavedBayesNetState
	} from '$lib/tools/bayes-net/state';
	import {
		constructionAt,
		equationText,
		fmt,
		inferenceSteps,
		jointView,
		knownPositions,
		listText,
		normalizeNetChoices,
		pathArcs,
		questionText,
		termAssignment,
		tripleText,
		usableTab,
		usedRows,
		valuesText
	} from '$lib/tools/bayes-net/view';
	import { syncToHash } from '$lib/url-state';

	/** A label as a sentence: a period unless it ends in one already (or ? or !). */
	const sentence = (t: string) => (/[.?!]$/.test(t) ? t : `${t}.`);

	const initial = defaultBayesNetState();
	const MJABE = parseNetwork(MJABE_NET).net!;

	let text = $state(initial.network);
	let validText = $state(initial.network);
	let tab = $state<NetTab>(initial.tab);
	let xs = $state(initial.xs);
	let ys = $state(initial.ys);
	let given = $state(initial.given);
	let assignment = $state<Record<string, boolean>>(initial.assignment);
	let query = $state(initial.query);
	let evidence = $state<Record<string, boolean>>(initial.evidence);
	let ordering = $state(initial.ordering);
	let pathChoice = $state<number | null>(null);
	/** The preset last loaded (wins when several presets match). */
	let chosen = $state<string | null>(null);

	const parsed = $derived(parseNetwork(text));
	const textHasErrors = $derived(hasErrors(parsed.diagnostics));
	const net = $derived(parseNetwork(validText).net!);
	const names = $derived(net.nodes.map((n) => n.name));
	const quantified = $derived(isQuantified(net));

	const s = $derived(
		normalizeNetChoices(net, {
			network: validText,
			tab,
			xs,
			ys,
			given,
			assignment,
			query,
			evidence,
			ordering
		})
	);

	// Computations (recomputed when the network or a choice changes, not per step).
	const counts = $derived(parameterCounts(net));
	const independent = $derived(isIndependent(net, s.xs, s.ys, s.given));
	const paths = $derived(networkPaths(net, s.xs, s.ys, s.given));
	const rule = $derived(nonDescendantRule(net, s.xs, s.ys, s.given));
	const joint = $derived(quantified ? jointView(net, s.assignment) : null);
	const inference = $derived(quantified ? enumerate(net, s.query, s.evidence) : null);
	const enumeration = $derived(inference?.result ?? null);
	const infSteps = $derived(enumeration ? inferenceSteps(enumeration) : []);
	const construction = $derived(constructNetwork(net, s.ordering));

	const total = $derived(
		tab === 'inference' ? Math.max(1, infSteps.length) : tab === 'ordering' ? 2 * names.length : 1
	);
	const stepper = new Stepper(() => total, { speed: 1.5 });
	const step = $derived(stepper.index);

	syncToHash<SavedBayesNetState>(() => ({ ...s, network: validText, step }), {
		validate: isSavedBayesNetState,
		onLoad(saved) {
			const c = completeBayesNetState(saved);
			load(c);
			stepper.set(c.step);
		}
	});

	const preset = $derived(matchPreset(s, chosen) ?? null);
	const roles = $derived(
		names.every((n) => n in CAR_ROLES) && names.length === Object.keys(CAR_ROLES).length
	);

	function load(c: BayesNetScenario) {
		stepper.pause();
		text = c.network;
		validText = c.network;
		tab = usableTab(parseNetwork(c.network).net!, c.tab);
		xs = c.xs;
		ys = c.ys;
		given = c.given;
		assignment = c.assignment;
		query = c.query;
		evidence = c.evidence;
		ordering = c.ordering;
		pathChoice = null;
	}

	function loadPreset(p: Preset<BayesNetScenario>) {
		load(p.value);
		chosen = p.id;
		stepper.last();
	}

	function openPreset(id: string) {
		const p = presetById(id);
		if (p) loadPreset(p);
	}

	function editText(value: string) {
		text = value;
		const next = parseNetwork(value);
		if (hasErrors(next.diagnostics) || value === validText) return;
		validText = value;
		tab = usableTab(next.net!, tab);
		pathChoice = null;
		stepper.set(0);
	}

	function setTab(id: string) {
		tab = id as NetTab;
		stepper.set(0);
	}

	// ---------------- Independence ----------------
	type Role = '' | 'x' | 'y' | 'z';
	const roleOf = (n: string): Role =>
		s.xs.includes(n) ? 'x' : s.ys.includes(n) ? 'y' : s.given.includes(n) ? 'z' : '';
	function setRole(n: string, r: Role) {
		const drop = (l: readonly string[]) => l.filter((x) => x !== n);
		let nx = drop(s.xs);
		let ny = drop(s.ys);
		let nz = drop(s.given);
		if (r === 'x') nx = [...nx, n];
		if (r === 'y') ny = [...ny, n];
		if (r === 'z') nz = [...nz, n];
		if (!nx.length || !ny.length) return;
		xs = nx;
		ys = ny;
		given = nz;
		pathChoice = null;
	}
	const NEXT: Record<Role, Role> = { '': 'x', x: 'y', y: 'z', z: '' };
	const roleOptions: { value: Role; label: string; title: string }[] = [
		{ value: '', label: '–', title: 'Not part of the question' },
		{ value: 'x', label: 'X', title: 'Asked about (X)' },
		{ value: 'y', label: 'Y', title: 'Asked about (Y)' },
		{ value: 'z', label: 'Given', title: 'Observed (given)' }
	];
	const shownPath = $derived.by(() => {
		if (!paths.paths.length) return null;
		if (pathChoice !== null && pathChoice < paths.paths.length) return pathChoice;
		const active = paths.paths.findIndex((p) => p.active);
		return active >= 0 ? active : 0;
	});
	const pathEdges = $derived(pathArcs(shownPath === null ? null : paths.paths[shownPath]));

	// ---------------- Joint and inference ----------------
	function flip(n: string) {
		assignment = { ...s.assignment, [n]: !s.assignment[n] };
	}
	function setEvidence(n: string, v: '' | 'T' | 'F') {
		const ev: Record<string, boolean> = { ...s.evidence };
		if (v === '') delete ev[n];
		else ev[n] = v === 'T';
		evidence = ev;
		stepper.set(0);
	}
	function cycleEvidence(n: string) {
		if (n === s.query) return;
		const cur = s.evidence[n];
		setEvidence(n, cur === undefined ? 'T' : cur ? 'F' : '');
	}
	const infStep = $derived(infSteps[Math.min(step, infSteps.length - 1)]);
	const currentTerm = $derived(
		enumeration && infStep?.kind === 'term' ? termAssignment(enumeration, infStep.term) : null
	);
	const termRows = $derived(
		quantified && currentTerm ? usedRows(jointView(net, currentTerm).factors) : undefined
	);
	const evidenceOptions = [
		{ value: '' as const, label: '–' },
		{ value: 'T' as const, label: 'T' },
		{ value: 'F' as const, label: 'F' }
	];
	const half = $derived(enumeration ? enumeration.terms.length / 2 : 0);
	const termWindow = $derived.by(() => {
		if (!enumeration) return [0, 0];
		const n = enumeration.terms.length;
		const cur =
			infStep?.kind === 'term'
				? infStep.term
				: infStep?.kind === 'sum'
					? infStep.value
						? half - 1
						: n - 1
					: n - 1;
		if (n <= 32) return [0, n];
		const start = Math.max(0, Math.min(n - 32, cur - 16));
		return [start, start + 32];
	});

	// ---------------- Ordering ----------------
	const at = $derived(constructionAt(construction, step));
	function move(i: number, d: -1 | 1) {
		const next = [...s.ordering];
		const j = i + d;
		if (j < 0 || j >= next.length) return;
		[next[i], next[j]] = [next[j], next[i]];
		ordering = next;
		stepper.set(0);
	}

	// ---------------- Drawing ----------------
	const builtNet = $derived(construction.net);
	const scene = $derived(
		tab === 'ordering'
			? networkScene(builtNet, knownPositions(builtNet, net, [MJABE]) ?? networkPositions(builtNet))
			: networkScene(net, networkPositions(net))
	);

	const short = (n: string) => variableText(nodeOf(net, n)!);

	function look(n: string): NodeLook {
		const role = roles ? CAR_ROLES[n] : null;
		switch (tab) {
			case 'independence': {
				const r = roleOf(n);
				return {
					ring: r === 'x' ? 'x' : r === 'y' ? 'y' : null,
					fill: r === 'z' ? 'given' : role,
					badge: r === 'x' ? 'X' : r === 'y' ? 'Y' : null
				};
			}
			case 'counts':
				return { fill: role, badge: String(2 ** (nodeOf(net, n)?.parents.length ?? 0)) };
			case 'joint':
				return {
					fill: s.assignment[n] ? 'true' : 'false',
					badge: valueText(nodeOf(net, n)!, s.assignment[n])
				};
			case 'inference': {
				const ev = s.evidence[n];
				const term = currentTerm?.[n];
				return {
					ring: n === s.query ? 'query' : null,
					fill: ev === undefined ? null : ev ? 'true' : 'false',
					badge:
						ev !== undefined
							? ev
								? 'T'
								: 'F'
							: term !== undefined
								? term
									? 'T'
									: 'F'
								: n === s.query
									? '?'
									: null
				};
			}
			case 'ordering': {
				const added = at.added.has(n);
				const current = s.ordering[at.view.index] === n;
				return {
					hidden: !added,
					ring: current ? 'query' : null,
					badge: at.arcsFor.has(n)
						? String(construction.steps.find((x) => x.node === n)!.numbers)
						: null
				};
			}
		}
	}

	function edgeLook(from: string, to: string) {
		if (tab === 'independence') return pathEdges.get(`${from}→${to}`) ?? null;
		if (tab === 'ordering') {
			if (!at.arcsFor.has(to)) return 'hidden' as const;
			return s.ordering[at.view.index] === to && at.view.kind === 'arcs' ? ('new' as const) : null;
		}
		return null;
	}

	function nodeLabel(n: string): string {
		if (tab === 'independence') {
			const r = roleOf(n);
			const what = r === 'x' ? 'X' : r === 'y' ? 'Y' : r === 'z' ? 'given' : 'not in the question';
			return `${n}: ${what}. Press to change.`;
		}
		if (tab === 'joint') return `${n} = ${s.assignment[n] ? 'true' : 'false'}. Press to flip.`;
		if (tab === 'inference') {
			if (n === s.query) return `${n}: the query variable.`;
			const ev = s.evidence[n];
			return `${n}: ${ev === undefined ? 'unobserved' : ev ? 'observed true' : 'observed false'}. Press to change.`;
		}
		return n;
	}

	const onnodeclick = $derived(
		tab === 'independence'
			? (n: string) => setRole(n, NEXT[roleOf(n)])
			: tab === 'joint' && quantified
				? flip
				: tab === 'inference' && quantified
					? cycleEvidence
					: undefined
	);

	const tabs = $derived([
		{ id: 'independence', label: 'Independence' },
		{ id: 'counts', label: 'Numbers' },
		{ id: 'joint', label: 'Joint', disabled: !quantified },
		{ id: 'inference', label: 'Inference', disabled: !quantified },
		{ id: 'ordering', label: 'Ordering' }
	]);
	const graphTitle = $derived(
		tab === 'ordering' ? `Built from the ordering ${s.ordering.map(short).join(', ')}` : 'Network'
	);
	const graphLabel = $derived(
		`Bayesian network with ${names.length} nodes: ${net.nodes
			.map((n) => (n.parents.length ? `${n.name} (parents ${listText(n.parents)})` : n.name))
			.join('; ')}.`
	);
	const queryOptions = $derived(
		names.filter((n) => !(n in s.evidence)).map((n) => ({ value: n, label: n }))
	);
	const ev = (a: NetAssignment) => valuesText(net, a);
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu
			presets={BAYES_NET_PRESETS}
			selected={preset?.id ?? null}
			onselect={loadPreset}
			align="end"
		/>
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<Panel
			title={graphTitle}
			subtitle="{names.length} nodes, {tab === 'ordering'
				? construction.total
				: counts.total} numbers"
		>
			{#if preset}
				<div class="preset-note">
					<p><strong>{sentence(preset.label)}</strong> {preset.description}</p>
					{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
				</div>
			{/if}
			<NetworkGraph {scene} ariaLabel={graphLabel} {look} {edgeLook} {onnodeclick} {nodeLabel} />
			<div class="legend" aria-hidden="true">
				{#if tab === 'independence'}
					<span><i class="ring x"></i> X</span>
					<span><i class="ring y"></i> Y</span>
					<span><i class="dot given"></i> given (observed)</span>
					<span><i class="line active"></i> active path</span>
					<span><i class="line blocked"></i> blocked path</span>
				{:else if tab === 'joint'}
					<span><i class="dot true"></i> true</span>
					<span><i class="dot false"></i> false</span>
				{:else if tab === 'inference'}
					<span><i class="ring query"></i> query</span>
					<span><i class="dot true"></i> observed true</span>
					<span><i class="dot false"></i> observed false</span>
				{:else if tab === 'counts'}
					<span>Badge: 2ᵏ numbers for k parents</span>
				{:else if tab === 'ordering'}
					<span><i class="ring query"></i> being added</span>
					<span><i class="line new"></i> its arcs</span>
				{/if}
				{#if roles && tab !== 'joint' && tab !== 'inference' && tab !== 'ordering'}
					<span><i class="dot observation"></i> initial observation</span>
					<span><i class="dot fix"></i> broken, so fix it</span>
					<span><i class="dot evidence"></i> testable evidence</span>
					<span><i class="dot hidden"></i> hidden variable</span>
				{/if}
			</div>
			{#if onnodeclick}
				<p class="hint">
					{tab === 'independence'
						? 'Press a node to cycle it through X, Y, given and not in the question.'
						: tab === 'joint'
							? 'Press a node to flip its value.'
							: 'Press a node to cycle it through observed true, observed false and unobserved.'}
				</p>
			{/if}
			{#if textHasErrors}
				<Callout tone="warn">
					The network text has errors (listed under the editor). The views show the last network
					without errors.
				</Callout>
			{/if}
			<div class="edit">
				<Disclosure summary="Edit network" openSummary="Hide network text" variant="boxed">
					<NetworkEditor {text} diagnostics={parsed.diagnostics} oninput={editText} />
				</Disclosure>
			</div>
		</Panel>

		<div class="work">
			<Panel title="Questions and computations">
				<Tabs {tabs} value={tab} label="Computation" onchange={setTab}>
					{#snippet children(id)}
						{#if id === 'independence' && names.length < 2}
							<div class="pane">
								<p class="hint">
									Independence needs at least two nodes: add a node in the network text.
								</p>
							</div>
						{:else if id === 'independence'}
							<div class="pane">
								<p class="question-text">{questionText(s.xs, s.ys, s.given)}</p>
								<Callout tone={independent ? 'success' : 'warn'}>
									<strong>{independent ? 'Yes' : 'No'}:</strong>
									{equationText(s.xs, s.ys, s.given, independent)}.
									{independent
										? paths.paths.length
											? 'Every path between them is blocked.'
											: 'No path connects them.'
										: 'An active path connects them.'}
									(For every choice of CPTs.)
								</Callout>
								{#if rule}
									<p class="rule">
										<strong>General rule:</strong>
										{rule.node} is conditionally independent of its non-descendants ({listText(
											rule.nonDescendants.filter((n) => !rule.parents.includes(n))
										)}) given its parents ({listText(rule.parents) || 'none'}).
										<CitationTag cite={{ deck: 'bayes-nets', slide: [16, 17] }} />
									</p>
								{/if}
								<div class="paths">
									<p class="sub">
										Paths between {listText(s.xs)} and {listText(s.ys)}
										{paths.paths.length
											? `(${paths.paths.length}${paths.truncated ? '+' : ''})`
											: ''}
									</p>
									{#if !paths.paths.length}
										<p class="hint">None: they are not connected.</p>
									{/if}
									<ul class="path-list">
										{#each paths.paths as p, i (i)}
											<li>
												<button
													type="button"
													class="path"
													class:active={p.active}
													aria-pressed={shownPath === i}
													onclick={() => (pathChoice = i)}
												>
													<span class="path-nodes"
														>{#each p.nodes as n, k (k)}{#if k > 0}<span class="arrow"
																	>{p.forward[k - 1] ? ' → ' : ' ← '}</span
																>{/if}{n}{/each}</span
													>
													<span class="status">{p.active ? 'active' : 'blocked'}</span>
												</button>
												{#if shownPath === i && p.triples.length}
													<ul class="triples">
														{#each p.triples as t (t.node)}
															<li class:blocked={t.blocked}>{tripleText(t)}</li>
														{/each}
													</ul>
												{/if}
											</li>
										{/each}
									</ul>
									{#if paths.truncated}
										<p class="hint">Only the first {paths.paths.length} paths are listed.</p>
									{/if}
								</div>
								<Disclosure summary="Choose X, Y and given by name" openSummary="Hide the list">
									<div class="roles">
										{#each names as n (n)}
											<SegmentedControl
												label={n}
												showLabel
												size="sm"
												options={roleOptions}
												value={roleOf(n)}
												onchange={(r) => setRole(n, r)}
											/>
										{/each}
									</div>
								</Disclosure>
								<p class="cite-row">
									<CitationTag cite={{ deck: 'bayes-nets', slide: [9, 16] }} />
									<CitationTag cite={{ deck: 'bayes-nets', slide: [21, 22] }} />
								</p>
							</div>
						{:else if id === 'counts'}
							<div class="pane">
								<div class="scroll">
									<table class="grid">
										<thead>
											<tr>
												<th scope="col">Node</th>
												<th scope="col">Parents</th>
												<th scope="col" class="num">CPT rows (2ᵏ)</th>
											</tr>
										</thead>
										<tbody>
											{#each counts.nodes as c (c.name)}
												<tr>
													<td>{c.name}</td>
													<td>{c.parents.join(', ') || '—'}</td>
													<td class="num">{c.numbers}</td>
												</tr>
											{/each}
										</tbody>
									</table>
								</div>
								<p class="big">
									{counts.nodes.map((c) => c.numbers).join(' + ')} = <strong>{counts.total}</strong>
									numbers (vs. 2<sup>{names.length}</sup> − 1 = {counts.fullJoint.toLocaleString(
										'en-US'
									)} for the full joint distribution).
								</p>
								<p class="hint">
									Each row needs one number, P(X = true | parent values). With at most k parents per
									node, O(n · 2ᵏ) numbers against O(2ⁿ).{roles
										? ' (The slide gives no domains or CPTs for this network; the count assumes every variable is Boolean.)'
										: ''}
									<CitationTag cite={{ deck: 'bayes-nets', slide: 23 }} />
								</p>
							</div>
						{:else if id === 'joint' && joint}
							<div class="pane">
								<div class="values">
									{#each names as n (n)}
										<SegmentedControl
											label={n}
											showLabel
											size="sm"
											options={[
												{ value: true, label: 'T' },
												{ value: false, label: 'F' }
											]}
											value={s.assignment[n]}
											onchange={(v) => (assignment = { ...s.assignment, [n]: v })}
										/>
									{/each}
								</div>
								<p class="formula">
									P({ev(s.assignment)}) = {joint.symbolic}
								</p>
								<p class="formula">= {joint.numeric} = <strong>{fmt(joint.product)}</strong></p>
								<ol class="factors">
									{#each joint.factors as f (f.node)}
										<li>
											{f.node}: P({valueText(nodeOf(net, f.node)!, f.value)}{f.parents.length
												? ` | ${f.parents.map((p, i) => valueText(nodeOf(net, p)!, f.parentValues[i])).join(', ')}`
												: ''}) = {fmt(f.p)}{f.value ? '' : ' (1 − the CPT entry)'}
										</li>
									{/each}
								</ol>
								<p class="hint">
									Factors in topological order (parents before children). The CPT rows used are
									marked in the conditional probability tables.
									<CitationTag cite={{ deck: 'bayes-nets', slide: 20 }} />
								</p>
							</div>
						{:else if id === 'inference'}
							<div class="pane">
								<div class="values">
									<Select
										label="Query"
										size="sm"
										options={queryOptions}
										value={s.query}
										onchange={(v) => {
											query = v;
											stepper.set(0);
										}}
									/>
									{#each names.filter((n) => n !== s.query) as n (n)}
										<SegmentedControl
											label={n}
											showLabel
											size="sm"
											options={evidenceOptions}
											value={s.evidence[n] === undefined ? '' : s.evidence[n] ? 'T' : 'F'}
											onchange={(v) => setEvidence(n, v)}
										/>
									{/each}
								</div>
								{#if enumeration}
									{@const e = enumeration}
									{@const qn = nodeOf(net, e.query)!}
									<p class="formula">
										P({variableText(qn)}{ev(e.evidence) ? ` | ${ev(e.evidence)}` : ''}) = α{#if e.hidden.length}
											Σ<sub
												>{e.hidden
													.map((h) => variableText(nodeOf(net, h)!).toLowerCase())
													.join(', ')}</sub
											>{/if} P({[
											variableText(qn),
											ev(e.evidence),
											...e.hidden.map((h) => variableText(nodeOf(net, h)!).toLowerCase())
										]
											.filter(Boolean)
											.join(', ')})
									</p>
									<StepControls {stepper} ariaLabel="Enumeration steps" noun="Step">
										{#snippet label(i)}{describeInferenceStep(net, e, i)}{/snippet}
									</StepControls>
									<div class="scroll">
										<table class="grid terms">
											<thead>
												<tr>
													<th scope="col">{variableText(qn)}</th>
													{#each e.hidden as h (h)}
														<th scope="col">{variableText(nodeOf(net, h)!)}</th>
													{/each}
													<th scope="col" class="num">P(full assignment)</th>
												</tr>
											</thead>
											<tbody>
												{#each e.terms.slice(termWindow[0], termWindow[1]) as t, k (termWindow[0] + k)}
													{@const ti = termWindow[0] + k}
													<tr
														class:current={infStep?.kind === 'term' && infStep.term === ti}
														class:sep={ti === half}
													>
														<td>{valueText(qn, t.queryValue)}</td>
														{#each t.hiddenValues as v, j (j)}
															<td>{valueText(nodeOf(net, e.hidden[j])!, v)}</td>
														{/each}
														<td class="num">{fmt(t.product)}</td>
													</tr>
												{/each}
											</tbody>
										</table>
									</div>
									{#if e.terms.length > 32}
										<p class="hint">
											Terms {termWindow[0] + 1}–{termWindow[1]} of {e.terms.length}, following the
											step.
										</p>
									{/if}
									<dl class="sums">
										<div class:current={infStep?.kind === 'sum' && infStep.value}>
											<dt>P({[valueText(qn, true), ev(e.evidence)].filter(Boolean).join(', ')})</dt>
											<dd>{fmt(e.sums[0])}</dd>
										</div>
										<div class:current={infStep?.kind === 'sum' && !infStep.value}>
											<dt>
												P({[valueText(qn, false), ev(e.evidence)].filter(Boolean).join(', ')})
											</dt>
											<dd>{fmt(e.sums[1])}</dd>
										</div>
										{#if infStep?.kind === 'normalize'}
											<div class="current result">
												<dt>P({variableText(qn)}{ev(e.evidence) ? ` | ${ev(e.evidence)}` : ''})</dt>
												<dd>
													{valueText(qn, true)}: <strong>{fmt(e.posterior[0])}</strong>, {valueText(
														qn,
														false
													)}: {fmt(e.posterior[1])}
												</dd>
											</div>
										{/if}
									</dl>
									<p class="hint">
										Every term is a product of CPT entries (the rows of the current term are marked
										in the conditional probability tables); the sums are normalized by α = 1 /
										P(evidence).
										<CitationTag cite={{ deck: 'bayes-nets', slide: 1 }} />
									</p>
								{:else if inference}
									{#each inference.diagnostics as d, i (i)}
										<Callout tone="warn">{d.message}</Callout>
									{/each}
								{/if}
							</div>
						{:else if id === 'ordering'}
							<div class="pane">
								<ol class="ordering">
									{#each s.ordering as n, i (n)}
										<li class:current={i === at.view.index}>
											<span class="pos">X{i + 1}</span>
											<span class="name">{n}</span>
											<IconButton
												label="Move {n} earlier"
												size="sm"
												disabled={i === 0}
												onclick={() => move(i, -1)}
											>
												<Icon name="chevron-up" />
											</IconButton>
											<IconButton
												label="Move {n} later"
												size="sm"
												disabled={i === s.ordering.length - 1}
												onclick={() => move(i, 1)}
											>
												<Icon name="chevron-down" />
											</IconButton>
										</li>
									{/each}
								</ol>
								<StepControls {stepper} ariaLabel="Construction steps" noun="Step">
									{#snippet label(i)}{describeConstructionStep(net, construction, i)}{/snippet}
								</StepControls>
								<div class="scroll">
									<table class="grid">
										<thead>
											<tr>
												<th scope="col">Xᵢ</th>
												<th scope="col">Parents</th>
												<th scope="col" class="num">Numbers</th>
											</tr>
										</thead>
										<tbody>
											{#each construction.steps as c, i (c.node)}
												<tr
													class:current={i === at.view.index}
													class:later={!at.arcsFor.has(c.node)}
												>
													<td>{c.node}</td>
													<td>{at.arcsFor.has(c.node) ? c.parents.join(', ') || '—' : '?'}</td>
													<td class="num">{at.arcsFor.has(c.node) ? c.numbers : ''}</td>
												</tr>
											{/each}
										</tbody>
									</table>
								</div>
								<p class="big">
									{construction.steps.map((c) => c.numbers).join(' + ')} =
									<strong>{construction.total}</strong>
									numbers, vs. {counts.total} for the network as given{construction.total >
									counts.total
										? ': less compact'
										: construction.total === counts.total
											? ''
											: ': more compact'}.
								</p>
								<p class="hint">
									Parents: the smallest set of earlier variables that the node depends on; it is
									conditionally independent of the other earlier variables given them (read from the
									network as given). The slides show only the resulting arcs.
									<CitationTag cite={{ deck: 'bayes-nets', slide: [24, 33] }} />
								</p>
							</div>
						{/if}
					{/snippet}
				</Tabs>
				{#if tab === 'inference' || tab === 'ordering'}
					<p class="keys">
						With focus in the tool: <Kbd>←</Kbd>
						<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
						<Kbd>End</Kbd> first and last, <Kbd>Space</Kbd> play or pause.
					</p>
				{/if}
			</Panel>

			<Panel
				title="Conditional probability tables"
				subtitle={quantified ? 'P(X = true | parents)' : ''}
			>
				{#if quantified}
					<CptTables
						{net}
						used={tab === 'joint' && joint
							? usedRows(joint.factors)
							: tab === 'inference'
								? termRows
								: undefined}
					/>
					<p class="hint">
						Rows list the parents’ values, true before false; each gives P(X = true | parent values)
						and P(X = false | …) is 1 minus it.
						<CitationTag cite={{ deck: 'bayes-nets', slide: 19 }} />
					</p>
				{:else}
					<p class="hint">
						This network has structure only{roles ? ' (the slide gives no CPTs)' : ''}.
						Independence, parameter counts and construction need no numbers; the joint probability
						and inference need a CPT for every node (edit the network to add them).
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
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		margin-top: var(--space-2);
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
	.legend i {
		display: inline-block;
		width: 1.1em;
		height: 0.8em;
		border-radius: 50%;
	}
	.legend .ring {
		border: 3px solid;
	}
	.legend .ring.x {
		border-color: var(--tok-4);
	}
	.legend .ring.y {
		border-color: var(--tok-3);
	}
	.legend .ring.query {
		border-color: var(--active);
	}
	.legend .dot {
		border: 2px solid;
	}
	.dot.given {
		background: var(--info-soft);
		border-color: var(--info);
	}
	.dot.true,
	.dot.evidence {
		background: var(--accept-soft);
		border-color: var(--accept);
	}
	.dot.false,
	.dot.observation {
		background: var(--reject-soft);
		border-color: var(--reject);
	}
	.dot.fix {
		background: var(--tok-2-soft);
		border-color: var(--tok-2);
	}
	.dot.hidden {
		background: var(--surface-3);
		border-color: var(--dead);
	}
	.legend .line {
		height: 0;
		border-radius: 0;
		border-top: 3px solid;
	}
	.line.active {
		border-color: var(--accept);
	}
	.line.blocked {
		border-top-style: dashed;
		border-color: var(--reject);
	}
	.line.new {
		border-color: var(--active);
	}
	.edit {
		margin-top: var(--space-3);
	}
	.work {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1100px) {
		.work {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		}
	}
	.pane {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		padding-top: var(--space-3);
	}
	.question-text {
		margin: 0;
		font-family: var(--font-serif);
		font-size: var(--text-lg);
	}
	.rule,
	.hint,
	.big,
	.formula {
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	.hint {
		color: var(--text-2);
	}
	.big {
		font-size: var(--text-base);
	}
	.formula {
		font-family: var(--font-serif);
		font-size: var(--text-base);
	}
	.sub {
		margin: 0 0 var(--space-1);
		font-weight: 600;
		font-size: var(--text-sm);
	}
	.path-list {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.path {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--space-1) var(--space-3);
		width: 100%;
		padding: var(--space-1) var(--space-2);
		border: 1px solid var(--border);
		border-left: 4px solid var(--reject);
		border-radius: var(--radius-sm);
		background: var(--surface);
		font-size: var(--text-sm);
		text-align: left;
		cursor: pointer;
	}
	.path.active {
		border-left-color: var(--accept);
	}
	.path[aria-pressed='true'] {
		background: var(--surface-2);
		border-color: var(--border-strong);
	}
	.path-nodes {
		overflow-wrap: anywhere;
	}
	.arrow {
		color: var(--text-3);
	}
	.status {
		color: var(--text-2);
		font-weight: 600;
	}
	.path.active .status {
		color: var(--accept);
	}
	.triples {
		margin: var(--space-1) 0 var(--space-2);
		padding-left: 1.4rem;
		font-size: var(--text-sm);
		color: var(--accept);
	}
	.triples li.blocked {
		color: var(--reject);
	}
	.roles,
	.values {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
	}
	.cite-row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0;
	}
	.scroll {
		max-width: 100%;
		overflow-x: auto;
	}
	.grid {
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	.grid th,
	.grid td {
		padding: 3px var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	.grid th {
		border-bottom-color: var(--border-strong);
		font-weight: 600;
	}
	.grid .num {
		text-align: right;
	}
	.grid tr.current td {
		background: var(--active-soft);
		font-weight: 600;
	}
	.grid tr.later td {
		color: var(--text-3);
	}
	.terms tr.sep td {
		border-top: 2px solid var(--border-strong);
	}
	.factors {
		margin: 0;
		padding-left: 1.4rem;
		font-size: var(--text-sm);
		line-height: 1.7;
	}
	.sums {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
		margin: 0;
	}
	.sums div {
		padding: var(--space-1) var(--space-2);
		border-radius: var(--radius-sm);
	}
	.sums div.current {
		background: var(--active-soft);
	}
	.sums div.result {
		background: var(--accept-soft);
	}
	.sums dt {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.sums dd {
		margin: 0;
		font-variant-numeric: tabular-nums;
	}
	.ordering {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.ordering li {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		padding: 1px var(--space-2);
		border-radius: var(--radius-sm);
		font-size: var(--text-sm);
	}
	.ordering li.current {
		background: var(--active-soft);
	}
	.ordering .pos {
		width: 2.4rem;
		color: var(--text-3);
		font-variant-numeric: tabular-nums;
	}
	.ordering .name {
		flex: 1 1 auto;
		min-width: 0;
		overflow-wrap: anywhere;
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
