<script lang="ts">
	import {
		Badge,
		Callout,
		CitationTag,
		Disclosure,
		Kbd,
		Panel,
		PresetMenu,
		SegmentedControl,
		Select,
		StepControls,
		Stepper,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import {
		formatDomain,
		formatValue,
		parseCspText,
		structureCosts,
		type Csp
	} from '$lib/theory/csp';
	import { hasErrors } from '$lib/theory/diagnostics';
	import { formatCount } from '$lib/theory/search';
	import { tool } from '$lib/tools/catalog/csp-structure';
	import ConstraintGraph from '$lib/tools/csp/ConstraintGraph.svelte';
	import CspEditor from '$lib/tools/csp/CspEditor.svelte';
	import { displayName, superscript } from '$lib/tools/csp/view';
	import LinearTree from '$lib/tools/csp-structure/LinearTree.svelte';
	import { NOTES, QUESTIONS } from '$lib/tools/csp-structure/content';
	import { describeTreeStep } from '$lib/tools/csp-structure/describe';
	import { STRUCTURE_PRESETS, matchPreset, presetById } from '$lib/tools/csp-structure/presets';
	import {
		completeStructureState,
		defaultStructureState,
		isSavedStructureState,
		type Pick,
		type SavedStructureState,
		type StructureMode,
		type StructureScenario
	} from '$lib/tools/csp-structure/state';
	import { caseText, linearAt, rootIndex, runCutset, runTree } from '$lib/tools/csp-structure/view';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultStructureState();

	let mode = $state<StructureMode>(initial.mode);
	let text = $state(initial.text);
	let validText = $state(initial.text);
	let root = $state(initial.root);
	let pick = $state<Pick>(initial.pick);
	let cutset = $state<string[]>([...initial.cutset]);

	const parsed = $derived(parseCspText(text));
	const textHasErrors = $derived(hasErrors(parsed.diagnostics));
	const csp = $derived<Csp>(parseCspText(validText).csp!);

	const tree = $derived(runTree(csp, root, pick));
	const solve = $derived(tree.solve);
	const stepper = new Stepper(() => solve?.steps.length ?? 0, { speed: 1 });
	const step = $derived(stepper.index);
	const cut = $derived(mode === 'cutset' ? runCutset(csp, cutset, pick) : null);

	const scenario = $derived<StructureScenario>({ mode, text: validText, root, pick, cutset });
	syncToHash<SavedStructureState>(() => ({ ...scenario, step }), {
		validate: isSavedStructureState,
		onLoad(saved) {
			const s = completeStructureState(saved, presetById);
			load(s, s.step);
		}
	});
	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(STRUCTURE_PRESETS.find((p) => p.id === presetId) ?? null);

	function load(s: StructureScenario, at = 0) {
		stepper.pause();
		mode = s.mode;
		text = s.text;
		validText = s.text;
		root = s.root;
		pick = s.pick;
		cutset = [...s.cutset];
		stepper.set(at);
	}

	function loadPreset(p: Preset<StructureScenario>) {
		load(presetById(p.id)!, 0);
	}

	function editText(value: string) {
		text = value;
		const r = parseCspText(value);
		if (hasErrors(r.diagnostics) || value === validText) return;
		validText = value;
		const names = r.csp!.variables.map((v) => v.name);
		if (!names.includes(root)) root = names[0] ?? '';
		cutset = cutset.filter((n) => names.includes(n));
		stepper.set(0);
	}

	function toggleCut(name: string) {
		cutset = cutset.includes(name) ? cutset.filter((n) => n !== name) : [...cutset, name];
	}

	const view = $derived(solve ? linearAt(csp, solve, step) : null);
	const current = $derived(solve?.steps[step]);
	const graphArc = $derived<[number, number] | null>(
		current?.kind === 'remove' ? [current.parent, current.variable] : null
	);
	const removedNow = $derived(
		current?.kind === 'remove'
			? csp.variables.map((_, v) => (v === current.parent ? current.removed : undefined))
			: current?.kind === 'unary'
				? csp.variables.map((_, v) => current.removals.find((r) => r.variable === v)?.values)
				: []
	);
	const assignedNow = $derived(
		current && (current.kind === 'assign' || current.kind === 'done') ? current.assignment : []
	);

	const n = $derived(csp.variables.length);
	const m = $derived(Math.max(0, ...csp.variables.map((v) => v.domain.length)));
	const cutIdx = $derived(cut ? cut.cutset : []);
	const costs = $derived(structureCosts(n, m, cutIdx.length));
	const fmt = (x: number | bigint) => formatCount(x);

	const modeOptions: { value: StructureMode; label: string }[] = [
		{ value: 'tree', label: 'Tree-structured CSP' },
		{ value: 'cutset', label: 'Cutset conditioning' }
	];
	const pickOptions: { value: Pick; label: string; title: string }[] = [
		{ value: 'first', label: 'First value', title: 'The first consistent value in domain order' },
		{
			value: 'last',
			label: 'Last value',
			title: 'The last consistent value (the picks of slide 46)'
		}
	];
	const rootOptions = $derived(csp.variables.map((v) => ({ value: v.name, label: v.name })));
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={STRUCTURE_PRESETS} selected={presetId} onselect={loadPreset} align="end" />
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<Panel title="Problem" subtitle="{n} variables · {csp.constraints.length} constraints">
			<div class="controls">
				<SegmentedControl
					label="Method"
					options={modeOptions}
					value={mode}
					onchange={(v) => {
						mode = v;
						stepper.set(0);
					}}
				/>
				{#if mode === 'tree'}
					<Select
						label="Root"
						size="sm"
						options={rootOptions}
						value={csp.variables[rootIndex(csp, root)]?.name ?? ''}
						onchange={(v) => {
							root = v;
							stepper.set(0);
						}}
					/>
					<SegmentedControl
						label="Forward assignment takes"
						showLabel
						size="sm"
						options={pickOptions}
						value={pick}
						onchange={(v) => (pick = v)}
					/>
				{:else}
					<fieldset class="cutset">
						<legend>Cutset</legend>
						{#each csp.variables as v (v.name)}
							<button
								type="button"
								class:on={cutset.includes(v.name)}
								aria-pressed={cutset.includes(v.name)}
								onclick={() => toggleCut(v.name)}>{displayName(v.name)}</button
							>
						{/each}
					</fieldset>
				{/if}
			</div>
			{#if preset}
				<div class="preset-note">
					<p><strong>{preset.label}.</strong> {preset.description}</p>
					{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
				</div>
			{/if}
			<div class="editor">
				<Disclosure summary="Edit the CSP" openSummary="Hide the CSP text" variant="boxed">
					<CspEditor {text} diagnostics={parsed.diagnostics} oninput={editText} />
				</Disclosure>
			</div>
			{#if textHasErrors}
				<Callout tone="warn"
					>The CSP text has errors (listed under the editor). The views use the last CSP without
					errors.</Callout
				>
			{/if}
		</Panel>

		{#if mode === 'tree'}
			{#if tree.diagnostics.length}
				{#each tree.diagnostics as d, i (i)}
					<Callout tone="warn"
						>{d.message} Choose “Cutset conditioning” to remove variables until the rest is a tree.</Callout
					>
				{/each}
			{:else if solve && view}
				<section class="run" aria-label="Tree-structured CSP algorithm">
					<div class="step-bar">
						<StepControls {stepper} ariaLabel="Algorithm steps" speeds={[0.5, 1, 2, 4]}>
							{#snippet label(i)}{describeTreeStep(csp, solve, i, pick)}{/snippet}
						</StepControls>
					</div>
					<div class="views">
						<Panel title="Linear order" subtitle="parents precede their children" padding="none">
							<div class="figure">
								<LinearTree
									nodes={view.nodes}
									arc={view.arc}
									label="Variables in order with their values. {describeTreeStep(
										csp,
										solve,
										step,
										pick
									)}"
								/>
								<p class="legend">
									<span class="x">✕</span> removed in the backward phase · <span class="o">◯</span> chosen
									in the forward phase
								</p>
							</div>
						</Panel>
						<Panel title="Constraint graph" subtitle="with the domains at this step">
							<ConstraintGraph
								{csp}
								domains={current?.domains ?? null}
								values={assignedNow}
								removed={removedNow}
								arc={graphArc}
								current={current && 'variable' in current ? current.variable : null}
								label="Constraint graph of the tree-structured CSP"
								maxHeight={320}
							/>
						</Panel>
					</div>
					<p class="keys">
						With focus in the tool: <Kbd>←</Kbd>
						<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
						<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
					</p>
				</section>
			{/if}
		{:else if cut}
			<div class="views">
				<Panel title="Constraint graph" subtitle="cutset filled; its edges dashed">
					<ConstraintGraph
						{csp}
						cutset={cut.cutset}
						label="Constraint graph with the cutset {cutset.join(', ') || 'empty'}"
						maxHeight={340}
					/>
				</Panel>
				<Panel title="Instantiations" subtitle="{cut.cases.length} ways">
					{#each cut.diagnostics as d, i (i)}
						<Callout tone="warn">{d.message}</Callout>
					{/each}
					{#if !cut.diagnostics.length}
						<div class="table-wrap">
							<table class="cases">
								<thead>
									<tr
										><th scope="col">Cutset</th><th scope="col">Pruned</th><th scope="col"
											>Tree algorithm</th
										></tr
									>
								</thead>
								<tbody>
									{#each cut.cases as c, k (k)}
										<tr>
											<th scope="row" class="mono"
												>{cut.cutset.length ? caseText(csp, cut, k) : '—'}</th
											>
											<td>
												{#if !c.consistent}
													<span class="bad">violates a constraint among the cutset</span>
												{:else if c.pruned.length}
													{c.pruned
														.map(
															(p) =>
																`${csp.variables[p.variable].name} − ${p.values.map(formatValue).join(', ')}`
														)
														.join('; ')}
												{:else}
													nothing
												{/if}
											</td>
											<td>
												{#if c.solution}
													<Badge tone="accept">solution</Badge>
													<span class="mono small"
														>{c.solution
															.map((x, i) => `${csp.variables[i].name}=${x}`)
															.join(' ')}</span
													>
												{:else if c.consistent}
													<Badge tone="reject">no solution</Badge>
													{#if c.tree}<span class="small">
															{c.tree.order
																.filter((v) => c.tree!.domains[v].length === 0)
																.map((v) => `dom(${csp.variables[v].name}) = ${formatDomain([])}`)
																.join(', ')}
														</span>{/if}
												{:else}
													<span class="small">skipped</span>
												{/if}
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					{/if}
				</Panel>
			</div>
		{/if}

		<Panel
			title="Running time"
			subtitle="n = {n}, m = {m}{mode === 'cutset' ? `, c = ${cutIdx.length}` : ''}"
		>
			<dl class="counts">
				<div class="count">
					<dt>Tree algorithm O(nm²)</dt>
					<dd>{n} · {m}² = {fmt(costs.tree)}</dd>
				</div>
				{#if mode === 'cutset'}
					<div class="count">
						<dt>Cutset conditioning O(mᶜ (n − c) m²)</dt>
						<dd>
							{m}{superscript(cutIdx.length)} · {n - cutIdx.length} · {m}² = {fmt(costs.cutset)}
						</dd>
					</div>
				{/if}
				<div class="count">
					<dt>Backtracking, worst case O(mⁿ)</dt>
					<dd>{m}{superscript(n)} = {fmt(costs.backtracking)}</dd>
				</div>
			</dl>
			<p class="hint">
				The numbers plug n and m into the formulas of slides 47–48 (computed, not on the slides).
				<CitationTag cite={{ deck: 'csp', slide: [47, 48] }} />
			</p>
		</Panel>

		<Panel title="From the slides">
			<div class="notes">
				{#each NOTES as note (note.id)}
					<section class="note" aria-labelledby="note-{note.id}">
						<h3 id="note-{note.id}">{note.title}</h3>
						<CitationTag cite={note.cite} />
						<ul>
							{#each note.points as point, i (i)}
								<li>{point}</li>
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
						<p class="q">{q.question}</p>
						<CitationTag cite={q.cite} />
						<Disclosure openSummary="Hide answer"><p>{q.answer}</p></Disclosure>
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
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-3) var(--space-4);
	}
	.cutset {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.cutset legend {
		margin-bottom: 4px;
		font-size: var(--text-sm);
		font-weight: 500;
	}
	.cutset button {
		min-width: 2.75rem;
		padding: 4px 10px;
		border: 1px solid var(--border-strong);
		border-radius: 999px;
		background: var(--surface);
		color: var(--text);
		font-weight: 600;
		cursor: pointer;
	}
	.cutset button.on {
		border-color: var(--tok-2);
		background: var(--tok-2-soft);
	}
	.preset-note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		margin-top: var(--space-3);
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
	.editor {
		margin-top: var(--space-3);
	}
	.run {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.step-bar {
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
		box-shadow: var(--shadow-sm);
	}
	@media (min-width: 720px) {
		.step-bar {
			position: sticky;
			top: calc(56px + var(--space-2));
			z-index: 20;
			box-shadow: var(--shadow);
		}
	}
	.views {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.views {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		}
	}
	.figure {
		padding: 0 var(--space-3) var(--space-3);
	}
	.legend {
		margin: var(--space-1) 0 0;
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.legend .x {
		color: var(--reject);
		font-weight: 700;
	}
	.legend .o {
		color: var(--accept);
		font-weight: 700;
	}
	.table-wrap {
		position: relative;
		width: 0;
		min-width: 100%;
		overflow-x: auto;
	}
	.cases {
		width: 100%;
		font-size: var(--text-sm);
	}
	.cases th,
	.cases td {
		padding: 4px 6px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}
	.cases thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.mono {
		font-family: var(--font-mono);
	}
	.small {
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.bad {
		color: var(--reject);
	}
	.counts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
		gap: var(--space-3);
		margin: 0;
	}
	.count dt {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.count dd {
		margin: 0;
		font-size: var(--text-lg);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.hint {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.keys {
		margin: 0;
		color: var(--text-3);
		font-size: var(--text-sm);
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
	.question :global(.content p) {
		margin: 0;
		font-size: var(--text-sm);
	}
</style>
