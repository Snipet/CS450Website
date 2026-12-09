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
		plainText,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { hasErrors } from '$lib/theory/diagnostics';
	import {
		annotateTree,
		formatTreeText,
		parseDataset,
		parseTreeText,
		reducedErrorPrune
	} from '$lib/theory/trees';
	import { tool } from '$lib/tools/catalog/decision-tree';
	import { toolLink } from '$lib/tools/links';
	import BuildView from '$lib/tools/decision-tree/BuildView.svelte';
	import ClassifyView from '$lib/tools/decision-tree/ClassifyView.svelte';
	import ImpurityView from '$lib/tools/decision-tree/ImpurityView.svelte';
	import PruneView from '$lib/tools/decision-tree/PruneView.svelte';
	import RegionsView from '$lib/tools/decision-tree/RegionsView.svelte';
	import {
		type BuildSettings,
		choicePath,
		runBuild,
		withChoice
	} from '$lib/tools/decision-tree/build';
	import {
		defaultRecord,
		fitsRecord,
		recordValues,
		walkSteps
	} from '$lib/tools/decision-tree/classify';
	import { NOTES, QUESTIONS } from '$lib/tools/decision-tree/content';
	import { DECISION_TREE_PRESETS, matchPreset, presetById } from '$lib/tools/decision-tree/presets';
	import { pruneViewSteps } from '$lib/tools/decision-tree/prune-view';
	import {
		completeDecisionTreeState,
		defaultDecisionTreeState,
		isSavedDecisionTreeState,
		type DecisionTreeScenario,
		type SavedDecisionTreeState,
		type DecisionTreeState,
		type RegionSettings,
		type TreeSource,
		type View
	} from '$lib/tools/decision-tree/state';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultDecisionTreeState();

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	let view = $state<View>(initial.view);
	/** The data text as typed, and the last text without errors (what the views use). */
	let dataText = $state(initial.data);
	let validData = $state(initial.data);
	let settings = $state<BuildSettings>({
		algorithm: initial.algorithm,
		measure: initial.measure,
		criterion: initial.criterion,
		nominal: initial.nominal,
		thresholds: initial.thresholds,
		maxDepth: initial.maxDepth,
		minSplit: initial.minSplit,
		minLeaf: initial.minLeaf,
		minGain: initial.minGain
	});
	let choices = $state<Record<string, string>>(initial.choices);
	let decimals = $state<3 | 4>(initial.decimals);
	let open = $state<string[]>(initial.open);
	let source = $state<TreeSource>(initial.source);
	let treeText = $state(initial.tree);
	let record = $state<string[]>(initial.record);
	let regions = $state<RegionSettings>(initial.regions);
	let counts = $state<number[]>(initial.counts);
	let uniform = $state(initial.uniform);

	// ------------------------------------------------------------------
	// Data, the learned tree, and the given tree
	// ------------------------------------------------------------------

	const parsedData = $derived(parseDataset(dataText));
	const dataHasErrors = $derived(hasErrors(parsedData.diagnostics));
	const data = $derived(parseDataset(validData).data!);
	const build = $derived(runBuild(data, settings, choices));
	const parsedTree = $derived(parseTreeText(treeText, data.attributes, data.classes));
	const given = $derived(
		parsedTree.tree ? annotateTree(parsedTree.tree, data, data.training) : null
	);
	const activeTree = $derived(source === 'text' ? given : build.tree);
	const effRecord = $derived(fitsRecord(record, data.attributes) ? record : defaultRecord(data));
	const walk = $derived(
		activeTree
			? walkSteps(activeTree, data.attributes, recordValues(effRecord, data.attributes))
			: []
	);
	const pruneResult = $derived(
		activeTree ? reducedErrorPrune(activeTree, data, data.validation) : null
	);
	const pruneSteps = $derived(pruneResult ? pruneViewSteps(pruneResult) : []);

	const buildStepper = new Stepper(() => build.steps.length, { speed: 1 });
	const walkStepper = new Stepper(() => walk.length, { speed: 1 });
	const pruneStepper = new Stepper(() => pruneSteps.length, { speed: 1 });
	const active = $derived(
		view === 'build'
			? buildStepper
			: view === 'classify'
				? walkStepper
				: view === 'prune'
					? pruneStepper
					: null
	);

	const scenario = $derived<DecisionTreeScenario>({
		view,
		data: validData,
		...settings,
		choices,
		decimals,
		open,
		source,
		tree: treeText,
		record: effRecord,
		regions,
		counts,
		uniform
	});

	syncToHash<SavedDecisionTreeState>(
		() => ({
			...scenario,
			steps: { build: buildStepper.index, classify: walkStepper.index, prune: pruneStepper.index }
		}),
		{
			validate: isSavedDecisionTreeState,
			onLoad(saved) {
				const base = saved.preset ? presetById(saved.preset)?.value : undefined;
				load(completeDecisionTreeState(saved, base));
			}
		}
	);

	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(DECISION_TREE_PRESETS.find((p) => p.id === presetId) ?? null);
	// The menu lists plain text: its labels and descriptions hold no markup.
	const menuPresets = DECISION_TREE_PRESETS.map((p) => ({
		...p,
		label: plainText(p.label),
		description: p.description && plainText(p.description)
	}));

	function load(s: DecisionTreeState) {
		for (const st of [buildStepper, walkStepper, pruneStepper]) st.pause();
		view = s.view;
		dataText = s.data;
		validData = s.data;
		settings = {
			algorithm: s.algorithm,
			measure: s.measure,
			criterion: s.criterion,
			nominal: s.nominal,
			thresholds: s.thresholds,
			maxDepth: s.maxDepth,
			minSplit: s.minSplit,
			minLeaf: s.minLeaf,
			minGain: s.minGain
		};
		choices = { ...s.choices };
		decimals = s.decimals;
		open = [...s.open];
		source = s.source;
		treeText = s.tree;
		record = [...s.record];
		regions = { ...s.regions };
		counts = [...s.counts];
		uniform = s.uniform;
		buildStepper.set(s.steps.build);
		walkStepper.set(s.steps.classify);
		pruneStepper.set(s.steps.prune);
	}

	function loadPreset(p: Preset<DecisionTreeScenario>) {
		load({ ...p.value, steps: { build: 0, classify: 0, prune: 0 } });
	}

	async function openPreset(id: string) {
		const p = presetById(id);
		if (!p) return;
		loadPreset(p);
		await tick();
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		toolArea?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	// ------------------------------------------------------------------
	// Edits
	// ------------------------------------------------------------------

	/** Applies a change; a trace shown at its last step stays at its last step. */
	function change(apply: () => void) {
		const ends = [buildStepper, walkStepper, pruneStepper].map((s) => s.total > 1 && s.atEnd);
		apply();
		[buildStepper, walkStepper, pruneStepper].forEach((s, i) => {
			if (ends[i]) s.last();
		});
	}

	function editData(value: string) {
		dataText = value;
		if (hasErrors(parseDataset(value).diagnostics) || value === validData) return;
		change(() => (validData = value));
	}

	function editSettings(patch: Partial<BuildSettings>) {
		change(() => (settings = { ...settings, ...patch }));
	}

	function choose(key: string | null) {
		const step = build.steps[buildStepper.index];
		if (!step) return;
		const path = choicePath(build, step.node, data.attributes);
		choices = withChoice(choices, path, key);
	}

	function toggleOpen(name: string) {
		open = open.includes(name) ? open.filter((n) => n !== name) : [...open, name];
	}

	function copyLearned() {
		treeText = formatTreeText(build.tree, data.attributes);
		source = 'text';
	}

	const choiceCount = $derived(Object.keys(choices).length);
	const learnedNote = $derived(
		`The tree the Build view grows (${settings.algorithm === 'id3' ? 'ID3' : 'Hunt’s algorithm'}, ${
			settings.measure === 'entropy'
				? 'entropy'
				: settings.measure === 'gini'
					? 'Gini'
					: 'misclassification error'
		}${choiceCount ? ', splits chosen by hand' : ''}).`
	);

	const tabs = [
		{ id: 'build', label: 'Build' },
		{ id: 'classify', label: 'Classify' },
		{ id: 'prune', label: 'Prune' },
		{ id: 'regions', label: 'Regions' },
		{ id: 'impurity', label: 'Impurity' }
	];
	const VIEW_TEXT: Record<View, string> = {
		build:
			'Grow a tree node by node with ID3 or Hunt’s algorithm: the examples at each node and the gain of every candidate split.',
		classify:
			'Apply a tree to a record, root to leaf; read its rules; error rates on the training, validation, and test records.',
		prune:
			'Reduced-error pruning: from the leaves up, replace a node by its most popular class when validation accuracy does not go down.',
		regions:
			'Decision regions of a tree on two numeric attributes against a straight boundary, and error against tree size.',
		impurity: 'Entropy, Gini, and misclassification error of class counts.'
	};

	const ensemblesLink = toolLink('ensembles', {});
	let toolArea = $state<HTMLElement>();
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={menuPresets} selected={presetId} onselect={loadPreset} align="end" />
	{/snippet}

	<div
		class="tool"
		tabindex="-1"
		bind:this={toolArea}
		{@attach active ? stepperKeys(active) : undefined}
	>
		<Tabs label="Decision tree views" {tabs} value={view} onchange={(id) => (view = id as View)}>
			{#snippet children(id)}
				<p class="view-text">{VIEW_TEXT[id as View]}</p>
				{#if preset}
					<div class="preset-note">
						<p>
							<strong><RichText text={preset.label} />.</strong>
							<RichText text={preset.description ?? ''} />
						</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}
				{#if id === 'build'}
					<BuildView
						{data}
						{dataText}
						dataDiagnostics={parsedData.diagnostics}
						{dataHasErrors}
						ondata={editData}
						{settings}
						onsettings={editSettings}
						result={build}
						stepper={buildStepper}
						{decimals}
						ondecimals={(d) => (decimals = d)}
						{open}
						ontoggle={toggleOpen}
						onchoose={choose}
						{choiceCount}
						onresetchoices={() => (choices = {})}
					/>
				{:else if id === 'classify'}
					<ClassifyView
						{data}
						{source}
						onsource={(s) => (source = s)}
						{treeText}
						treeDiagnostics={parsedTree.diagnostics}
						ontree={(t) => (treeText = t)}
						oncopy={copyLearned}
						{learnedNote}
						tree={activeTree}
						record={effRecord}
						onrecord={(r) => change(() => (record = r))}
						{walk}
						stepper={walkStepper}
					/>
				{:else if id === 'prune'}
					<PruneView
						{data}
						{source}
						onsource={(s) => (source = s)}
						{treeText}
						treeDiagnostics={parsedTree.diagnostics}
						ontree={(t) => (treeText = t)}
						oncopy={copyLearned}
						{learnedNote}
						tree={activeTree}
						result={pruneResult}
						steps={pruneSteps}
						stepper={pruneStepper}
					/>
				{:else if id === 'regions'}
					<RegionsView
						settings={regions}
						onsettings={(patch) => (regions = { ...regions, ...patch })}
						table={data}
						measure={settings.measure}
						onmeasure={(m) => editSettings({ measure: m })}
						given={source === 'text' ? given : null}
					/>
				{:else}
					<ImpurityView
						{counts}
						oncounts={(c) => (counts = c)}
						{uniform}
						onuniform={(c) => (uniform = c)}
					/>
				{/if}
				{#if id !== 'impurity' && id !== 'regions'}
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
						{#if note.id === 'strengths' && ensemblesLink}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a class="link" href={ensemblesLink}>Ensembles of trees</a>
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
