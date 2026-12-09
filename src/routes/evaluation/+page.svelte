<script lang="ts">
	import {
		Button,
		Callout,
		CitationTag,
		Disclosure,
		Icon,
		Kbd,
		NumberField,
		Panel,
		PresetMenu,
		RichText,
		SegmentedControl,
		Select,
		StepControls,
		Stepper,
		Tabs,
		TextField,
		Toggle,
		ToolPage,
		plainText,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { hasErrors } from '$lib/theory/diagnostics';
	import { MIN_FOLDS, formatNumber, parseRecords, summarizeMatrix } from '$lib/theory/learning';
	import { tool } from '$lib/tools/catalog/evaluation';
	import ConfusionMatrix from '$lib/tools/evaluation/ConfusionMatrix.svelte';
	import FoldGrid from '$lib/tools/evaluation/FoldGrid.svelte';
	import GridHeatmap from '$lib/tools/evaluation/GridHeatmap.svelte';
	import RecordsEditor from '$lib/tools/evaluation/RecordsEditor.svelte';
	import RecordsTable from '$lib/tools/evaluation/RecordsTable.svelte';
	import Slide61 from '$lib/tools/evaluation/Slide61.svelte';
	import SplitBoxes from '$lib/tools/evaluation/SplitBoxes.svelte';
	import { NOTES, QUESTIONS } from '$lib/tools/evaluation/content';
	import {
		acc,
		comboText,
		cycleStepCount,
		cvStepCount,
		describeCvStep,
		describeCycleStep,
		describeGridStep,
		describeTallyStep,
		gridStepCount,
		tallyStepCount
	} from '$lib/tools/evaluation/describe';
	import {
		EVALUATION_PRESETS,
		matchPreset,
		presetById,
		type EvaluationScenario,
		type EvaluationTab,
		type GridSource,
		type MatrixMode
	} from '$lib/tools/evaluation/presets';
	import {
		dataPool,
		holdoutBySeed,
		hyperMark,
		hyperName,
		matrixAt,
		runCv,
		runCycle,
		runGrid,
		runMatrix,
		slideGrid,
		trainTestSplit,
		type DataSource,
		type ModelKind
	} from '$lib/tools/evaluation/run';
	import {
		FOLD_LIMIT,
		MAX_DEPTH,
		MAX_LEAF,
		MAX_LEAF_CANDIDATES,
		MAX_N,
		MAX_NEIGHBORS,
		MAX_NOISE,
		MAX_SEED,
		MIN_N,
		completeEvaluationState,
		defaultEvaluationState,
		isSavedEvaluationState,
		parseCandidates,
		type EvaluationState,
		type SavedEvaluationState
	} from '$lib/tools/evaluation/state';
	import { toolLink } from '$lib/tools/links';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultEvaluationState();
	const LAST = 10_000;

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	let tab = $state<EvaluationTab>(initial.tab);
	let data = $state<DataSource>(initial.data);
	let n = $state(initial.n);
	let noise = $state(initial.noise);
	let seed = $state(initial.seed);
	let model = $state<ModelKind>(initial.model);
	let split = $state<[number, number, number]>(initial.split);
	let folds = $state(initial.folds);
	let shuffle = $state(initial.shuffle);
	let depth = $state(initial.depth);
	let leaf = $state(initial.leaf);
	let neighbors = $state(initial.neighbors);
	let depths = $state(initial.depths);
	let leaves = $state(initial.leaves);
	let ks = $state(initial.ks);
	let gridSource = $state<GridSource>(initial.gridSource);
	let recordsText = $state(initial.records);
	let validRecords = $state(initial.records);
	let matrixMode = $state<MatrixMode>(initial.matrixMode);
	let counts = $state(initial.counts);

	// ------------------------------------------------------------------
	// Runs (recomputed when their inputs change, not per step)
	// ------------------------------------------------------------------

	const pool = $derived(dataPool(data, n, noise, seed));
	const percent = $derived({ train: split[0], validation: split[1], test: split[2] });
	const params = $derived({ depth, leaf, neighbors });
	const values = $derived(model === 'tree' ? depths : ks);
	const cycle = $derived(runCycle(pool, percent, seed, model, params, values));
	const holdout = $derived(
		holdoutBySeed(
			pool,
			percent,
			[0, 1, 2, 3, 4].map((i) => (seed + i) % (MAX_SEED + 1)),
			model,
			params,
			values
		)
	);
	const sets = $derived(trainTestSplit(pool, percent, seed));
	const cv = $derived(runCv(sets.train, folds, shuffle, seed, model, params));
	const grid = $derived(
		gridSource === 'slide'
			? slideGrid()
			: runGrid(sets, folds, shuffle, seed, model, params, { depths, leaves, ks })
	);
	const parsedRecords = $derived(parseRecords(recordsText));
	const recordsHaveErrors = $derived(hasErrors(parsedRecords.diagnostics));
	const records = $derived(parseRecords(validRecords).data!);
	const tally = $derived(runMatrix(records));

	const cycleStepper = new Stepper(() => cycleStepCount(cycle), { index: LAST });
	const cvStepper = new Stepper(() => cvStepCount(cv), { index: LAST });
	const gridStepper = new Stepper(() => gridStepCount(grid), { index: LAST });
	const matrixStepper = new Stepper(() => (matrixMode === 'records' ? tallyStepCount(tally) : 1), {
		index: LAST,
		speed: 2
	});
	const steppers = [cycleStepper, cvStepper, gridStepper, matrixStepper];

	const cycleStep = $derived(cycleStepper.index);
	const cvStep = $derived(cvStepper.index);
	const gridStep = $derived(gridStepper.index);
	const matrixStep = $derived(matrixStepper.index);

	const shownMatrix = $derived(matrixMode === 'counts' ? counts : matrixAt(tally, matrixStep));
	const shownClasses = $derived(
		matrixMode === 'counts' ? countClasses(counts.length) : tally.classes
	);
	const summary = $derived(summarizeMatrix(shownMatrix));
	const changedCell = $derived.by((): [number, number] | null => {
		if (matrixMode !== 'records' || matrixStep <= 0) return null;
		const r = records.records[matrixStep - 1];
		return r ? [records.classes.indexOf(r.actual), records.classes.indexOf(r.predicted)] : null;
	});

	function countClasses(size: number): string[] {
		const names = records.classes.length === size ? records.classes : [];
		return names.length ? names : Array.from({ length: size }, (_, i) => `class ${i + 1}`);
	}

	const lastOf = (s: Stepper) => (s.total > 0 && s.atEnd ? -1 : s.index);

	// ------------------------------------------------------------------
	// URL state
	// ------------------------------------------------------------------

	const scenario = $derived<EvaluationScenario>({
		tab,
		data,
		n,
		noise,
		seed,
		model,
		split,
		folds,
		shuffle,
		depth,
		leaf,
		neighbors,
		depths,
		leaves,
		ks,
		gridSource,
		records: validRecords,
		matrixMode,
		counts
	});

	syncToHash<SavedEvaluationState>(
		() => ({
			...scenario,
			cycleStep: lastOf(cycleStepper),
			cvStep: lastOf(cvStepper),
			gridStep: lastOf(gridStepper),
			matrixStep: lastOf(matrixStepper)
		}),
		{
			validate: isSavedEvaluationState,
			onLoad(saved) {
				load(completeEvaluationState(saved));
			}
		}
	);

	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(presetId ? presetById(presetId) : null);
	// The menu lists plain text: its labels and descriptions hold no markup.
	const menuPresets = EVALUATION_PRESETS.map((p) => ({
		...p,
		label: plainText(p.label),
		description: p.description && plainText(p.description)
	}));

	function load(s: EvaluationState) {
		for (const st of steppers) st.pause();
		tab = s.tab;
		data = s.data;
		n = s.n;
		noise = s.noise;
		seed = s.seed;
		model = s.model;
		split = [...s.split];
		folds = s.folds;
		shuffle = s.shuffle;
		depth = s.depth;
		leaf = s.leaf;
		neighbors = s.neighbors;
		depths = [...s.depths];
		leaves = [...s.leaves];
		ks = [...s.ks];
		gridSource = s.gridSource;
		recordsText = s.records;
		validRecords = s.records;
		matrixMode = s.matrixMode;
		counts = s.counts.map((r) => [...r]);
		depthsText = s.depths.join(', ');
		leavesText = s.leaves.join(', ');
		ksText = s.ks.join(', ');
		const set = (st: Stepper, i: number) => (i < 0 ? st.last() : st.set(i));
		set(cycleStepper, s.cycleStep);
		set(cvStepper, s.cvStep);
		set(gridStepper, s.gridStep);
		set(matrixStepper, s.matrixStep);
	}

	function loadPreset(p: Preset<EvaluationScenario>) {
		load({ ...p.value, cycleStep: -1, cvStep: -1, gridStep: -1, matrixStep: -1 });
	}

	let top = $state<HTMLElement>();
	function openPreset(id: string) {
		const p = presetById(id);
		if (p) loadPreset(p);
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		top?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	/** Applies a change; traces shown at their last step stay at their last step. */
	function change(apply: () => void) {
		const atEnd = steppers.map((s) => s.total > 0 && s.atEnd);
		apply();
		steppers.forEach((s, i) => {
			if (atEnd[i]) s.last();
		});
	}

	function setSplit(which: 1 | 2, v: number) {
		const other = which === 1 ? split[2] : split[1];
		const value = Math.max(0, Math.min(90 - other, Math.round(v)));
		const next: [number, number, number] =
			which === 1 ? [100 - value - other, value, other] : [100 - other - value, other, value];
		change(() => (split = next));
	}

	function newSeed() {
		let next = seed;
		while (next === seed) next = 1 + Math.floor(Math.random() * MAX_SEED);
		change(() => (seed = next));
	}

	// Candidate lists as typed
	let depthsText = $state(initial.depths.join(', '));
	let leavesText = $state(initial.leaves.join(', '));
	let ksText = $state(initial.ks.join(', '));
	const depthsParsed = $derived(parseCandidates(depthsText, 0, MAX_DEPTH));
	const leavesParsed = $derived(parseCandidates(leavesText, 1, MAX_LEAF, MAX_LEAF_CANDIDATES));
	const ksParsed = $derived(parseCandidates(ksText, 1, MAX_NEIGHBORS));
	function editCandidates(kind: 'depths' | 'leaves' | 'ks', text: string) {
		if (kind === 'depths') depthsText = text;
		else if (kind === 'leaves') leavesText = text;
		else ksText = text;
		const max = kind === 'depths' ? MAX_DEPTH : kind === 'leaves' ? MAX_LEAF : MAX_NEIGHBORS;
		const { values: v } = parseCandidates(
			text,
			kind === 'depths' ? 0 : 1,
			max,
			kind === 'leaves' ? MAX_LEAF_CANDIDATES : undefined
		);
		if (!v) return;
		change(() => {
			if (kind === 'depths') depths = v;
			else if (kind === 'leaves') leaves = v;
			else ks = v;
		});
	}

	function editRecords(value: string) {
		recordsText = value;
		if (hasErrors(parseRecords(value).diagnostics) || value === validRecords) return;
		change(() => (validRecords = value));
	}

	function setMatrixMode(mode: MatrixMode) {
		if (mode === matrixMode) return;
		if (mode === 'counts') counts = tally.matrix.map((r) => [...r]);
		matrixMode = mode;
		matrixStepper.last();
	}

	function editCount(a: number, p: number, v: number) {
		counts = counts.map((row, i) => (i === a ? row.map((c, j) => (j === p ? v : c)) : [...row]));
	}

	function resizeCounts(size: number) {
		const s = Math.max(2, Math.min(6, Math.round(size)));
		counts = Array.from({ length: s }, (_, i) =>
			Array.from({ length: s }, (_, j) => counts[i]?.[j] ?? 0)
		);
	}

	// ------------------------------------------------------------------
	// Controls
	// ------------------------------------------------------------------

	const dataOptions: { value: DataSource; label: string }[] = [
		{ value: 'wave', label: 'Generated: wavy boundary' },
		{ value: 'circle', label: 'Generated: circular boundary' },
		{ value: 'line', label: 'Generated: straight boundary' },
		{ value: 'seismic', label: 'Seismic data (64 points, slide 6)' }
	];
	const modelOptions: { value: ModelKind; label: string }[] = [
		{ value: 'tree', label: 'Decision tree' },
		{ value: 'knn', label: 'k-NN' }
	];
	const tabs = [
		{ id: 'cycle', label: 'Experimentation cycle' },
		{ id: 'cv', label: 'Cross-validation' },
		{ id: 'grid', label: 'Grid search' },
		{ id: 'matrix', label: 'Error rate and confusion matrix' }
	];
	const cycleActive = $derived.by(() => {
		const m = cycle.candidates.length;
		if (cycleStep === 0) return { train: true, validation: true, test: true };
		if (cycleStep <= m) return { train: true, validation: true, test: false };
		if (cycleStep === m + 1) return { train: false, validation: true, test: false };
		return { train: false, validation: false, test: true };
	});
	const binaryTerms = $derived(shownClasses.length === 2);
	/** The hyperparameter the cycle varies, in the inline markup. */
	const hyper = $derived(hyperMark(hyperName(model)));
	const depthLink = toolLink('overfitting', { preset: 'tree-depth' });
	const mammalLink = toolLink('overfitting', { preset: 'mammals-test' });
</script>

{#snippet dataPanel(showSplit: boolean)}
	<Panel title="Data and model">
		<div class="fields">
			<Select
				label="Examples"
				size="sm"
				options={dataOptions}
				value={data}
				onchange={(v) => change(() => (data = v))}
			/>
			<SegmentedControl
				label="Model"
				showLabel
				size="sm"
				options={modelOptions}
				value={model}
				onchange={(v) => change(() => (model = v))}
			/>
		</div>
		{#if data !== 'seismic'}
			<div class="fields">
				<NumberField
					label="Examples n"
					value={n}
					min={MIN_N}
					max={MAX_N}
					step={10}
					size="sm"
					onchange={(v) => change(() => (n = v))}
				/>
				<NumberField
					label="Label noise"
					value={noise}
					min={0}
					max={MAX_NOISE}
					step={0.05}
					size="sm"
					onchange={(v) => change(() => (noise = v))}
				/>
			</div>
		{/if}
		<div class="fields">
			<NumberField
				label="Seed"
				value={seed}
				min={0}
				max={MAX_SEED}
				size="sm"
				onchange={(v) => change(() => (seed = v))}
			/>
			<Button size="sm" onclick={newSeed}>
				{#snippet icon()}<Icon name="dice" />{/snippet}
				New seed
			</Button>
		</div>
		{#if showSplit}
			<div class="fields">
				<NumberField label="Training %" value={split[0]} min={10} max={100} size="sm" disabled />
				<NumberField
					label="Validation %"
					value={split[1]}
					min={0}
					max={90 - split[2]}
					step={5}
					size="sm"
					onchange={(v) => setSplit(1, v)}
				/>
				<NumberField
					label="Test %"
					value={split[2]}
					min={0}
					max={90 - split[1]}
					step={5}
					size="sm"
					onchange={(v) => setSplit(2, v)}
				/>
			</div>
		{/if}
		<p class="hint">
			{#if data === 'seismic'}
				The 64 earthquakes and nuclear explosions read from the slide 6 figure.
			{:else}
				{n} points in the unit square; the class follows a {data === 'wave'
					? 'wavy'
					: data === 'circle'
						? 'circular'
						: 'straight'} boundary, and each label is flipped with probability {formatNumber(
					noise,
					2
				)}.
			{/if}
			The seed fixes the points and the shuffles.
			{model === 'tree'
				? 'Trees split on x ≤ v with Gini impurity.'
				: 'k-NN uses Euclidean distance; a tied vote goes to the nearest of the tied classes.'}
		</p>
	</Panel>
{/snippet}

{#snippet keys()}
	<p class="keys">
		With focus in this part: <Kbd>←</Kbd>
		<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
		<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
	</p>
{/snippet}

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu
			presets={menuPresets}
			selected={presetId}
			onselect={loadPreset}
			align="end"
		/>
	{/snippet}

	<div class="tool" bind:this={top}>
		<Tabs
			{tabs}
			label="Part of the tool"
			value={tab}
			onchange={(id) => (tab = id as EvaluationTab)}
		>
			{#snippet children(id)}
				{#if preset && preset.value.tab === id}
					<div class="preset-note">
						<p>
							<strong><RichText text={preset.label} />.</strong>
							<RichText text={preset.description ?? ''} />
						</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}

				{#if id === 'cycle'}
					<div class="stack" tabindex="-1" {@attach stepperKeys(cycleStepper)}>
						<div class="step-bar">
							<StepControls stepper={cycleStepper} ariaLabel="Experimentation cycle steps">
								{#snippet label(i)}<RichText text={describeCycleStep(cycle, model, i)} />{/snippet}
							</StepControls>
						</div>
						<div class="views">
							<div class="main">
								<Panel title="Training, validation, and test data">
									<SplitBoxes
										sizes={{
											train: cycle.split.train.length,
											validation: cycle.split.validation.length,
											test: cycle.split.test.length
										}}
										active={cycleActive}
									/>
								</Panel>
								<Panel title="Candidates" subtitle="{hyperName(model)} · accuracy">
									<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
									<div class="scroll" tabindex="0" role="region" aria-label="Candidates">
										<table class="data">
											<thead>
												<tr>
													<th scope="col"><RichText text={hyper} /></th>
													<th scope="col" class="num">Training</th>
													<th scope="col" class="num">Validation</th>
												</tr>
											</thead>
											<tbody>
												{#each cycle.candidates as c, i (i)}
													<tr
														class:pending={cycleStep <= i}
														class:current={cycleStep === i + 1}
														class:best={cycleStep > cycle.candidates.length && i === cycle.best}
													>
														<td>{c.value}</td>
														<td class="num">{cycleStep > i ? acc(c.trainAccuracy) : '…'}</td>
														<td class="num">
															{cycleStep > i
																? `${acc(c.validation.accuracy)} (${c.validation.correct}/${c.validation.total})`
																: '…'}
														</td>
													</tr>
												{/each}
											</tbody>
										</table>
									</div>
									{#if cycleStep >= cycle.candidates.length + 2 && cycle.candidates.length && !cycle.test.total}
										<p class="hint">
											The test set is empty (a test share of 0%): give it a share to evaluate the
											chosen <RichText text={hyper} /> once.
										</p>
									{:else if cycleStep >= cycle.candidates.length + 2 && cycle.candidates.length}
										<p class="result">
											Test accuracy of <RichText text={hyper} /> = {cycle.candidates[cycle.best]
												.value}:
											<strong>{acc(cycle.test.accuracy)}</strong>
											({cycle.test.correct} of {cycle.test.total}); error rate {acc(
												(cycle.test.total - cycle.test.correct) / cycle.test.total
											)}.
										</p>
									{:else}
										<p class="hint">
											The test accuracy is shown at the last step: the test set is used once.
										</p>
									{/if}
									{#if split[1] === 0}
										<Callout tone="warn">
											With no validation data every candidate scores 0: give the validation set a
											share.
										</Callout>
									{/if}
								</Panel>
							</div>
							<div class="side">
								{@render dataPanel(true)}
								<Panel title="Candidate values">
									{#if model === 'tree'}
										<TextField
											label="max_depth values"
											value={depthsText}
											size="sm"
											mono
											error={depthsParsed.error ?? undefined}
											oninput={(e) => editCandidates('depths', e.currentTarget.value)}
										/>
									{:else}
										<TextField
											label="k values"
											value={ksText}
											size="sm"
											mono
											error={ksParsed.error ?? undefined}
											oninput={(e) => editCandidates('ks', e.currentTarget.value)}
										/>
									{/if}
									<p class="hint">Whole numbers separated by commas, at most 8.</p>
								</Panel>
							</div>
						</div>
						{@render keys()}
						<Panel title="The validation score depends on the split" subtitle="five split seeds">
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<div class="scroll" tabindex="0" role="region" aria-label="Holdout by split seed">
								<table class="data">
									<thead>
										<tr>
											<th scope="col">Split seed</th>
											<th scope="col">Chosen <RichText text={hyper} /></th>
											<th scope="col" class="num">Its validation accuracy</th>
										</tr>
									</thead>
									<tbody>
										{#each holdout as h (h.seed)}
											<tr class:current={h.seed === seed}>
												<td>{h.seed}</td>
												<td>{h.value}</td>
												<td class="num">{acc(h.accuracy)}</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
							<p class="hint">
								The same examples, held out differently: a single validation set can choose a
								different hyperparameter and report a different score. <CitationTag
									cite={{ deck: 'decision-trees', slide: 90 }}
								/>
							</p>
						</Panel>
						<Panel title="Training set vs. test set">
							<Slide61 />
							<p class="cite-line">
								<CitationTag cite={{ deck: 'decision-trees', slide: 61 }} />
							</p>
						</Panel>
					</div>
				{:else if id === 'cv'}
					<div class="stack" tabindex="-1" {@attach stepperKeys(cvStepper)}>
						<div class="step-bar">
							<StepControls stepper={cvStepper} ariaLabel="Cross-validation steps">
								{#snippet label(i)}{describeCvStep(cv, i, shuffle)}{/snippet}
							</StepControls>
						</div>
						<div class="views">
							<div class="main">
								<Panel
									title="{cv.folds.k}-fold cross-validation"
									subtitle="{sets.train.points.length} training examples"
								>
									<FoldGrid {cv} step={cvStep} />
									{#if cvStep > cv.rounds.length}
										<p class="result">
											Average of the {cv.folds.k} scores: <strong>{acc(cv.meanAccuracy)}</strong>
											(error rate
											{acc(cv.meanError)}). {cv.folds.k} models trained, each on {cv.folds.k - 1} folds.
										</p>
									{/if}
								</Panel>
							</div>
							<div class="side">
								<Panel title="Folds and hyperparameters">
									<div class="fields">
										<NumberField
											label="Folds k"
											value={folds}
											min={MIN_FOLDS}
											max={FOLD_LIMIT}
											size="sm"
											onchange={(v) => change(() => (folds = v))}
										/>
										{#if model === 'tree'}
											<NumberField
												label="max_depth"
												value={depth}
												min={0}
												max={MAX_DEPTH}
												size="sm"
												onchange={(v) => change(() => (depth = v))}
											/>
											<NumberField
												label="min_samples_leaf"
												value={leaf}
												min={1}
												max={MAX_LEAF}
												size="sm"
												onchange={(v) => change(() => (leaf = v))}
											/>
										{:else}
											<NumberField
												label="k (neighbors)"
												value={neighbors}
												min={1}
												max={MAX_NEIGHBORS}
												size="sm"
												onchange={(v) => change(() => (neighbors = v))}
											/>
										{/if}
									</div>
									<Toggle
										label="Shuffle before splitting"
										description="Off: the folds are consecutive in the order the examples are listed."
										checked={shuffle}
										onchange={(v) => change(() => (shuffle = v))}
									/>
								</Panel>
								{@render dataPanel(true)}
							</div>
						</div>
						<p class="hint">
							The training set here is the training and validation shares together ({split[0] +
								split[1]}%); the test share ({split[2]}%) is left out of cross-validation.
						</p>
						{@render keys()}
						{#if depthLink}
							<p class="links">
								<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
								<a href={depthLink}
									><Icon name="arrow-right" size={14} /> Training and validation error at every
									<code>max_depth</code>
									(Overfitting and underfitting)</a
								>
							</p>
						{/if}
					</div>
				{:else if id === 'grid'}
					<div class="stack" tabindex="-1" {@attach stepperKeys(gridStepper)}>
						<div class="step-bar">
							<StepControls stepper={gridStepper} ariaLabel="Grid search steps">
								{#snippet label(i)}<RichText
										text={describeGridStep(grid, i, gridSource === 'slide' ? 5 : folds)}
									/>{/snippet}
							</StepControls>
						</div>
						<div class="views">
							<div class="main">
								<Panel title="Grid search" subtitle="{grid.cells.length} combinations">
									<div class="fields">
										<SegmentedControl
											label="Scores"
											showLabel
											size="sm"
											options={[
												{ value: 'computed', label: 'Computed' },
												{ value: 'slide', label: 'Slide 92 example numbers' }
											]}
											value={gridSource}
											onchange={(v) => change(() => (gridSource = v as GridSource))}
										/>
									</div>
									<GridHeatmap
										run={grid}
										step={gridStep}
										digits={gridSource === 'slide' ? 2 : 3}
										caption={gridSource === 'slide'
											? '5-fold CV accuracy (example numbers)'
											: `${folds}-fold CV accuracy`}
									/>
									{#if gridStep >= grid.cells.length && grid.cells.length}
										<p class="result">
											Best: <RichText text={comboText(grid, grid.cells[grid.best].values)} />
											({formatNumber(grid.cells[grid.best].score, grid.test ? 3 : 2)}).
											{#if grid.test && !grid.test.total}
												The test set is empty (a test share of 0%): nothing to score once.
											{:else if grid.test}
												Test accuracy, looked at once: <strong>{acc(grid.test.accuracy)}</strong>
												({grid.test.correct} of {grid.test.total}).
											{/if}
										</p>
									{/if}
									{#if gridSource === 'computed'}
										<p class="hint">
											{grid.cells.length} combinations × {folds} folds = {grid.cells.length * folds} models
											trained.
										</p>
									{/if}
								</Panel>
							</div>
							<div class="side">
								{#if gridSource === 'computed'}
									<Panel title="Candidate values">
										{#if model === 'tree'}
											<div class="fields stacked">
												<TextField
													label="max_depth values"
													value={depthsText}
													size="sm"
													mono
													error={depthsParsed.error ?? undefined}
													oninput={(e) => editCandidates('depths', e.currentTarget.value)}
												/>
												<TextField
													label="min_samples_leaf values"
													value={leavesText}
													size="sm"
													mono
													error={leavesParsed.error ?? undefined}
													oninput={(e) => editCandidates('leaves', e.currentTarget.value)}
												/>
											</div>
										{:else}
											<TextField
												label="k values"
												value={ksText}
												size="sm"
												mono
												error={ksParsed.error ?? undefined}
												oninput={(e) => editCandidates('ks', e.currentTarget.value)}
											/>
										{/if}
										<div class="fields">
											<NumberField
												label="Folds k"
												value={folds}
												min={MIN_FOLDS}
												max={FOLD_LIMIT}
												size="sm"
												onchange={(v) => change(() => (folds = v))}
											/>
										</div>
										<p class="hint">
											Whole numbers separated by commas: at most 8 <code>max_depth</code> values and
											4
											<code>min_samples_leaf</code> values.
										</p>
									</Panel>
									{@render dataPanel(true)}
								{:else}
									<Panel title="The slide’s grid">
										<p class="hint">
											Rows <code>max_depth</code> 2, 4, 8; columns <code>min_samples_leaf</code> 1, 5,
											10; 5-fold CV accuracy. The slide marks these as example numbers.
										</p>
									</Panel>
								{/if}
							</div>
						</div>
						{@render keys()}
					</div>
				{:else}
					<div class="stack" tabindex="-1" {@attach stepperKeys(matrixStepper)}>
						<div class="fields">
							<SegmentedControl
								label="Matrix from"
								showLabel
								size="sm"
								options={[
									{ value: 'records', label: 'Test records' },
									{ value: 'counts', label: 'Typed counts' }
								]}
								value={matrixMode}
								onchange={(v) => setMatrixMode(v as MatrixMode)}
							/>
						</div>
						{#if matrixMode === 'records'}
							<div class="step-bar">
								<StepControls stepper={matrixStepper} ariaLabel="Tally steps">
									{#snippet label(i)}{describeTallyStep(records, i)}{/snippet}
								</StepControls>
							</div>
							{#if recordsHaveErrors}
								<Callout tone="warn">
									The records have errors (listed under the editor). The matrix shows the last
									records without errors.
								</Callout>
							{/if}
						{/if}
						<div class="views">
							<div class="main">
								<Panel title="Confusion matrix" subtitle="{summary.total} predictions">
									<ConfusionMatrix
										classes={shownClasses}
										matrix={shownMatrix}
										changed={changedCell}
										editable={matrixMode === 'counts'}
										onedit={editCount}
									/>
									{#if matrixMode === 'counts'}
										<div class="fields">
											<NumberField
												label="Classes"
												value={counts.length}
												min={2}
												max={6}
												size="sm"
												onchange={resizeCounts}
											/>
										</div>
									{/if}
									<div class="formulas" aria-live="polite">
										{#if binaryTerms}
											{@const m = shownMatrix}
											<p>
												Accuracy = (f11 + f00) / (f11 + f10 + f01 + f00) = ({m[0][0]} + {m[1][1]}) /
												({m[0][0]}
												+ {m[0][1]} + {m[1][0]} + {m[1][1]}) =
												<strong>{summary.total ? acc(summary.accuracy) : '—'}</strong>
											</p>
											<p>
												Error rate = (f10 + f01) / (f11 + f10 + f01 + f00) = ({m[0][1]} + {m[1][0]})
												/ {summary.total}
												= <strong>{summary.total ? acc(summary.errorRate) : '—'}</strong>
											</p>
										{:else}
											<p>
												Accuracy = correct predictions (the diagonal) / total = {summary.correct} / {summary.total}
												= <strong>{summary.total ? acc(summary.accuracy) : '—'}</strong>
											</p>
											<p>
												Error rate = wrong predictions (off the diagonal) / total = {summary.wrong} /
												{summary.total}
												= <strong>{summary.total ? acc(summary.errorRate) : '—'}</strong>
											</p>
										{/if}
									</div>
									<p class="cite-line">
										<CitationTag cite={{ deck: 'decision-trees', slide: [63, 64] }} />
									</p>
								</Panel>
							</div>
							<div class="side">
								{#if matrixMode === 'records'}
									<Panel title="Test records" subtitle="{records.records.length} records">
										<RecordsTable data={records} step={matrixStep} />
										<p class="formula-line">
											Error rate = (1/n) Σ I(y<sub>i</sub> ≠ ŷ<sub>i</sub>) = (1/{records.records
												.length}) · {tally.summary.wrong} =
											<strong>{acc(tally.summary.errorRate)}</strong>
										</p>
										<p class="cite-line">
											<CitationTag cite={{ deck: 'decision-trees', slide: 62 }} />
										</p>
									</Panel>
								{/if}
							</div>
						</div>
						{#if matrixMode === 'records'}
							{@render keys()}
							{#if mammalLink}
								<p class="links">
									<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
									<a href={mammalLink}
										><Icon name="arrow-right" size={14} /> The trees M1 and M2 on the mammal records (Overfitting
										and underfitting)</a
									>
								</p>
							{/if}
							<Panel title="Records" subtitle="actual class, then predicted class">
								<Disclosure summary="Edit records" openSummary="Hide records" variant="boxed">
									<RecordsEditor
										text={recordsText}
										diagnostics={parsedRecords.diagnostics}
										oninput={editRecords}
									/>
								</Disclosure>
							</Panel>
						{/if}
					</div>
				{/if}

				<Panel title="From the slides">
					<div class="notes">
						{#each NOTES[id as EvaluationTab] as note (note.id)}
							<section class="note" aria-labelledby="note-{note.id}">
								<h3 id="note-{note.id}">{note.title}</h3>
								<CitationTag cite={note.cite} />
								<ul>
									{#each note.points as point, i (i)}<li><RichText text={point} /></li>{/each}
								</ul>
								{#if note.preset}
									{@const p = note.preset}
									<Button size="sm" variant="ghost" onclick={() => openPreset(p.id)}>
										{#snippet icon()}<Icon name="play" />{/snippet}
										Load “<RichText text={p.label} />”
									</Button>
								{/if}
							</section>
						{/each}
					</div>
				</Panel>
			{/snippet}
		</Tabs>

		<Panel title="Questions">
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
									Load “<RichText text={p.label} />”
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
		font-variant-ligatures: no-contextual;
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
		margin-bottom: var(--space-4);
	}
	.stack:focus {
		outline: none;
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
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 1100px) {
		.views {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		}
	}
	.main,
	.side {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
		margin-bottom: var(--space-3);
	}
	.fields.stacked {
		flex-direction: column;
		align-items: stretch;
	}
	.hint {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.scroll {
		overflow-x: auto;
	}
	table.data {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-sm);
	}
	table.data th {
		text-align: left;
		font-weight: 600;
		color: var(--text-2);
		border-bottom: 1px solid var(--border-strong);
		padding: var(--space-1) var(--space-2);
	}
	table.data td {
		padding: var(--space-1) var(--space-2);
		border-bottom: 1px solid var(--border);
	}
	table.data .num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	table.data tr.pending td {
		color: var(--text-3);
	}
	table.data tr.current td {
		background: var(--active-soft);
	}
	table.data tr.best td {
		background: var(--accept-soft);
		font-weight: 600;
	}
	.result {
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
		font-size: var(--text-sm);
	}
	.formulas {
		margin-top: var(--space-3);
		font-size: var(--text-sm);
		line-height: 1.6;
	}
	.formulas p,
	.formula-line {
		margin: 0 0 var(--space-1);
		font-variant-numeric: tabular-nums;
	}
	.formula-line {
		margin-top: var(--space-3);
		font-size: var(--text-sm);
	}
	.cite-line {
		margin: var(--space-3) 0 0;
		color: var(--text-3);
		font-size: var(--text-xs);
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
	/* Long “Load …” labels wrap on narrow screens. */
	.note :global(.btn),
	.question :global(.btn) {
		max-width: 100%;
		height: auto;
		min-height: 32px;
		white-space: normal;
		text-align: left;
		line-height: 1.3;
	}
	.note :global(.btn .label),
	.question :global(.btn .label) {
		white-space: normal;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		margin: 0;
		font-size: var(--text-sm);
	}
	.links a {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
</style>
