<script lang="ts">
	import { untrack } from 'svelte';
	import {
		Button,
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
		Toggle,
		ToolPage,
		plainText,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import {
		M1,
		M2,
		MAMMAL_TEST,
		MAMMAL_TRAINING,
		classifyMammal,
		evaluateMammals,
		formatNumber,
		formatPercent,
		regionGrid,
		type BoundaryShape,
		type ModelFamily
	} from '$lib/theory/learning';
	import { tool } from '$lib/tools/catalog/overfitting';
	import CurvePlot from '$lib/tools/overfitting/CurvePlot.svelte';
	import ErrorChart from '$lib/tools/overfitting/ErrorChart.svelte';
	import MammalTable from '$lib/tools/overfitting/MammalTable.svelte';
	import MammalTree from '$lib/tools/overfitting/MammalTree.svelte';
	import RegionPlot from '$lib/tools/overfitting/RegionPlot.svelte';
	import { NOTES, QUESTIONS } from '$lib/tools/overfitting/content';
	import {
		BV_STEPS,
		describeBiasVariance,
		describeLevel,
		describeMammal,
		sizeText
	} from '$lib/tools/overfitting/describe';
	import {
		classColor,
		classShape,
		markerPath,
		plotFrame,
		regionResolution
	} from '$lib/tools/overfitting/plot';
	import {
		OVERFITTING_PRESETS,
		matchPreset,
		presetById,
		type MammalSet,
		type OverfittingScenario,
		type OverfittingTab
	} from '$lib/tools/overfitting/presets';
	import {
		UNIT,
		changeMask,
		errorName,
		levelMark,
		levelName,
		modelAt,
		runBiasVariance,
		samples,
		sweep as runSweep
	} from '$lib/tools/overfitting/run';
	import {
		MAX_BV_ADDED,
		MAX_BV_N,
		MAX_BV_NOISE,
		MAX_FLIP,
		MAX_HELD,
		MAX_NOISE,
		MAX_SEED,
		MAX_TRAIN,
		MIN_BV_N,
		MIN_HELD,
		MIN_TRAIN,
		completeOverfittingState,
		defaultOverfittingState,
		isSavedOverfittingState,
		type OverfittingState,
		type SavedOverfittingState
	} from '$lib/tools/overfitting/state';
	import { toolLink } from '$lib/tools/links';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultOverfittingState();

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	let tab = $state<OverfittingTab>(initial.tab);
	let family = $state<ModelFamily>(initial.family);
	let shape = $state<BoundaryShape>(initial.shape);
	let nTrain = $state(initial.nTrain);
	let nHeld = $state(initial.nHeld);
	let noise = $state(initial.noise);
	let seed = $state(initial.seed);
	let showTest = $state(initial.showTest);
	let bvShape = $state<BoundaryShape>(initial.bvShape);
	let bvN = $state(initial.bvN);
	let bvAdded = $state(initial.bvAdded);
	let bvNoise = $state(initial.bvNoise);
	let bvSeed = $state(initial.bvSeed);
	let set = $state<MammalSet>(initial.set);

	// ------------------------------------------------------------------
	// Complexity sweep (recomputed when its settings change)
	// ------------------------------------------------------------------

	const settings = $derived({ family, shape, nTrain, nHeld, noise: flipCap(family, noise), seed });
	const data = $derived(samples(settings));
	const sweep = $derived(runSweep(settings, data));
	const levelStepper = new Stepper(() => sweep.levels.length, {
		speed: 1.5,
		index: untrack(() => sweep.best)
	});
	const level = $derived(levelStepper.index);
	const levelValue = $derived(sweep.levels[level]?.value ?? 0);
	const model = $derived(modelAt(family, levelValue, data));

	/** Label flips are capped for classification; regression uses the value as ε's spread. */
	function flipCap(f: ModelFamily, v: number): number {
		return f === 'polynomial' ? v : Math.min(v, MAX_FLIP);
	}

	let plotWidth = $state(560);
	const drawWidth = $derived(Math.max(300, Math.min(620, Math.round(plotWidth || 560))));
	const unitFrame = $derived(plotFrame(UNIT, drawWidth, 0));
	const curveFrame = $derived(plotFrame({ x0: 0, x1: 1, y0: -2, y1: 2 }, drawWidth, 0));
	const modelGrid = $derived.by(() => {
		if (model.kind !== 'classes' || data.kind !== 'classes') return null;
		const { cols, rows } = regionResolution(unitFrame, 6);
		return regionGrid(model.predict, data.train.classes, unitFrame.bounds, cols, rows);
	});

	// ------------------------------------------------------------------
	// Bias and variance
	// ------------------------------------------------------------------

	const bv = $derived(
		runBiasVariance({ shape: bvShape, n: bvN, added: bvAdded, noise: bvNoise, seed: bvSeed })
	);
	const bvStepper = new Stepper(() => BV_STEPS, { speed: 0.7, index: BV_STEPS - 1 });
	const bvStep = $derived(bvStepper.index);
	let bvWidth = $state(420);
	const bvFrame = $derived(
		plotFrame(UNIT, Math.max(300, Math.min(520, Math.round(bvWidth || 420))), 0)
	);

	// ------------------------------------------------------------------
	// Mammals
	// ------------------------------------------------------------------

	const records = $derived(set === 'training' ? MAMMAL_TRAINING : MAMMAL_TEST);
	const mStepper = new Stepper(() => records.length, { speed: 1, index: 0 });
	const mStep = $derived(mStepper.index);
	const record = $derived(records[mStep] ?? null);
	const rates = {
		m1: {
			training: evaluateMammals(M1, MAMMAL_TRAINING).errorRate,
			test: evaluateMammals(M1, MAMMAL_TEST).errorRate
		},
		m2: {
			training: evaluateMammals(M2, MAMMAL_TRAINING).errorRate,
			test: evaluateMammals(M2, MAMMAL_TEST).errorRate
		}
	};

	// ------------------------------------------------------------------
	// URL state
	// ------------------------------------------------------------------

	const scenario = $derived<OverfittingScenario>({
		tab,
		family,
		shape,
		nTrain,
		nHeld,
		noise,
		seed,
		showTest,
		bvShape,
		bvN,
		bvAdded,
		bvNoise,
		bvSeed,
		set
	});

	syncToHash<SavedOverfittingState>(
		() => ({
			...scenario,
			level: level === sweep.best ? -1 : level,
			bvStep: bvStepper.atEnd ? -1 : bvStep,
			mStep
		}),
		{
			validate: isSavedOverfittingState,
			onLoad(saved) {
				load(completeOverfittingState(saved));
			}
		}
	);

	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(presetId ? presetById(presetId) : null);
	// The menu lists plain text: its labels and descriptions hold no markup.
	const menuPresets = OVERFITTING_PRESETS.map((p) => ({
		...p,
		label: plainText(p.label),
		description: p.description && plainText(p.description)
	}));

	function load(s: OverfittingState) {
		for (const st of [levelStepper, bvStepper, mStepper]) st.pause();
		tab = s.tab;
		family = s.family;
		shape = s.shape;
		nTrain = s.nTrain;
		nHeld = s.nHeld;
		noise = s.noise;
		seed = s.seed;
		showTest = s.showTest;
		bvShape = s.bvShape;
		bvN = s.bvN;
		bvAdded = s.bvAdded;
		bvNoise = s.bvNoise;
		bvSeed = s.bvSeed;
		set = s.set;
		levelStepper.set(s.level < 0 ? sweep.best : s.level);
		if (s.bvStep < 0) bvStepper.last();
		else bvStepper.set(s.bvStep);
		if (s.mStep < 0) mStepper.last();
		else mStepper.set(s.mStep);
	}

	function loadPreset(p: Preset<OverfittingScenario>) {
		load({ ...p.value, level: -1, bvStep: -1, mStep: 0 });
	}

	let top = $state<HTMLElement>();
	function openPreset(id: string) {
		const p = presetById(id);
		if (p) loadPreset(p);
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		top?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	/** Applies a sweep setting and shows the level validation picks. */
	function changeSweep(apply: () => void) {
		levelStepper.pause();
		apply();
		levelStepper.set(sweep.best);
	}

	function newSeed(current: number, apply: (s: number) => void) {
		let next = current;
		while (next === current) next = 1 + Math.floor(Math.random() * MAX_SEED);
		apply(next);
	}

	function setFamily(f: ModelFamily) {
		changeSweep(() => {
			if (f === 'polynomial' && family !== 'polynomial') {
				nTrain = Math.min(nTrain, 30);
				noise = 0.3;
			} else if (f !== 'polynomial' && family === 'polynomial') {
				nTrain = 200;
				noise = 0.1;
			}
			family = f;
		});
	}

	const familyOptions: { value: ModelFamily; label: string }[] = [
		{ value: 'tree', label: 'Decision tree' },
		{ value: 'knn', label: 'k-NN' },
		{ value: 'polynomial', label: 'Polynomial' }
	];
	const shapeOptions: { value: BoundaryShape; label: string }[] = [
		{ value: 'circle', label: 'Circular boundary' },
		{ value: 'wave', label: 'Wavy boundary' },
		{ value: 'line', label: 'Straight boundary' }
	];
	const tabs = [
		{ id: 'complexity', label: 'Model complexity' },
		{ id: 'bias-variance', label: 'Bias and variance' },
		{ id: 'mammals', label: 'M1 and M2' }
	];
	const xLabel = $derived(
		family === 'tree'
			? 'max_depth (deeper: more nodes)'
			: family === 'knn'
				? 'k (fewer neighbors: more complex)'
				: 'polynomial degree'
	);
	const err = $derived(errorName(family));
	const fmt = (v: number) => formatNumber(v, 3);
	const bestLevel = $derived(sweep.levels[sweep.best]);
	const gridLink = toolLink('evaluation', { preset: 'grid-tree' });
	const regionsLink = toolLink('classifiers', { preset: 'knn5-regions' });
	const matrixLink = toolLink('evaluation', { preset: 'm1-test' });
</script>

{#snippet keys()}
	<p class="keys">
		With focus in this part: <Kbd>←</Kbd>
		<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
		<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
	</p>
{/snippet}

{#snippet classLegend(classes: readonly string[])}
	<ul class="legend" aria-label="Legend">
		{#each classes as c, i (c)}
			<li>
				<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
					<path d={markerPath(classShape(i), 8, 8, 11)} fill={classColor(c, i)} />
				</svg>
				{c}
			</li>
		{/each}
	</ul>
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
			onchange={(id) => (tab = id as OverfittingTab)}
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

				{#if id === 'complexity'}
					<div class="stack" tabindex="-1" {@attach stepperKeys(levelStepper)}>
						<div class="step-bar">
							<StepControls stepper={levelStepper} ariaLabel="Complexity levels" noun="Level">
								{#snippet label(i)}<RichText text={describeLevel(sweep, i)} />{/snippet}
							</StepControls>
						</div>
						<div class="views">
							<div class="main">
								<Panel title="Error and model complexity" subtitle="{sweep.levels.length} levels">
									<ErrorChart
										{sweep}
										current={level}
										{showTest}
										{xLabel}
										yLabel={family === 'polynomial' ? 'Mean squared error' : 'Error rate'}
										onpick={(i) => levelStepper.set(i)}
									/>
									<p class="result">
										Validation picks <RichText text={levelMark(family)} /> = {bestLevel?.value}:
										validation {err}
										{fmt(bestLevel?.validationError ?? 0)}, test {err}
										<strong>{fmt(bestLevel?.testError ?? 0)}</strong>
										(the test set is used once, for the level picked).
									</p>
									<Disclosure summary="Errors as a table" openSummary="Hide the table">
										<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
										<div class="scroll" tabindex="0" role="region" aria-label="Errors by level">
											<table class="data">
												<thead>
													<tr>
														<th scope="col"><RichText text={levelMark(family)} /></th>
														<th scope="col" class="num">Size</th>
														<th scope="col" class="num">Training</th>
														<th scope="col" class="num">Validation</th>
														<th scope="col" class="num">Test</th>
													</tr>
												</thead>
												<tbody>
													{#each sweep.levels as l, i (i)}
														<tr class:best={i === sweep.best} class:current={i === level}>
															<td>{l.value}</td>
															<td class="num">{sizeText(family, l.size)}</td>
															<td class="num">{fmt(l.trainError)}</td>
															<td class="num">{fmt(l.validationError)}</td>
															<td class="num">{fmt(l.testError)}</td>
														</tr>
													{/each}
												</tbody>
											</table>
										</div>
									</Disclosure>
								</Panel>
							</div>
							<div class="side">
								<Panel
									title="The model at {levelName(family)} = {levelValue}"
									subtitle="trained on {nTrain} points"
								>
									<div class="plot-box" bind:clientWidth={plotWidth}>
										{#if model.kind === 'curve' && data.kind === 'curve'}
											<CurvePlot
												data={data.train}
												fit={model.fit}
												frame={curveFrame}
												ariaLabel="The {nTrain} training points with the polynomial of degree {model
													.fit.degree} and the true curve"
											/>
										{:else if data.kind === 'classes'}
											<RegionPlot
												set={data.train}
												frame={unitFrame}
												regions={modelGrid}
												ariaLabel="The {nTrain} training points over the decision regions of the model at {levelName(
													family
												)} = {levelValue}"
											/>
											{@render classLegend(data.train.classes)}
										{/if}
									</div>
									<p class="hint">
										{#if family === 'tree'}
											Shaded: the class the model predicts there. Trees split on x ≤ v with Gini
											impurity; <code>min_samples_leaf</code> 1.
										{:else}
											{family === 'knn'
												? 'Shaded: the class the model predicts there. Each training point is its own nearest neighbor, so 1-NN fits every training point.'
												: 'Least-squares fit; the data follow y = sin(2πx) + ε.'}
										{/if}
									</p>
								</Panel>
								<Panel title="Data">
									<div class="fields">
										<SegmentedControl
											label="Model"
											showLabel
											size="sm"
											options={familyOptions}
											value={family}
											onchange={(v) => setFamily(v)}
										/>
									</div>
									<div class="fields">
										{#if family !== 'polynomial'}
											<Select
												label="True boundary"
												size="sm"
												options={shapeOptions}
												value={shape}
												onchange={(v) => changeSweep(() => (shape = v))}
											/>
										{/if}
										<NumberField
											label="Training points"
											value={nTrain}
											min={MIN_TRAIN}
											max={MAX_TRAIN}
											step={10}
											size="sm"
											onchange={(v) => changeSweep(() => (nTrain = v))}
										/>
										<NumberField
											label="Validation and test points"
											value={nHeld}
											min={MIN_HELD}
											max={MAX_HELD}
											step={50}
											size="sm"
											onchange={(v) => changeSweep(() => (nHeld = v))}
										/>
									</div>
									<div class="fields">
										<NumberField
											label={family === 'polynomial' ? 'Noise ε (spread)' : 'Label noise'}
											value={flipCap(family, noise)}
											min={0}
											max={family === 'polynomial' ? MAX_NOISE : MAX_FLIP}
											step={0.05}
											size="sm"
											onchange={(v) => changeSweep(() => (noise = v))}
										/>
										<NumberField
											label="Seed"
											value={seed}
											min={0}
											max={MAX_SEED}
											size="sm"
											onchange={(v) => changeSweep(() => (seed = v))}
										/>
										<Button
											size="sm"
											onclick={() => newSeed(seed, (s) => changeSweep(() => (seed = s)))}
										>
											{#snippet icon()}<Icon name="dice" />{/snippet}
											New seed
										</Button>
									</div>
									<Toggle
										label="Show the test error too"
										description="Slide 73 plots training and test error against the number of nodes."
										checked={showTest}
										onchange={(v) => (showTest = v)}
									/>
									<p class="hint">
										{#if family === 'polynomial'}
											Training, validation and test points: x uniform in [0, 1], y = sin(2πx) plus
											Gaussian noise with this spread; same distribution, different points.
										{:else}
											Points uniform in the unit square, classed by the true boundary; each label is
											flipped with probability {formatNumber(flipCap(family, noise), 2)} (mislabeled records).
											Training, validation and test sets come from the same distribution.
										{/if}
									</p>
								</Panel>
							</div>
						</div>
						{@render keys()}
						{#if gridLink}
							<p class="links">
								<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
								<a href={gridLink}
									><Icon name="arrow-right" size={14} />
									<code>max_depth</code> and <code>min_samples_leaf</code> chosen by grid search with cross-validation
									(Evaluating classifiers)</a
								>
							</p>
						{/if}
					</div>
				{:else if id === 'bias-variance'}
					<div class="stack" tabindex="-1" {@attach stepperKeys(bvStepper)}>
						<div class="step-bar">
							<StepControls stepper={bvStepper} ariaLabel="Bias and variance steps">
								{#snippet label(i)}{describeBiasVariance(bv, i)}{/snippet}
							</StepControls>
						</div>
						<div class="pair" bind:clientWidth={bvWidth}>
							<Panel title="Simple model: a straight line" subtitle="least squares">
								<RegionPlot
									set={bvStep >= 2 ? bv.after : bv.before}
									frame={bvFrame}
									regions={bvStep >= 2 ? bv.second.lineGrid : bv.first.lineGrid}
									line={bvStep >= 2 ? bv.second.line : bv.first.line}
									ghostLine={bvStep >= 2 ? bv.first.line : null}
									hollowFrom={bv.before.points.length}
									ariaLabel="A straight line through the points"
								/>
								<p class="stat">
									{#if bvStep >= 2}
										Misclassifies {bv.second.lineErrors} of {bv.after.points.length}. Retrained:
										changed
										<strong>{formatPercent(bv.lineChange)}</strong> of the plot (earlier line dashed).
									{:else}
										Misclassifies {bv.first.lineErrors} of {bv.before.points.length}{bv.first
											.lineErrors > 0 && bv.shape !== 'line'
											? ': some classification error, bias present, low variance.'
											: '.'}
									{/if}
								</p>
							</Panel>
							<Panel title="Complex model: a curvy boundary" subtitle="1-NN">
								{#if bvStep >= 1}
									<RegionPlot
										set={bvStep >= 2 ? bv.after : bv.before}
										frame={bvFrame}
										regions={bvStep >= 2 ? bv.second.nnGrid : bv.first.nnGrid}
										mask={bvStep >= 2 ? changeMask(bv.first.nnGrid, bv.second.nnGrid) : null}
										hollowFrom={bv.before.points.length}
										ariaLabel="The 1-NN decision regions of the points"
									/>
									<p class="stat">
										{#if bvStep >= 2}
											Misclassifies {bv.second.nnErrors} of {bv.after.points.length}. Retrained:
											changed
											<strong>{formatPercent(bv.nnChange)}</strong> of the plot (hatched).
										{:else}
											Misclassifies {bv.first.nnErrors} of {bv.before.points.length}{bv.first
												.nnErrors === 0
												? ': zero classification error for these points, no linear model bias, higher variance?'
												: '.'}
										{/if}
									</p>
								{:else}
									<p class="hint">Shown at the next step.</p>
								{/if}
							</Panel>
						</div>
						{@render classLegend(bv.before.classes)}
						<p class="hint">
							Hollow markers: the points added at the last step. Both models are fitted to all the
							points they see; the slides do not say how the line is trained, so it is the
							least-squares line for targets +1 and −1.
						</p>
						<Panel title="Data">
							<div class="fields">
								<Select
									label="True boundary"
									size="sm"
									options={shapeOptions}
									value={bvShape}
									onchange={(v) => (bvShape = v)}
								/>
								<NumberField
									label="First points"
									value={bvN}
									min={MIN_BV_N}
									max={MAX_BV_N}
									size="sm"
									onchange={(v) => (bvN = v)}
								/>
								<NumberField
									label="Points added"
									value={bvAdded}
									min={1}
									max={MAX_BV_ADDED}
									size="sm"
									onchange={(v) => (bvAdded = v)}
								/>
							</div>
							<div class="fields">
								<NumberField
									label="Label noise"
									value={bvNoise}
									min={0}
									max={MAX_BV_NOISE}
									step={0.05}
									size="sm"
									onchange={(v) => (bvNoise = v)}
								/>
								<NumberField
									label="Seed"
									value={bvSeed}
									min={0}
									max={MAX_SEED}
									size="sm"
									onchange={(v) => (bvSeed = v)}
								/>
								<Button size="sm" onclick={() => newSeed(bvSeed, (s) => (bvSeed = s))}>
									{#snippet icon()}<Icon name="dice" />{/snippet}
									New seed
								</Button>
							</div>
						</Panel>
						{@render keys()}
						{#if regionsLink}
							<p class="links">
								<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
								<a href={regionsLink}
									><Icon name="arrow-right" size={14} /> 1-NN and 5-NN decision regions (Nearest neighbors
									and linear classifiers)</a
								>
							</p>
						{/if}
					</div>
				{:else}
					<div class="stack" tabindex="-1" {@attach stepperKeys(mStepper)}>
						<div class="fields">
							<SegmentedControl
								label="Records"
								showLabel
								size="sm"
								options={[
									{ value: 'test', label: 'Test set (slide 76)' },
									{ value: 'training', label: 'Training set (slide 75)' }
								]}
								value={set}
								onchange={(v) => {
									set = v as MammalSet;
									mStepper.set(0);
								}}
							/>
						</div>
						<div class="step-bar">
							<StepControls stepper={mStepper} ariaLabel="Mammal records" noun="Record">
								{#snippet label(i)}{describeMammal(records, i, M1, M2)}{/snippet}
							</StepControls>
						</div>
						<div class="trees">
							{#each [{ tree: M1, name: 'M1' }, { tree: M2, name: 'M2' }] as m (m.name)}
								<Panel title="Model {m.name}">
									<MammalTree
										tree={m.tree}
										name={m.name}
										{record}
										correct={record ? classifyMammal(m.tree, record).correct : null}
									/>
								</Panel>
							{/each}
						</div>
						<Panel
							title={set === 'test' ? 'Test set' : 'Training set'}
							subtitle="{records.length} records"
						>
							<MammalTable
								{records}
								current={mStep}
								caption={set === 'test' ? 'Mammal test set' : 'Mammal training set'}
							/>
						</Panel>
						<Panel title="Error rates" subtitle="slide 78">
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<div class="scroll" tabindex="0" role="region" aria-label="Error rates">
								<table class="data rates">
									<thead>
										<tr>
											<th scope="col">Model</th>
											<th scope="col" class="num">Training error rate</th>
											<th scope="col" class="num">Test error rate</th>
										</tr>
									</thead>
									<tbody>
										<tr>
											<th scope="row">M1 (deeper)</th>
											<td class="num">{formatPercent(rates.m1.training)}</td>
											<td class="num">{formatPercent(rates.m1.test)}</td>
										</tr>
										<tr>
											<th scope="row">M2</th>
											<td class="num">{formatPercent(rates.m2.training)}</td>
											<td class="num">{formatPercent(rates.m2.test)}</td>
										</tr>
									</tbody>
								</table>
							</div>
							<p class="hint">
								M1 overfits: it fits the mislabeled Bat and Whale by testing Four-legged, and then
								calls Human and Dolphin non-mammals. Spiny Anteater (warm-blooded, does not give
								birth) is an exceptional case both trees miss.
							</p>
						</Panel>
						{@render keys()}
						{#if matrixLink}
							<p class="links">
								<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
								<a href={matrixLink}
									><Icon name="arrow-right" size={14} /> The confusion matrix of M1 on the test set (Evaluating
									classifiers)</a
								>
							</p>
						{/if}
					</div>
				{/if}

				<Panel title="From the slides">
					<div class="notes">
						{#each NOTES[id as OverfittingTab] as note (note.id)}
							<section class="note" aria-labelledby="note-{note.id}">
								<h3 id="note-{note.id}">{note.title}</h3>
								<CitationTag cite={note.cite} />
								<ul>
									{#each note.points as point, i (i)}<li>{point}</li>{/each}
								</ul>
								{#if note.preset}
									{@const p = note.preset}
									<Button size="sm" variant="ghost" onclick={() => openPreset(p.id)}>
										{#snippet icon()}<Icon name="play" />{/snippet}
										Load “{p.label}”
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
						<p class="q">{q.question}</p>
						<CitationTag cite={q.cite} />
						<Disclosure openSummary="Hide answer">
							<p>{q.answer}</p>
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
	.pair,
	.trees {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 860px) {
		.pair,
		.trees {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.plot-box {
		min-width: 0;
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
		margin-bottom: var(--space-3);
	}
	.hint {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.stat {
		margin: var(--space-2) 0 0;
		font-size: var(--text-sm);
	}
	.result {
		margin: var(--space-3) 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
		font-size: var(--text-sm);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		margin: var(--space-2) 0 0;
		padding: 0;
		list-style: none;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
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
	table.data tbody th {
		color: var(--text);
		font-weight: 500;
		border-bottom: 1px solid var(--border);
	}
	table.data td {
		padding: var(--space-1) var(--space-2);
		border-bottom: 1px solid var(--border);
	}
	table.data .num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	table.data tr.current td {
		background: var(--active-soft);
	}
	table.data tr.best td {
		font-weight: 700;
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
