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
	import { growForest, parseDataset } from '$lib/theory/trees';
	import { tool } from '$lib/tools/catalog/random-forest';
	import { defaultRecord, fitsRecord } from '$lib/tools/decision-tree/classify';
	import { toolLink } from '$lib/tools/links';
	import BuildView from '$lib/tools/random-forest/BuildView.svelte';
	import CompareView from '$lib/tools/random-forest/CompareView.svelte';
	import CurvesView from '$lib/tools/random-forest/CurvesView.svelte';
	import VoteView from '$lib/tools/random-forest/VoteView.svelte';
	import { NOTES, QUESTIONS } from '$lib/tools/random-forest/content';
	import { RANDOM_FOREST_PRESETS, matchPreset, presetById } from '$lib/tools/random-forest/presets';
	import {
		type CompareSettings,
		type CurveSettings,
		type RandomForestScenario,
		type RandomForestState,
		type SavedRandomForestState,
		type View,
		MAX_BUILD_TREES,
		MAX_COMPARE_POINTS,
		MAX_COMPARE_TREES,
		MAX_CURVE_POINTS,
		MAX_CURVE_TREES,
		MAX_EXTRA,
		MAX_M,
		MAX_NOISE,
		MAX_SEED,
		MAX_TOP_K,
		MIN_POINTS,
		completeRandomForestState,
		defaultRandomForestState,
		isSavedRandomForestState,
		numberIn,
		wholeIn
	} from '$lib/tools/random-forest/state';
	import {
		type ForestSettingsValue,
		buildTrace,
		forestOptions
	} from '$lib/tools/random-forest/view';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultRandomForestState();

	let view = $state<View>(initial.view);
	let dataText = $state(initial.data);
	let validData = $state(initial.data);
	let settings = $state<ForestSettingsValue>({
		trees: initial.trees,
		randomize: initial.randomize,
		subset: initial.subset,
		m: initial.m,
		topK: initial.topK,
		bootstrap: initial.bootstrap,
		seed: initial.seed,
		measure: initial.measure,
		algorithm: initial.algorithm
	});
	let record = $state<string[]>(initial.record);
	let curves = $state<CurveSettings>(initial.curves);
	let compare = $state<CompareSettings>(initial.compare);

	const parsed = $derived(parseDataset(dataText));
	const data = $derived(parseDataset(validData).data!);
	const forest = $derived(growForest(data, { ...forestOptions(settings, data), lean: true }));
	const trace = $derived(buildTrace(forest));
	const effRecord = $derived(fitsRecord(record, data.attributes) ? record : defaultRecord(data));

	const buildStepper = new Stepper(() => trace.length, { speed: 1.5 });

	const scenario = $derived<RandomForestScenario>({
		view,
		data: validData,
		...settings,
		record: effRecord,
		curves,
		compare
	});

	syncToHash<SavedRandomForestState>(
		() => ({ ...scenario, steps: { build: buildStepper.index } }),
		{
			validate: isSavedRandomForestState,
			onLoad(saved) {
				const base = saved.preset ? presetById(saved.preset)?.value : undefined;
				load(completeRandomForestState(saved, base));
			}
		}
	);

	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(RANDOM_FOREST_PRESETS.find((p) => p.id === presetId) ?? null);

	function load(s: RandomForestState) {
		buildStepper.pause();
		view = s.view;
		dataText = s.data;
		validData = s.data;
		settings = {
			trees: s.trees,
			randomize: s.randomize,
			subset: s.subset,
			m: s.m,
			topK: s.topK,
			bootstrap: s.bootstrap,
			seed: s.seed,
			measure: s.measure,
			algorithm: s.algorithm
		};
		record = [...s.record];
		curves = { ...s.curves };
		compare = { ...s.compare };
		buildStepper.set(s.steps.build);
	}

	function loadPreset(p: Preset<RandomForestScenario>) {
		load({ ...p.value, steps: { build: 0 } });
	}

	async function openPreset(id: string) {
		const p = presetById(id);
		if (!p) return;
		loadPreset(p);
		await tick();
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		toolArea?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	function editData(value: string) {
		dataText = value;
		if (hasErrors(parseDataset(value).diagnostics) || value === validData) return;
		validData = value;
	}

	function editSettings(patch: Partial<ForestSettingsValue>) {
		const next = { ...settings, ...patch };
		next.trees = wholeIn(next.trees, 1, MAX_BUILD_TREES);
		next.m = wholeIn(next.m, 1, MAX_M);
		next.topK = wholeIn(next.topK, 2, MAX_TOP_K);
		next.seed = wholeIn(next.seed, 0, MAX_SEED);
		settings = next;
	}

	function editCurves(patch: Partial<CurveSettings>) {
		const next = { ...curves, ...patch };
		curves = {
			...next,
			n: wholeIn(next.n, MIN_POINTS, MAX_CURVE_POINTS),
			noise: numberIn(next.noise, 0, MAX_NOISE),
			extra: wholeIn(next.extra, 0, MAX_EXTRA),
			seed: wholeIn(next.seed, 0, MAX_SEED),
			trees: wholeIn(next.trees, 1, MAX_CURVE_TREES)
		};
	}

	function editCompare(patch: Partial<CompareSettings>) {
		const next = { ...compare, ...patch };
		compare = {
			...next,
			n: wholeIn(next.n, MIN_POINTS, MAX_COMPARE_POINTS),
			noise: numberIn(next.noise, 0, MAX_NOISE),
			seed: wholeIn(next.seed, 0, MAX_SEED),
			trees: wholeIn(next.trees, 1, MAX_COMPARE_TREES)
		};
	}

	const tabs = [
		{ id: 'build', label: 'Grow' },
		{ id: 'vote', label: 'Vote' },
		{ id: 'curves', label: 'Trees and m' },
		{ id: 'compare', label: 'Forest vs tree' }
	];
	const VIEW_TEXT: Record<View, string> = {
		build:
			'Each tree from a bootstrap sample of the records, with a random subset of m features considered at each split, grown to full size without pruning.',
		vote: 'The majority vote of the trees on a record, the out-of-bag error, test error against one tree, and feature importance.',
		curves:
			'Test and out-of-bag error on generated points against the number of trees and against m, the number of features per split.',
		compare:
			'Decision regions of one unpruned tree and of a forest on the same points, and over four other training sets.'
	};

	const ensemblesLink = toolLink('ensembles', { view: 'bagging' });
	const treeLink = toolLink('decision-tree', {});
	let toolArea = $state<HTMLElement>();
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu
			presets={RANDOM_FOREST_PRESETS}
			selected={presetId}
			onselect={loadPreset}
			align="end"
		/>
	{/snippet}

	<div
		class="tool"
		tabindex="-1"
		bind:this={toolArea}
		{@attach view === 'build' ? stepperKeys(buildStepper) : undefined}
	>
		<Tabs label="Random forest views" {tabs} value={view} onchange={(id) => (view = id as View)}>
			{#snippet children(id)}
				<p class="view-text">{VIEW_TEXT[id as View]}</p>
				{#if preset}
					<div class="preset-note">
						<p><strong>{preset.label}.</strong> {preset.description}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}
				{#if id === 'build'}
					<BuildView
						{data}
						{dataText}
						dataDiagnostics={parsed.diagnostics}
						ondata={editData}
						{settings}
						onsettings={editSettings}
						{forest}
						{trace}
						stepper={buildStepper}
					/>
					<p class="keys">
						With focus in the tool: <Kbd>←</Kbd>
						<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
						<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
					</p>
				{:else if id === 'vote'}
					<VoteView
						{data}
						{dataText}
						dataDiagnostics={parsed.diagnostics}
						ondata={editData}
						{settings}
						onsettings={editSettings}
						{forest}
						record={effRecord}
						onrecord={(r) => (record = r)}
					/>
				{:else if id === 'curves'}
					<CurvesView settings={curves} onsettings={editCurves} />
				{:else}
					<CompareView settings={compare} onsettings={editCompare} />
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
						{#if note.id === 'idea' && ensemblesLink}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a class="link" href={ensemblesLink}>Bagging with decision stumps</a>
						{/if}
						{#if note.id === 'algorithm' && treeLink}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a class="link" href={treeLink}>Decision trees</a>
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
