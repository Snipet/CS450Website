<script lang="ts">
	import { tick } from 'svelte';
	import {
		Button,
		CitationTag,
		Disclosure,
		Icon,
		Kbd,
		Panel,
		PresetMenu,
		RichText,
		Stepper,
		Tabs,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { hasErrors } from '$lib/theory/diagnostics';
	import { ENSEMBLE_DATA, type ErrorConvention, parseData1D } from '$lib/theory/trees';
	import { tool } from '$lib/tools/catalog/ensembles';
	import { toolLink } from '$lib/tools/links';
	import BaggingView from '$lib/tools/ensembles/BaggingView.svelte';
	import BoostingView from '$lib/tools/ensembles/BoostingView.svelte';
	import CompareView from '$lib/tools/ensembles/CompareView.svelte';
	import ConstructView from '$lib/tools/ensembles/ConstructView.svelte';
	import WhyView from '$lib/tools/ensembles/WhyView.svelte';
	import { NOTES, QUESTIONS } from '$lib/tools/ensembles/content';
	import { ENSEMBLES_PRESETS, matchPreset, presetById } from '$lib/tools/ensembles/presets';
	import {
		type EnsemblesScenario,
		type EnsemblesState,
		type LabelExample,
		type SampleSource,
		type SavedEnsemblesState,
		type View,
		completeEnsemblesState,
		defaultEnsemblesState,
		isSavedEnsemblesState,
		oddIn,
		wholeIn,
		MAX_DRAWS,
		MAX_SEED
	} from '$lib/tools/ensembles/state';
	import {
		dataOf,
		isSlideData,
		runBagging,
		runBoosting,
		stepCount
	} from '$lib/tools/ensembles/view';
	import { MAX_ROUNDS } from '$lib/theory/trees';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultEnsemblesState();

	let view = $state<View>(initial.view);
	let n = $state(initial.n);
	let eps = $state(initial.eps);
	/** The data text as typed, and the last text without errors (what the views use). */
	let dataText = $state(initial.data);
	let validData = $state(initial.data);
	let bagSource = $state<SampleSource>(initial.bagSource);
	let bagRounds = $state(initial.bagRounds);
	let bagSeed = $state(initial.bagSeed);
	let boostSource = $state<SampleSource>(initial.boostSource);
	let boostRounds = $state(initial.boostRounds);
	let boostSeed = $state(initial.boostSeed);
	let convention = $state<ErrorConvention>(initial.convention);
	let labels = $state<LabelExample>(initial.labels);
	let draws = $state(initial.draws);

	const parsed = $derived(parseData1D(dataText));
	const data = $derived(dataOf(validData));
	const slideData = $derived(isSlideData(data));
	const bag = $derived(runBagging(data, { bagSource, bagRounds, bagSeed }));
	const boost = $derived(runBoosting(data, { boostSource, boostRounds, boostSeed, convention }));

	const bagStepper = new Stepper(() => stepCount(bag.result.rounds.length), { speed: 1 });
	const boostStepper = new Stepper(() => stepCount(boost.result.rounds.length), { speed: 0.6 });
	const active = $derived(
		view === 'bagging' ? bagStepper : view === 'boosting' ? boostStepper : null
	);

	const scenario = $derived<EnsemblesScenario>({
		view,
		n,
		eps,
		data: validData,
		bagSource,
		bagRounds,
		bagSeed,
		boostSource,
		boostRounds,
		boostSeed,
		convention,
		labels,
		draws
	});

	syncToHash<SavedEnsemblesState>(
		() => ({ ...scenario, steps: { bagging: bagStepper.index, boosting: boostStepper.index } }),
		{
			validate: isSavedEnsemblesState,
			onLoad(saved) {
				const base = saved.preset ? presetById(saved.preset)?.value : undefined;
				load(completeEnsemblesState(saved, base));
			}
		}
	);

	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(ENSEMBLES_PRESETS.find((p) => p.id === presetId) ?? null);

	function load(s: EnsemblesState) {
		bagStepper.pause();
		boostStepper.pause();
		view = s.view;
		n = s.n;
		eps = s.eps;
		dataText = s.data;
		validData = s.data;
		bagSource = s.bagSource;
		bagRounds = s.bagRounds;
		bagSeed = s.bagSeed;
		boostSource = s.boostSource;
		boostRounds = s.boostRounds;
		boostSeed = s.boostSeed;
		convention = s.convention;
		labels = s.labels;
		draws = s.draws;
		bagStepper.set(s.steps.bagging);
		boostStepper.set(s.steps.boosting);
	}

	function loadPreset(p: Preset<EnsemblesScenario>) {
		load({ ...p.value, steps: { bagging: 0, boosting: 0 } });
	}

	async function openPreset(id: string) {
		const p = presetById(id);
		if (!p) return;
		loadPreset(p);
		await tick();
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		toolArea?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	/** Applies a change; a trace shown at its last step stays at its last step. */
	function change(apply: () => void) {
		const ends = [bagStepper, boostStepper].map((s) => s.total > 1 && s.atEnd);
		apply();
		[bagStepper, boostStepper].forEach((s, i) => {
			if (ends[i]) s.last();
		});
	}

	function editData(value: string) {
		dataText = value;
		if (hasErrors(parseData1D(value).diagnostics) || value === validData) return;
		change(() => (validData = value));
	}

	function resetData() {
		dataText = ENSEMBLE_DATA;
		change(() => (validData = ENSEMBLE_DATA));
	}

	function editBagging(patch: { source?: SampleSource; rounds?: number; seed?: number }) {
		change(() => {
			if (patch.source) bagSource = patch.source;
			if (patch.rounds !== undefined) bagRounds = wholeIn(patch.rounds, 1, MAX_ROUNDS);
			if (patch.seed !== undefined) bagSeed = wholeIn(patch.seed, 0, MAX_SEED);
		});
	}

	function editBoosting(patch: { source?: SampleSource; rounds?: number; seed?: number }) {
		change(() => {
			if (patch.source) boostSource = patch.source;
			if (patch.rounds !== undefined) boostRounds = wholeIn(patch.rounds, 1, MAX_ROUNDS);
			if (patch.seed !== undefined) boostSeed = wholeIn(patch.seed, 0, MAX_SEED);
		});
	}

	const tabs = [
		{ id: 'why', label: 'Why it works' },
		{ id: 'construct', label: 'Constructing' },
		{ id: 'bagging', label: 'Bagging' },
		{ id: 'boosting', label: 'AdaBoost' },
		{ id: 'compare', label: 'Compared' }
	];
	const VIEW_TEXT: Record<View, string> = {
		why: 'The error rate of a majority vote of n base classifiers, each with error rate ε: identical classifiers against independent ones.',
		construct:
			'The general procedure and the four ways to make base classifiers differ, with the class-label vote.',
		bagging:
			'Bagging with decision stumps: a bootstrap sample and a stump per round, then the majority vote.',
		boosting:
			'AdaBoost with decision stumps: weights, a sample drawn by weight, ε and α per round, the weight update, and the weighted vote.',
		compare:
			'Bootstrap samples (bagging) beside reweighted examples (boosting), the chance an instance is left out, and Table 5.5.'
	};

	const forestLink = toolLink('random-forest', {});
	const treeLink = toolLink('decision-tree', {});
	let toolArea = $state<HTMLElement>();
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={ENSEMBLES_PRESETS} selected={presetId} onselect={loadPreset} align="end" />
	{/snippet}

	<div
		class="tool"
		tabindex="-1"
		bind:this={toolArea}
		{@attach active ? stepperKeys(active) : undefined}
	>
		<Tabs label="Ensemble views" {tabs} value={view} onchange={(id) => (view = id as View)}>
			{#snippet children(id)}
				<p class="view-text">{VIEW_TEXT[id as View]}</p>
				{#if preset}
					<div class="preset-note">
						<p><strong>{preset.label}.</strong> {preset.description}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}
				{#if id === 'why'}
					<WhyView
						{n}
						{eps}
						onn={(v) => (n = oddIn(v))}
						oneps={(v) => (eps = Math.min(1, Math.max(0, Math.round(v * 1e6) / 1e6)))}
					/>
				{:else if id === 'construct'}
					<ConstructView {labels} onlabels={(v) => (labels = v)} onview={(v) => (view = v)} />
				{:else if id === 'bagging'}
					<BaggingView
						{data}
						{dataText}
						dataDiagnostics={parsed.diagnostics}
						{slideData}
						ondata={editData}
						onresetdata={resetData}
						source={bagSource}
						rounds={bagRounds}
						seed={bagSeed}
						onsampling={editBagging}
						run={bag}
						stepper={bagStepper}
					/>
				{:else if id === 'boosting'}
					<BoostingView
						{data}
						{dataText}
						dataDiagnostics={parsed.diagnostics}
						{slideData}
						ondata={editData}
						onresetdata={resetData}
						source={boostSource}
						rounds={boostRounds}
						seed={boostSeed}
						{convention}
						onsampling={editBoosting}
						onconvention={(c) => change(() => (convention = c))}
						run={boost}
						stepper={boostStepper}
					/>
				{:else}
					<CompareView
						{data}
						{bag}
						{boost}
						{draws}
						ondraws={(v) => (draws = wholeIn(v, 1, MAX_DRAWS))}
					/>
				{/if}
				{#if id === 'bagging' || id === 'boosting'}
					<p class="keys">
						With focus in the tool: <Kbd>←</Kbd>
						<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
						<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
					</p>
				{/if}
			{/snippet}
		</Tabs>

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
						{#if note.preset}
							{@const p = note.preset}
							<Button size="sm" variant="ghost" onclick={() => openPreset(p.id)}>
								{#snippet icon()}<Icon name="play" />{/snippet}
								Load “{p.label}”
							</Button>
						{/if}
						{#if note.id === 'unstable' && treeLink}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a class="link" href={treeLink}>Decision trees</a>
						{/if}
						{#if note.id === 'summary' && forestLink}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a class="link" href={forestLink}>Random forests</a>
						{/if}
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
	.view-text {
		margin: 0 0 var(--space-3);
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.preset-note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		margin-bottom: var(--space-4);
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
	.keys {
		margin: var(--space-4) 0 0;
		color: var(--text-3);
		font-size: var(--text-sm);
		line-height: 1.8;
	}
	@media (hover: none) {
		.keys {
			display: none;
		}
	}
	/* Tables and step bars shared by the views. */
	.tool :global(.step-bar) {
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
		box-shadow: var(--shadow-sm);
	}
	@media (min-width: 720px) {
		.tool :global(.step-bar) {
			position: sticky;
			top: calc(56px + var(--space-2));
			z-index: 20;
			box-shadow: var(--shadow);
		}
	}
	.tool :global(.table-scroll) {
		max-width: 100%;
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
	}
	.tool :global(.table-scroll:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.tool :global(.data-table) {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-xs);
	}
	.tool :global(.data-table th),
	.tool :global(.data-table td) {
		padding: 3px var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	.tool :global(.data-table thead th) {
		background: var(--surface-2);
		color: var(--text-2);
		font-weight: 600;
	}
	.tool :global(.data-table tbody th),
	.tool :global(.data-table tfoot th) {
		color: var(--text-2);
		font-weight: 500;
	}
	.tool :global(.data-table .num) {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.tool :global(.data-table tr.on > *) {
		background: var(--active-soft);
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
	.link {
		font-size: var(--text-sm);
	}
	/* Long preset names wrap on narrow screens. */
	.note :global(.btn),
	.question :global(.btn) {
		max-width: 100%;
		height: auto;
		min-height: 30px;
		padding-block: 6px;
		line-height: 1.3;
		white-space: normal;
		text-align: left;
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
