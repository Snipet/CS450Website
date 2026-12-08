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
		SegmentedControl,
		Select,
		StepControls,
		Stepper,
		TextField,
		Toggle,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import {
		assignmentRecord,
		parseCspText,
		type Csp,
		type Inference,
		type ValueOrdering,
		type VariableOrdering
	} from '$lib/theory/csp';
	import { formatCount } from '$lib/theory/search';
	import { hasErrors } from '$lib/theory/diagnostics';
	import { tool } from '$lib/tools/catalog/backtracking';
	import BtTree from '$lib/tools/backtracking/BtTree.svelte';
	import { NOTES, QUESTIONS } from '$lib/tools/backtracking/content';
	import { describeResult, describeStep } from '$lib/tools/backtracking/describe';
	import { BACKTRACKING_PRESETS, matchPreset, presetById } from '$lib/tools/backtracking/presets';
	import {
		MAX_FIRST_LENGTH,
		completeBacktrackingState,
		defaultBacktrackingState,
		isSavedBacktrackingState,
		type BacktrackingScenario,
		type SavedBacktrackingState
	} from '$lib/tools/backtracking/state';
	import {
		PSEUDOCODE,
		drawingOf,
		lineOf,
		rowsAt,
		runSearch,
		searchFacts,
		treeAt,
		variableAt
	} from '$lib/tools/backtracking/view';
	import AustraliaMap from '$lib/tools/csp/AustraliaMap.svelte';
	import ConstraintGraph from '$lib/tools/csp/ConstraintGraph.svelte';
	import CspEditor from '$lib/tools/csp/CspEditor.svelte';
	import DomainTable from '$lib/tools/csp/DomainTable.svelte';
	import QueensBoard from '$lib/tools/csp/QueensBoard.svelte';
	import StepDock from '$lib/tools/csp/StepDock.svelte';
	import { toolLink } from '$lib/tools/links';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultBacktrackingState();

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	let text = $state(initial.text);
	let validText = $state(initial.text);
	let variableOrdering = $state<VariableOrdering>(initial.variableOrdering);
	let valueOrdering = $state<ValueOrdering>(initial.valueOrdering);
	let inference = $state<Inference>(initial.inference);
	let first = $state(initial.first);
	let all = $state(initial.all);
	let rejected = $state(initial.rejected);

	const parsed = $derived(parseCspText(text));
	const textHasErrors = $derived(hasErrors(parsed.diagnostics));
	const csp = $derived<Csp>(parseCspText(validText).csp!);

	// The run is recomputed when the problem or a setting changes, not per step.
	const search = $derived(
		runSearch(csp, { variableOrdering, valueOrdering, inference, first, all })
	);
	const run = $derived(search.run);
	const stepper = new Stepper(() => run.steps.length, { speed: 1.5 });
	const step = $derived(stepper.index);

	syncToHash<SavedBacktrackingState>(
		() => ({
			text: validText,
			variableOrdering,
			valueOrdering,
			inference,
			first,
			all,
			rejected,
			step
		}),
		{
			validate: isSavedBacktrackingState,
			onLoad(saved) {
				const s = completeBacktrackingState(saved, presetById);
				load(s, s.step);
			}
		}
	);

	const scenario = $derived<BacktrackingScenario>({
		text: validText,
		variableOrdering,
		valueOrdering,
		inference,
		first,
		all,
		rejected
	});
	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(BACKTRACKING_PRESETS.find((p) => p.id === presetId) ?? null);

	function load(s: BacktrackingScenario, at = 0) {
		stepper.pause();
		text = s.text;
		validText = s.text;
		variableOrdering = s.variableOrdering;
		valueOrdering = s.valueOrdering;
		inference = s.inference;
		first = s.first;
		all = s.all;
		rejected = s.rejected;
		stepper.set(at);
	}

	function loadPreset(p: Preset<BacktrackingScenario>) {
		load(p.value, 0);
	}

	/** Applies a change; a run shown at its last step stays at its last step, else it restarts. */
	function change(apply: () => void) {
		const atEnd = stepper.total > 1 && stepper.atEnd;
		apply();
		if (atEnd) stepper.last();
		else stepper.set(0);
	}

	function editText(value: string) {
		text = value;
		if (hasErrors(parseCspText(value).diagnostics) || value === validText) return;
		change(() => (validText = value));
	}

	// ------------------------------------------------------------------
	// Views at the current step
	// ------------------------------------------------------------------

	const current = $derived(run.steps[step]);
	const tree = $derived(treeAt(run, step, { rejected }));
	const rows = $derived(rowsAt(run, step));
	const line = $derived(lineOf(current));
	const focusVar = $derived(variableAt(current));
	const drawing = $derived(drawingOf(run.csp));
	const facts = $derived(searchFacts(csp));
	const atEnd = $derived(stepper.total > 0 && stepper.atEnd);
	const record = $derived(assignmentRecord(run.csp, current?.assignment ?? []));
	const emptied = $derived(current?.kind === 'infer' ? current.emptied : null);
	const tableCaption = $derived(
		inference === 'none'
			? 'Legal values: the values consistent with the assignment, one row per assignment on the path'
			: inference === 'fc'
				? 'Domains after forward checking, one row per assignment on the path'
				: 'Domains after arc consistency, one row per assignment on the path'
	);

	const variableOptions: { value: VariableOrdering; label: string }[] = [
		{ value: 'static', label: 'Static (list order)' },
		{ value: 'mrv', label: 'Minimum remaining values (MRV)' },
		{ value: 'mrv-degree', label: 'MRV, ties by most constraining' },
		{ value: 'degree', label: 'Most constraining variable (degree)' }
	];
	const valueOptions: { value: ValueOrdering; label: string }[] = [
		{ value: 'static', label: 'Static (domain order)' },
		{ value: 'lcv', label: 'Least constraining value' }
	];
	const inferenceOptions: { value: Inference; label: string; title: string }[] = [
		{ value: 'none', label: 'None', title: 'Only the consistency check of the for loop' },
		{ value: 'fc', label: 'Forward checking', title: 'Slides 28–32' },
		{ value: 'mac', label: 'Arc consistency', title: 'Maintaining arc consistency (slides 33–40)' }
	];

	const fmt = (n: number | bigint) => formatCount(n);
	const arcLink = $derived(toolLink('arc-consistency', { text: validText }));
	const cspLink = $derived(toolLink('csp', { problem: 'custom', text: validText }));
	const treeLabel = $derived(
		`Search tree at step ${step + 1}: ${tree.items.filter((i) => i.status !== 'pending').length} nodes. ${describeStep(run, step)}`
	);

	// ------------------------------------------------------------------
	// Compact step bar on narrow screens
	// ------------------------------------------------------------------

	let stepBar = $state<HTMLElement>();
	let runArea = $state<HTMLElement>();
	let barInView = $state(true);
	let runInView = $state(false);
	$effect(() => {
		const bar = stepBar;
		const area = runArea;
		if (!bar || !area || typeof IntersectionObserver === 'undefined') return;
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (e.target === bar) barInView = e.isIntersecting;
					else if (e.target === area) runInView = e.isIntersecting;
				}
			},
			{ rootMargin: '-56px 0px 0px 0px' }
		);
		io.observe(bar);
		io.observe(area);
		return () => io.disconnect();
	});
	function revealSteps() {
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		runArea?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu
			presets={BACKTRACKING_PRESETS}
			selected={presetId}
			onselect={loadPreset}
			align="end"
		/>
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<div class="setup">
			<Panel
				title="Problem"
				subtitle="{csp.variables.length} variables · {csp.constraints.length} constraints"
			>
				<p class="facts">
					{#if facts.m !== null}
						n = {facts.n} variables, m = {facts.m} values each: every solution is at depth n = {facts.n};
						the tree that may assign any variable at any level has n! · mⁿ =
						{fmt(facts.paths)} paths, the backtracking tree mⁿ = {fmt(facts.leaves)} leaves.
					{:else}
						n = {facts.n} variables: every solution is at depth {facts.n}; the backtracking tree has
						{fmt(facts.leaves)} leaves (the product of the domain sizes), the tree that may assign any
						variable at any level n! times as many paths ({fmt(facts.paths)}).
					{/if}
					<CitationTag cite={{ deck: 'csp', slide: [13, 14] }} />
				</p>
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
				{#if cspLink || arcLink}
					<p class="links">
						{#if cspLink}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a href={cspLink}
								><Icon name="arrow-right" size={14} /> Edit an assignment of this CSP</a
							>
						{/if}
						{#if arcLink}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a href={arcLink}><Icon name="arrow-right" size={14} /> Arc consistency on this CSP</a
							>
						{/if}
					</p>
				{/if}
			</Panel>

			<Panel title="Search">
				<div class="controls">
					<Select
						label="Variable ordering"
						size="sm"
						options={variableOptions}
						value={variableOrdering}
						onchange={(v) => change(() => (variableOrdering = v))}
					/>
					<Select
						label="Value ordering"
						size="sm"
						options={valueOptions}
						value={valueOrdering}
						onchange={(v) => change(() => (valueOrdering = v))}
					/>
					<SegmentedControl
						label="Inference after each assignment"
						showLabel
						size="sm"
						options={inferenceOptions}
						value={inference}
						onchange={(v) => change(() => (inference = v))}
					/>
					<div class="first">
						<TextField
							label="Assign first"
							description="Variables to assign first, one per level, each with the value to try first, e.g. WA = red, Q = green."
							size="sm"
							mono
							value={first}
							maxlength={MAX_FIRST_LENGTH}
							error={search.diagnostics[0]?.message}
							oninput={(e) => {
								const v = e.currentTarget.value;
								change(() => (first = v));
							}}
						/>
					</div>
					<Toggle
						label="Find all solutions"
						description="Keep searching after a solution."
						checked={all}
						onchange={(v) => change(() => (all = v))}
					/>
					<Toggle
						label="Show inconsistent values in the tree"
						description="The slides draw only the consistent values."
						bind:checked={rejected}
					/>
					<p class="hint">
						Variable ordering is SELECT-UNASSIGNED-VARIABLE, value ordering ORDER-DOMAIN-VALUES.
						Ties go to the variable listed first (as on slide 21) and to the value listed first.
						Without inference every value of the domain is tried; with forward checking or arc
						consistency only the values left in the pruned domain.
					</p>
				</div>
			</Panel>
		</div>

		<section class="run" aria-label="Backtracking search" bind:this={runArea}>
			<div class="step-bar" bind:this={stepBar}>
				<StepControls {stepper} ariaLabel="Search steps" speeds={[0.5, 1, 2, 4, 8]}>
					{#snippet label(i)}{describeStep(run, i)}{/snippet}
				</StepControls>
			</div>

			{#if textHasErrors}
				<Callout tone="warn">
					The CSP text has errors (listed under the editor). The search runs on the last CSP without
					errors.
				</Callout>
			{/if}

			<div class="views">
				<Panel title="Search tree" subtitle="one level per assigned variable" padding="none">
					<div class="figure">
						<BtTree view={tree} label={treeLabel} />
					</div>
				</Panel>
				<Panel
					title="Assignment"
					subtitle={drawing.kind === 'map'
						? 'map'
						: drawing.kind === 'queens'
							? 'board'
							: 'constraint graph'}
				>
					{#if drawing.kind === 'map'}
						<AustraliaMap
							values={record}
							current={focusVar !== null ? run.csp.variables[focusVar].name : null}
							label="Map with the assignment at this step: {Object.entries(record)
								.map(([k, v]) => `${k} = ${v}`)
								.join(', ') || 'empty'}"
							maxWidth={380}
						/>
					{:else if drawing.kind === 'queens'}
						<QueensBoard
							n={drawing.n}
							values={current?.assignment ?? []}
							domains={inference === 'none' ? null : (current?.domains ?? null)}
							current={focusVar}
							label="Board with the queens placed at this step"
						/>
					{:else}
						<ConstraintGraph
							csp={run.csp}
							domains={current?.domains ?? null}
							values={current?.assignment ?? []}
							current={focusVar}
							{emptied}
							label="Constraint graph with the assignment and domains at this step"
							maxHeight={360}
						/>
					{/if}
				</Panel>
			</div>

			<Panel
				title="Domains"
				subtitle={inference === 'none'
					? 'legal values'
					: inference === 'fc'
						? 'after forward checking'
						: 'after arc consistency'}
			>
				<DomainTable
					csp={run.csp}
					{rows}
					caption={tableCaption}
					focus={focusVar !== null ? [focusVar] : []}
				/>
				<p class="hint">
					One row per assignment on the current path, as in the forward-checking table of slides
					29–32; an assigned variable shows its value as a bar.
					{#if inference === 'none'}Without inference the row lists the values still consistent with
						the assignment (the legal values MRV counts).{/if}
					<CitationTag cite={{ deck: 'csp', slide: [29, 32] }} />
				</p>
			</Panel>

			<div class="views">
				<Panel title="Pseudocode" subtitle="RECURSIVE-BACKTRACKING">
					<ol class="code" aria-label="RECURSIVE-BACKTRACKING">
						{#each PSEUDOCODE as l, i (i)}
							<li
								class:on={line === i + 1}
								class:muted={i === 6 && inference === 'none'}
								aria-current={line === i + 1 ? 'step' : undefined}
							>
								<code>{l}</code>
							</li>
						{/each}
					</ol>
					<p class="code-note">
						Slide 19; the inference line is the one slide 26 points to. <CitationTag
							cite={{ deck: 'csp', slide: [19, 26] }}
						/>
					</p>
				</Panel>
				<Panel title="Counts" subtitle="up to this step">
					<dl class="counts">
						<div class="count">
							<dt>Values tried</dt>
							<dd>{fmt(current?.counts.tried ?? 0)}</dd>
						</div>
						<div class="count">
							<dt>Assignments</dt>
							<dd>{fmt(current?.counts.assigned ?? 0)}</dd>
						</div>
						<div class="count">
							<dt>Backtracks</dt>
							<dd>{fmt(current?.counts.backtracks ?? 0)}</dd>
						</div>
						{#if inference !== 'none'}
							<div class="count">
								<dt>Values removed by inference</dt>
								<dd>{fmt(current?.counts.pruned ?? 0)}</dd>
							</div>
						{/if}
						<div class="count">
							<dt>Solutions</dt>
							<dd>{fmt(current?.counts.solutions ?? 0)}</dd>
						</div>
					</dl>
					<p class="hint">
						Values tried: values the for loop checks. A backtrack: one “remove &#123;var =
						value&#125; from assignment”.
					</p>
					{#if atEnd}
						<p
							class={['result', { fail: run.result === 'failure' || run.result === 'limit' }]}
							role="status"
						>
							{#if run.result === 'solution' || run.result === 'all'}<Badge tone="accept"
									>Done</Badge
								>{:else}<Badge tone="reject"
									>{run.result === 'limit' ? 'Stopped' : 'No solution'}</Badge
								>{/if}
							{describeResult(run)}
						</p>
					{/if}
				</Panel>
			</div>

			<p class="keys">
				With focus in the tool: <Kbd>←</Kbd>
				<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
				<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
			</p>
		</section>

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
						{#if note.preset}
							{@const p = note.preset}
							<Button
								size="sm"
								variant="ghost"
								onclick={() => loadPreset(BACKTRACKING_PRESETS.find((x) => x.id === p.id)!)}
							>
								{#snippet icon()}<Icon name="play" />{/snippet}
								Load “{p.label}”
							</Button>
						{/if}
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
						<Disclosure openSummary="Hide answer">
							<p>{q.answer}</p>
							{#if q.preset}
								{@const p = q.preset}
								<Button
									size="sm"
									onclick={() => loadPreset(BACKTRACKING_PRESETS.find((x) => x.id === p.id)!)}
								>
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

<StepDock {stepper} visible={!barInView && runInView} onreveal={revealSteps} label="Search steps" />

<style>
	.tool :global(.btn) {
		max-width: 100%;
		height: auto;
		white-space: normal;
		text-align: left;
	}
	.tool {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.tool:focus {
		outline: none;
	}
	.setup,
	.views {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		}
		.views {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		}
	}
	.facts {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.6;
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
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
		margin: var(--space-3) 0 0;
		font-size: var(--text-sm);
	}
	.links a {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.controls {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
	}
	.controls > :global(*) {
		max-width: 100%;
	}
	.controls :global(select) {
		max-width: 100%;
	}
	.first {
		align-self: stretch;
		max-width: 28rem;
	}
	.hint {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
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
	.figure {
		padding: 0 var(--space-3) var(--space-3);
	}
	.code {
		margin: 0;
		padding: 0;
		list-style: none;
		overflow-x: auto;
		font-size: var(--text-xs);
	}
	.code li {
		padding: 1px 6px;
		border-left: 3px solid transparent;
		white-space: pre;
	}
	.code li.on {
		border-left-color: var(--active);
		background: var(--active-soft);
		font-weight: 600;
	}
	.code li.muted {
		color: var(--text-3);
	}
	.code code {
		padding: 0;
		border: 0;
		background: none;
		font-family: var(--font-mono);
		font-size: 1em;
	}
	.code-note {
		margin: var(--space-2) 0 0;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.counts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr));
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
	.result {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-2);
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
		font-size: var(--text-sm);
	}
	.result.fail {
		border-left-color: var(--reject);
		background: var(--reject-soft);
	}
	.keys {
		margin: 0;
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
