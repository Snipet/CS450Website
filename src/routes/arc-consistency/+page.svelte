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
		arcText,
		parseCspText,
		type Ac3Step,
		type Csp,
		type GacStep,
		type Outcome,
		type RevisitRule
	} from '$lib/theory/csp';
	import { hasErrors } from '$lib/theory/diagnostics';
	import { formatCount } from '$lib/theory/search';
	import { tool } from '$lib/tools/catalog/arc-consistency';
	import { NOTES, QUESTIONS } from '$lib/tools/arc-consistency/content';
	import {
		OUTCOME_TEXT,
		describeAc3Step,
		describeGacStep,
		pmArcText
	} from '$lib/tools/arc-consistency/describe';
	import { ARC_PRESETS, matchPreset, presetById } from '$lib/tools/arc-consistency/presets';
	import {
		MAX_ARCS_LENGTH,
		completeArcState,
		defaultArcState,
		isSavedArcState,
		type AlgorithmId,
		type ArcScenario,
		type SavedArcState
	} from '$lib/tools/arc-consistency/state';
	import {
		AC3_PSEUDOCODE,
		ac3Lines,
		domainRowAt,
		focusAt,
		gacLines,
		gacPseudocode,
		runArc,
		splitDepths,
		splitTreeAt,
		supportRows
	} from '$lib/tools/arc-consistency/view';
	import ConstraintGraph from '$lib/tools/csp/ConstraintGraph.svelte';
	import ConstraintNetwork from '$lib/tools/csp/ConstraintNetwork.svelte';
	import CspEditor from '$lib/tools/csp/CspEditor.svelte';
	import DomainTable from '$lib/tools/csp/DomainTable.svelte';
	import StepDock from '$lib/tools/csp/StepDock.svelte';
	import { toolLink } from '$lib/tools/links';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultArcState();

	let algorithm = $state<AlgorithmId>(initial.algorithm);
	let text = $state(initial.text);
	let validText = $state(initial.text);
	let revisit = $state<RevisitRule>(initial.revisit);
	let split = $state(initial.split);
	let restart = $state(initial.restart);
	let arcs = $state(initial.arcs);
	let excludeSource = $state(initial.excludeSource);
	let stopOnEmpty = $state(initial.stopOnEmpty);

	const parsed = $derived(parseCspText(text));
	const textHasErrors = $derived(hasErrors(parsed.diagnostics));
	const csp = $derived<Csp>(parseCspText(validText).csp!);

	const scenario = $derived<ArcScenario>({
		algorithm,
		text: validText,
		revisit,
		split,
		restart,
		arcs,
		excludeSource,
		stopOnEmpty
	});
	const result = $derived(runArc(csp, scenario));
	const arc = $derived(result.arc);
	const steps = $derived<readonly (GacStep | Ac3Step)[]>(arc.run.steps);
	const stepper = new Stepper(() => steps.length, { speed: 1.5 });
	const step = $derived(stepper.index);

	syncToHash<SavedArcState>(() => ({ ...scenario, step }), {
		validate: isSavedArcState,
		onLoad(saved) {
			const s = completeArcState(saved, presetById);
			load(s, s.step);
		}
	});

	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(ARC_PRESETS.find((p) => p.id === presetId) ?? null);

	function load(s: ArcScenario, at = 0) {
		stepper.pause();
		algorithm = s.algorithm;
		text = s.text;
		validText = s.text;
		revisit = s.revisit;
		split = s.split;
		restart = s.restart;
		arcs = s.arcs;
		excludeSource = s.excludeSource;
		stopOnEmpty = s.stopOnEmpty;
		stepper.set(at);
	}

	function loadPreset(p: Preset<ArcScenario>) {
		load(p.value, 0);
	}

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

	const current = $derived(steps[step]);
	const row = $derived(domainRowAt(arc, step));
	const focus = $derived(focusAt(arc, step));
	const supports = $derived(supportRows(arc, step));
	const lines = $derived(
		arc.kind === 'gac'
			? gacLines(current as GacStep | undefined)
			: ac3Lines(current as Ac3Step | undefined)
	);
	const code = $derived(arc.kind === 'gac' ? gacPseudocode(revisit) : AC3_PSEUDOCODE);
	const split3 = $derived(arc.kind === 'gac' && split ? splitTreeAt(arc.run, step) : []);
	const depths = $derived(splitDepths(split3));
	const atEnd = $derived(stepper.total > 0 && stepper.atEnd);

	function describe(i: number): string {
		return arc.kind === 'gac'
			? describeGacStep(arc.run, i, { split, restart })
			: describeAc3Step(arc.run, i, { script: arc.script });
	}

	/** The outcome reached at this step (once arc consistency has finished). */
	const outcomeNow = $derived.by((): Outcome | null => {
		if (!current) return null;
		if (current.kind === 'outcome') return current.outcome;
		if (current.kind !== 'end') return null;
		// A run stopped by its limit before arc consistency finished has no outcome.
		if (arc.kind === 'ac3') return arc.run.limited ? null : arc.run.outcome;
		return arc.run.steps.some((x) => x.kind === 'outcome') ? arc.run.outcome : null;
	});

	/** The arc being checked and the to-do list or queue after the step. */
	const work = $derived.by(() => {
		const s = current;
		if (!s) return { processed: null, list: [] as string[], added: new Set<string>() };
		if (arc.kind === 'gac') {
			const g = s as GacStep;
			const processed = g.kind === 'arc' ? pmArcText(csp, g.arc) : null;
			const added = new Set(
				g.kind === 'arc'
					? g.added.map((a) => pmArcText(csp, a))
					: g.kind === 'branch'
						? g.added.map((a) => pmArcText(csp, a))
						: []
			);
			return { processed, list: g.todo.map((a) => pmArcText(csp, a)), added };
		}
		const a = s as Ac3Step;
		const processed = a.kind === 'revise' ? arcText(csp, a.arc) : null;
		const added = new Set(a.kind === 'revise' ? a.added.map((x) => arcText(csp, x)) : []);
		return { processed, list: a.queue.map((x) => arcText(csp, x)), added };
	});
	const recheck = $derived(
		current?.kind === 'revise' && arc.kind === 'ac3' && arc.script
			? (current as Extract<Ac3Step, { kind: 'revise' }>).recheck.map((x) => arcText(csp, x))
			: []
	);

	const gacArc = $derived(
		current?.kind === 'arc' ? (current as Extract<GacStep, { kind: 'arc' }>).arc : null
	);
	const gacAdded = $derived(
		current?.kind === 'arc'
			? (current as Extract<GacStep, { kind: 'arc' }>).added
			: current?.kind === 'branch'
				? (current as Extract<GacStep, { kind: 'branch' }>).added
				: []
	);
	const acArc = $derived(
		current?.kind === 'revise' ? (current as Extract<Ac3Step, { kind: 'revise' }>).arc : null
	);

	const algorithmOptions: { value: AlgorithmId; label: string; title: string }[] = [
		{
			value: 'gac',
			label: 'Constraint network',
			title: 'Arcs ⟨X, c⟩ and the to-do list (CSPs and Arc Consistency)'
		},
		{
			value: 'ac3',
			label: 'AC-3',
			title: 'Arcs X → Y and the queue (Constraint Satisfaction Problems)'
		}
	];
	const revisitOptions: { value: RevisitRule; label: string }[] = [
		{ value: 'other', label: 'Arcs of the other constraints (c′ ≠ c)' },
		{ value: 'all', label: 'Every arc whose Ȳ lost a value (slide 14 as written)' }
	];

	const backtrackingLink = $derived(toolLink('backtracking', { text: validText }));
	const cspLink = $derived(toolLink('csp', { problem: 'custom', text: validText }));
	const drawLabel = $derived(
		`${algorithm === 'gac' ? 'Constraint network' : 'Constraint graph'} at step ${step + 1}. ${describe(step)}`
	);

	// Compact step bar on narrow screens.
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
		<PresetMenu presets={ARC_PRESETS} selected={presetId} onselect={loadPreset} align="end" />
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<div class="setup">
			<Panel
				title="Problem"
				subtitle="{csp.variables.length} variables · {csp.constraints.length} constraints"
			>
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
				{#if backtrackingLink || cspLink}
					<p class="links">
						{#if cspLink}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a href={cspLink}
								><Icon name="arrow-right" size={14} /> Edit an assignment of this CSP</a
							>
						{/if}
						{#if backtrackingLink}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a href={backtrackingLink}
								><Icon name="arrow-right" size={14} /> Backtracking search on this CSP</a
							>
						{/if}
					</p>
				{/if}
			</Panel>

			<Panel title="Algorithm">
				<div class="controls">
					<SegmentedControl
						label="Convention"
						showLabel
						options={algorithmOptions}
						value={algorithm}
						onchange={(v) => change(() => (algorithm = v))}
					/>
					{#if algorithm === 'gac'}
						<Select
							label="Arcs added back when dom(X) shrinks"
							size="sm"
							options={revisitOptions}
							value={revisit}
							onchange={(v) => change(() => (revisit = v))}
						/>
						<Toggle
							label="Domain splitting"
							description="When some domains keep several values, split the first such domain in half and solve each half (slide 16)."
							checked={split}
							onchange={(v) => change(() => (split = v))}
						/>
						<Toggle
							label="Put every arc back after a split"
							description="Restart from scratch instead of putting back only the arcs of the split variable’s constraints."
							checked={restart}
							disabled={!split}
							onchange={(v) => change(() => (restart = v))}
						/>
						<p class="hint">
							The slides state the rules but print no algorithm; this is the textbook’s generalized
							arc consistency with a to-do list of arcs (TDA), first in, first out. TDA starts in
							constraint order and an arc already on it is not added again.
						</p>
					{:else}
						<div class="arcs">
							<TextField
								label="Arcs to check (empty: run the queue)"
								description="Arcs in order, e.g. SA → NSW, NSW → SA (also -> or a space)."
								size="sm"
								mono
								value={arcs}
								maxlength={MAX_ARCS_LENGTH}
								error={result.diagnostics.find((d) => d.span?.source === 'arcs')?.message}
								oninput={(e) => {
									const v = e.currentTarget.value;
									change(() => (arcs = v));
								}}
							/>
						</div>
						<Toggle
							label="Leave Xj out when re-adding (Xk, Xi)"
							description="As the textbook does; slide 41 adds every neighbor of Xi."
							checked={excludeSource}
							onchange={(v) => change(() => (excludeSource = v))}
						/>
						<p class="hint">
							The queue starts with the arcs (Xi, Xj) for Xi in variable order and Xj among its
							neighbors in variable order; an arc already in the queue is not added again.
						</p>
					{/if}
					<Toggle
						label="Stop at an empty domain"
						description={algorithm === 'ac3'
							? 'As printed on slide 41, the loop goes on after a domain becomes empty.'
							: 'Off: the algorithm runs until TDA is empty, also past an empty domain.'}
						checked={stopOnEmpty}
						onchange={(v) => change(() => (stopOnEmpty = v))}
					/>
				</div>
			</Panel>
		</div>

		<section class="run" aria-label="Arc consistency run" bind:this={runArea}>
			<div class="step-bar" bind:this={stepBar}>
				<StepControls {stepper} ariaLabel="Arc consistency steps" speeds={[0.5, 1, 2, 4, 8]}>
					{#snippet label(i)}{describe(i)}{/snippet}
				</StepControls>
			</div>

			{#if textHasErrors}
				<Callout tone="warn">
					The CSP text has errors (listed under the editor). The run uses the last CSP without
					errors.
				</Callout>
			{/if}
			{#each result.diagnostics.filter((d) => d.span?.source !== 'arcs') as d, i (i)}
				<Callout tone="warn">{d.message}</Callout>
			{/each}

			<div class="views">
				<Panel
					title={algorithm === 'gac' ? 'Constraint network' : 'Constraint graph'}
					subtitle={algorithm === 'gac'
						? 'heavy: the arc being processed'
						: 'arrow: the arc X → Y being checked'}
				>
					{#if arc.kind === 'gac'}
						<ConstraintNetwork
							{csp}
							domains={current?.domains ?? []}
							unary={false}
							removed={row.removed}
							arc={gacArc}
							added={gacAdded}
							label={drawLabel}
						/>
					{:else}
						<ConstraintGraph
							{csp}
							domains={current?.domains ?? null}
							removed={row.removed}
							arc={acArc}
							current={focus.variable}
							label={drawLabel}
						/>
					{/if}
				</Panel>
				<div class="side">
					<Panel
						title={algorithm === 'gac' ? 'To-do list (TDA)' : 'Queue'}
						subtitle="{work.list.length} arcs"
					>
						{#if work.processed}
							<p class="processed">
								<span class="tag">{algorithm === 'gac' ? 'Processed' : 'Removed first'}</span>
								<span class="arc current">{work.processed}</span>
							</p>
						{/if}
						{#if work.list.length}
							<ol
								class="arcs-list"
								aria-label={algorithm === 'gac'
									? 'Arcs on TDA, first first'
									: 'Arcs in the queue, first first'}
							>
								{#each work.list as a, i (i)}
									<li class={['arc', { added: work.added.has(a) }]}>{a}</li>
								{/each}
							</ol>
						{:else}
							<p class="hint">Empty.</p>
						{/if}
						{#if work.added.size}
							<p class="hint"><span class="arc added">Highlighted</span>: just added.</p>
						{/if}
						{#if recheck.length}
							<p class="hint">
								Need to be rechecked (slide 36): {recheck.join(', ')}.
							</p>
						{/if}
					</Panel>
					{#if supports.length}
						<Panel
							title="Supports"
							subtitle={algorithm === 'gac' ? 'each value of X' : 'REMOVE-INCONSISTENT-VALUES'}
						>
							<table class="supports">
								<thead>
									<tr
										><th scope="col">Value</th><th scope="col"
											>{algorithm === 'gac' ? 'Support in dom(Ȳ)' : 'Allowed value'}</th
										></tr
									>
								</thead>
								<tbody>
									{#each supports as r (r.value)}
										<tr class:gone={r.support === null}>
											<td class="mono">{r.value}</td>
											<td>{r.support ?? 'none: delete'}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</Panel>
					{/if}
				</div>
			</div>

			<Panel title="Domains" subtitle="after this step; struck out: deleted by it">
				<DomainTable
					{csp}
					rows={[row]}
					caption="Domains after this step"
					focus={focus.variable !== null ? [focus.variable] : []}
				/>
				<p class="hint">
					Checks so far: {formatCount(current?.checks ?? 0)} arcs.
				</p>
			</Panel>

			<div class="views">
				<Panel
					title="Pseudocode"
					subtitle={algorithm === 'gac' ? 'arc consistency with TDA' : 'AC-3'}
				>
					<ol class="code" aria-label="Pseudocode">
						{#each code as l, i (i)}
							<li
								class:on={lines.includes(i + 1)}
								aria-current={lines.includes(i + 1) ? 'step' : undefined}
							>
								<code>{l || ' '}</code>
							</li>
						{/each}
					</ol>
					<p class="code-note">
						{#if algorithm === 'gac'}
							The rules of slides 11–16 as the textbook writes them.
							<CitationTag cite={{ deck: 'csp-pm', slide: [11, 16] }} />
						{:else}
							As printed on slide 41. <CitationTag cite={{ deck: 'csp', slide: 41 }} />
						{/if}
					</p>
				</Panel>
				<Panel title="Outcome" subtitle="when every arc is consistent">
					<ul class="outcomes">
						{#each ['empty', 'unique', 'several'] as const as o (o)}
							<li class={[o, { on: outcomeNow === o }]}>
								{#if outcomeNow === o}<Icon name="arrow-right" size={14} />{/if}
								{OUTCOME_TEXT[o]}
							</li>
						{/each}
					</ul>
					<p class="code-note"><CitationTag cite={{ deck: 'csp-pm', slide: [14, 15] }} /></p>
					{#if split3.length > 1 || (arc.kind === 'gac' && split)}
						<h3 class="sub">Domain splitting</h3>
						<ul class="split" aria-label="Split tree">
							{#each split3 as it (it.id)}
								<li class:current={it.current} style="--depth: {depths.get(it.id) ?? 0}">
									<span class="mono">{it.label}</span>
									{#if it.outcome === 'unique'}<Badge tone="accept">solution</Badge>
									{:else if it.outcome === 'empty'}<Badge tone="reject">no solution</Badge>
									{:else if it.outcome === 'several'}<Badge tone="info">split</Badge>{/if}
									{#if it.solution}<span class="sol">{it.solution}</span>{/if}
								</li>
							{/each}
						</ul>
					{/if}
					{#if atEnd}
						<p class="result" role="status">{describe(step)}</p>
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
							<Button size="sm" variant="ghost" onclick={() => load(presetById(p.id)!, 0)}>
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
								<Button size="sm" onclick={() => load(presetById(p.id)!, 0)}>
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

<StepDock
	{stepper}
	visible={!barInView && runInView}
	onreveal={revealSteps}
	label="Arc consistency steps"
/>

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
			grid-template-columns: minmax(0, 6fr) minmax(0, 6fr);
		}
		.views {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		}
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.preset-note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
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
	.controls :global(select) {
		max-width: 100%;
	}
	.arcs {
		align-self: stretch;
		max-width: 30rem;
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
	.processed {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
		margin: 0 0 var(--space-2);
	}
	.tag {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.arcs-list {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		max-height: 14rem;
		margin: 0;
		padding: 0;
		overflow-y: auto;
		list-style: none;
	}
	.arc {
		display: inline-block;
		padding: 1px 8px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--surface);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		white-space: nowrap;
	}
	.arc.current {
		border: 2px solid var(--active);
		background: var(--active-soft);
		font-weight: 600;
	}
	.arc.added {
		border-color: var(--info);
		background: var(--info-soft);
	}
	.supports {
		width: 100%;
		font-size: var(--text-sm);
	}
	.supports th,
	.supports td {
		padding: 3px 6px;
		border-bottom: 1px solid var(--border);
		text-align: left;
	}
	.supports th {
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.supports tr.gone td {
		color: var(--reject);
	}
	.supports tr.gone td:first-child {
		text-decoration: line-through;
	}
	.mono {
		font-family: var(--font-mono);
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
	.outcomes {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	.outcomes li {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 4px 8px;
		border-left: 3px solid var(--border);
		color: var(--text-2);
	}
	.outcomes li.on {
		color: var(--text);
		font-weight: 600;
	}
	.outcomes li.on.empty {
		border-color: var(--reject);
		background: var(--reject-soft);
	}
	.outcomes li.on.unique {
		border-color: var(--accept);
		background: var(--accept-soft);
	}
	.outcomes li.on.several {
		border-color: var(--info);
		background: var(--info-soft);
	}
	.sub {
		margin: var(--space-4) 0 var(--space-2);
		font-size: var(--text-base);
	}
	.split {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	.split li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px var(--space-2);
		margin-left: calc(var(--depth) * 1.25rem);
		padding: 2px 8px;
		border-left: 3px solid var(--border);
	}
	.split li.current {
		border-left-color: var(--active);
		background: var(--active-soft);
	}
	.sol {
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.result {
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accent);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accent-soft);
		font-size: var(--text-sm);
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
