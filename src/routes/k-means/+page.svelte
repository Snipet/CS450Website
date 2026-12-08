<script lang="ts">
	import { tick } from 'svelte';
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
		SegmentedControl,
		Select,
		StepControls,
		Stepper,
		Toggle,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { hasErrors } from '$lib/theory/diagnostics';
	import {
		MAX_K,
		MAX_POINTS,
		MAX_SEED,
		METRIC_NAMES,
		SLIDE_50_SSE,
		chooseK,
		elbowIndex,
		elbowRatios,
		parsePointsText,
		pointName,
		pointTag,
		silhouette,
		type EmptyClusterRule,
		type InitMethod,
		type Metric,
		type Scaling,
		type StopRule
	} from '$lib/theory/clustering';
	import { tool } from '$lib/tools/catalog/k-means';
	import ClusterTypes from '$lib/tools/k-means/ClusterTypes.svelte';
	import LineChart from '$lib/tools/k-means/LineChart.svelte';
	import PointsEditor from '$lib/tools/k-means/PointsEditor.svelte';
	import Pseudocode from '$lib/tools/k-means/Pseudocode.svelte';
	import ScatterPlot from '$lib/tools/k-means/ScatterPlot.svelte';
	import { CONCEPTS, NOTES, QUESTIONS } from '$lib/tools/k-means/content';
	import {
		centroidName,
		clusterName,
		describeResult,
		describeStep
	} from '$lib/tools/k-means/describe';
	import {
		chartDigits,
		coord,
		coordDigits,
		fixed,
		num,
		totalDigits
	} from '$lib/tools/k-means/format';
	import {
		clusterColor,
		clusterShape,
		clusterSoft,
		crossPath,
		dataBounds,
		markerPath,
		type PointStyle
	} from '$lib/tools/k-means/plot';
	import {
		KMEANS_PRESETS,
		matchPreset,
		presetById,
		presetWithText
	} from '$lib/tools/k-means/presets';
	import { kMeansCode } from '$lib/tools/k-means/pseudocode';
	import {
		PARSE_OPTIONS,
		completeKMeansState,
		defaultKMeansState,
		isSavedKMeansState,
		wholeIn,
		type ChartSource,
		type KMeansScenario
	} from '$lib/tools/k-means/state';
	import {
		bestRun,
		centroidDistances,
		clusterRows,
		compareRuns,
		iterationOf,
		runTool,
		setCentroidLines,
		stepOfIteration,
		topWeights,
		viewAt
	} from '$lib/tools/k-means/view';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultKMeansState();

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	/** The points text as typed. */
	let text = $state(initial.points);
	/** The last text without errors: what the views show. */
	let validText = $state(initial.points);
	let k = $state(initial.k);
	let init = $state<InitMethod>(initial.init);
	let seed = $state(initial.seed);
	let metric = $state<Metric>(initial.metric);
	let stop = $state<StopRule>(initial.stop);
	let empty = $state<EmptyClusterRule>(initial.empty);
	let scaling = $state<Scaling>(initial.scaling);
	let point = $state<number | null>(initial.point);
	let chart = $state<ChartSource>(initial.chart);
	let showMedoids = $state(false);

	const parsed = $derived(parsePointsText(text, PARSE_OPTIONS));
	const textHasErrors = $derived(hasErrors(parsed.diagnostics));
	// Depends on the valid text only, so typing errors does not rerun k-means.
	const data = $derived(parsePointsText(validText, PARSE_OPTIONS).data!);
	const n = $derived(data.points.length);

	const scenario = $derived<KMeansScenario>({
		points: validText,
		k,
		init,
		seed,
		metric,
		stop,
		empty,
		scaling,
		point,
		chart
	});

	// ------------------------------------------------------------------
	// The run (recomputed when the data or a setting changes, not per step)
	// ------------------------------------------------------------------

	const run = $derived(runTool(data, scenario));
	const stepper = new Stepper(() => run.result.steps.length, { speed: 1.5 });
	const step = $derived(stepper.index);
	const view = $derived(viewAt(run, step));
	const rows = $derived(clusterRows(run, step));
	const current = $derived(run.result.steps[step]);
	const iteration = $derived(iterationOf(current));
	const atEnd = $derived(stepper.total > 0 && stepper.atEnd);
	const bounds = $derived(
		dataBounds([...data.points, ...(view.centroids ?? []), ...data.centroids])
	);
	const span = $derived(Math.max(bounds.x1 - bounds.x0, bounds.y1 - bounds.y0));
	const digits = $derived(coordDigits(span));
	const equalAxes = $derived(scaling === 'none' && !data.xLabel && !data.yLabel);
	const selected = $derived(point !== null && point < n ? point : null);

	syncToHash(
		() => {
			const preset = presetWithText(validText)?.id;
			return {
				preset,
				points: preset ? undefined : validText,
				k,
				init,
				seed,
				metric,
				stop,
				empty,
				scaling,
				point,
				chart,
				step
			};
		},
		{
			validate: isSavedKMeansState,
			onLoad(saved) {
				const s = completeKMeansState(saved);
				load(s, s.step);
			}
		}
	);

	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(presetId ? presetById(presetId) : undefined);

	function load(s: KMeansScenario, at = 0) {
		stepper.pause();
		text = s.points;
		validText = s.points;
		k = s.k;
		init = s.init;
		seed = s.seed;
		metric = s.metric;
		stop = s.stop;
		empty = s.empty;
		scaling = s.scaling;
		point = s.point;
		chart = s.chart;
		stepper.set(at);
	}

	function loadPreset(p: Preset<KMeansScenario>) {
		load(p.value, 0);
	}

	async function openPreset(id: string) {
		const p = presetById(id);
		if (!p) return;
		loadPreset(p);
		await tick();
		revealSteps();
	}

	/** Applies a change; a run shown at its last step stays at its last step. */
	function change(apply: () => void) {
		const end = stepper.total > 1 && stepper.atEnd;
		apply();
		if (end) stepper.last();
	}

	function editText(value: string) {
		text = value;
		if (hasErrors(parsePointsText(value, PARSE_OPTIONS).diagnostics) || value === validText) return;
		change(() => {
			validText = value;
			if (
				point !== null &&
				point >= (parsePointsText(value, PARSE_OPTIONS).data?.points.length ?? 0)
			)
				point = null;
		});
	}

	function newSeed() {
		let next = seed;
		while (next === seed) next = 1 + Math.floor(Math.random() * 9999);
		change(() => (seed = next));
	}

	/** Writes the run's initial centroids into the text as centroid: lines and switches to manual. */
	function copyCentroids() {
		const cs = run.result.initial.length ? run.result.initial : null;
		if (!cs) return;
		const original = viewAt(
			run,
			run.result.steps.findIndex((s) => s.kind === 'assign')
		).centroids;
		const next = setCentroidLines(validText, original ?? cs, Math.max(digits, 2));
		text = next;
		validText = next;
		init = 'manual';
		stepper.set(0);
	}

	// ------------------------------------------------------------------
	// Controls
	// ------------------------------------------------------------------

	const initOptions = $derived<{ value: InitMethod; label: string; title: string }[]>([
		{
			value: 'manual',
			label: 'Manual',
			title: 'The centroid: lines of the points text (slide 17)'
		},
		{ value: 'random', label: 'Random', title: 'k data points chosen at random (slide 20)' },
		{ value: 'kmeans++', label: 'k-means++', title: 'k-means++ seeding (slide 27)' }
	]);
	const metricOptions: { value: Metric; label: string }[] = [
		{ value: 'euclidean', label: 'Euclidean' },
		{ value: 'manhattan', label: 'Manhattan' }
	];
	const stopOptions: { value: StopRule; label: string }[] = [
		{ value: 'unchanged', label: 'The centroids don’t change' },
		{ value: 'one-percent', label: 'Only 1% of the points change clusters' }
	];
	const emptyOptions: { value: EmptyClusterRule; label: string }[] = [
		{ value: 'keep', label: 'Leave it empty (basic k-means)' },
		{ value: 'farthest', label: 'Farthest point from any centroid' },
		{ value: 'highest-sse', label: 'Point from the highest-SSE cluster' }
	];
	const scalingOptions: { value: Scaling; label: string }[] = [
		{ value: 'none', label: 'None (raw units)' },
		{ value: 'z-score', label: 'z-score: (x − mean) / standard deviation' },
		{ value: 'min-max', label: 'Min–max to [0, 1]' }
	];

	const dataSubtitle = $derived(
		`${n.toLocaleString('en-US')} point${n === 1 ? '' : 's'}${
			data.centroids.length
				? ` · ${data.centroids.length} centroid line${data.centroids.length === 1 ? '' : 's'}`
				: ''
		}`
	);
	const runSubtitle = $derived(
		`k = ${run.k} · ${init === 'manual' ? 'manual' : init === 'random' ? `random, seed ${seed}` : `k-means++, seed ${seed}`} · ${METRIC_NAMES[metric]}`
	);
	const phase = $derived(
		!current
			? 'no run'
			: current.kind === 'seed'
				? `k-means++ pick ${current.pick + 1} of ${run.k}`
				: current.kind === 'init'
					? 'initial centroids'
					: current.kind === 'stop'
						? `stopped after ${current.iteration} iteration${current.iteration === 1 ? '' : 's'}`
						: `iteration ${iteration}, ${current.kind === 'assign' ? 'assignment' : 'update'} step`
	);

	// ------------------------------------------------------------------
	// Plot
	// ------------------------------------------------------------------

	const maxWeight = $derived(view.weights ? Math.max(...view.weights, 1e-300) : 0);
	const medoids = $derived(
		new Set(showMedoids ? rows.map((r) => r.medoid).filter((m) => m >= 0) : [])
	);
	const chosen = $derived(new Set(view.chosen));
	const showTags = $derived(n <= 40 && data.names.some((x) => x !== null));

	function pointStyle(i: number): PointStyle {
		const a = view.assignment?.[i];
		if (view.kind === 'seed') {
			const w = view.weights ? view.weights[i] : null;
			const r = w === null ? 4.5 : 1.8 + 7.5 * Math.sqrt(w / maxWeight);
			return {
				color: chosen.has(i) ? 'var(--active)' : 'var(--info)',
				shape: 0,
				r: chosen.has(i) ? 6 : r,
				ring: i === view.pick ? 'var(--active)' : null
			};
		}
		if (a === undefined)
			return {
				color: null,
				shape: 0,
				r: chosen.has(i) ? 6 : 4,
				ring: chosen.has(i) ? 'var(--active)' : null
			};
		return {
			color: clusterColor(a),
			shape: clusterShape(a),
			ring: medoids.has(i) ? 'var(--text)' : view.changed?.[i] ? 'var(--active)' : null
		};
	}

	function pointTitle(i: number): string {
		const p = data.points[i];
		const a = view.assignment?.[i];
		return `${pointName(data.names, i)} ${coord(p, digits)}${a !== undefined ? ` · ${clusterName(a)}` : ''}${
			view.weights ? ` · D(x)² = ${num(view.weights[i], 3)}` : ''
		}`;
	}

	const plotLabel = $derived(
		`Scatter plot of ${n} points${view.assignment ? ` in ${run.k} clusters` : ''}${
			view.centroids
				? ` with ${view.centroids.length} centroid${view.centroids.length === 1 ? '' : 's'}`
				: ''
		}: ${phase}.`
	);

	const distances = $derived(selected !== null ? centroidDistances(run, step, selected) : null);

	function describePoint(i: number): string {
		const d = centroidDistances(run, step, i);
		return `${pointName(data.names, i)} ${coord(data.points[i], digits)}${
			d ? `: closest centroid ${centroidName(d.closest)} (${num(d.distances[d.closest], 3)})` : ''
		}.`;
	}

	// ------------------------------------------------------------------
	// Iterations, runs, silhouette, choosing k (whole run; not per step)
	// ------------------------------------------------------------------

	const history = $derived(run.result.history);
	const sseDigits = $derived(chartDigits(history[0]?.sseUpdate ?? 0));
	function jumpToIteration(t: number) {
		const i = stepOfIteration(run, t);
		if (i >= 0) {
			stepper.pause();
			stepper.set(i - 1);
		}
	}

	const runs = $derived(compareRuns(run, seed));
	const best = $derived(bestRun(runs));

	const sil = $derived(
		run.result.steps.length ? silhouette(run.scaled.points, run.result.assignment, metric) : null
	);
	const silPoint = $derived(sil && selected !== null ? sil.points[selected] : null);
	const pointOptions = $derived([
		{ value: -1, label: 'None' },
		...data.points.map((_, i) => ({ value: i, label: pointName(data.names, i) }))
	]);

	/** k-means++ runs per k under "Choosing k" (fewer for large data, to keep typing responsive). */
	const kRuns = $derived(n > 200 ? 5 : 10);
	const choices = $derived(
		chart === 'data' && n > 0
			? chooseK(run.scaled.points, { kMax: Math.min(8, n), runs: kRuns, metric })
			: []
	);
	const sseCurve = $derived(chart === 'slide' ? [...SLIDE_50_SSE] : choices.map((c) => c.sse));
	const curveKs = $derived(sseCurve.map((_, i) => i + 1));
	const elbow = $derived(elbowIndex(sseCurve));
	const ratios = $derived(elbowRatios(sseCurve));
	const silCurve = $derived(choices.map((c) => c.silhouette));
	const bestSil = $derived.by(() => {
		let b: number | null = null;
		silCurve.forEach((v, i) => {
			if (v !== null && (b === null || v > silCurve[b]!)) b = i;
		});
		return b;
	});
	const kIndex = $derived(curveKs.indexOf(run.k));

	function useK(index: number) {
		const c = choices[index];
		if (!c) return;
		change(() => {
			k = c.k;
			if (init === 'manual') init = 'kmeans++';
			if (init === 'kmeans++') seed = c.seed;
		});
	}

	// ------------------------------------------------------------------
	// Scrolling back to the step controls
	// ------------------------------------------------------------------

	let runArea = $state<HTMLElement>();
	function revealSteps() {
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		runArea?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	const code = $derived(kMeansCode(stop));
	const scaledNote = $derived(scaling !== 'none');
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={KMEANS_PRESETS} selected={presetId} onselect={loadPreset} align="end" />
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<div class="setup">
			<Panel title="Data" subtitle={dataSubtitle}>
				{#if preset}
					<div class="preset-note">
						<p><strong>{preset.label}.</strong> {preset.description}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}
				<div class="data-controls">
					<Select
						label="Feature scaling"
						size="sm"
						options={scalingOptions}
						value={scaling}
						onchange={(v) => change(() => (scaling = v))}
					/>
					<p class="hint">
						{#if scaling === 'none'}
							K-means works on the coordinates as given.
						{:else}
							K-means works on the scaled coordinates{scaling === 'z-score'
								? ' (population standard deviation)'
								: ''}; the plot keeps the original units, and distances and SSE are in scaled units.
						{/if}
						<CitationTag cite={{ deck: 'clustering', slide: 24 }} />
					</p>
				</div>
				<div class="disclosures">
					<Disclosure summary="Edit points" openSummary="Hide points text" variant="boxed">
						<PointsEditor
							{text}
							diagnostics={parsed.diagnostics}
							oninput={editText}
							centroids
							maxPoints={MAX_POINTS}
						/>
					</Disclosure>
				</div>
			</Panel>

			<Panel title="Settings" subtitle={runSubtitle}>
				<div class="controls">
					<SegmentedControl
						label="Initial centroids"
						showLabel
						size="sm"
						options={initOptions}
						value={init}
						onchange={(v) => change(() => (init = v))}
					/>
					<div class="row">
						{#if init === 'manual'}
							<p class="hint">
								k = {data.centroids.length}: the <code>centroid:</code> lines of the points text.
							</p>
						{:else}
							<NumberField
								label="k (clusters)"
								size="sm"
								value={k}
								onchange={(v) => change(() => (k = wholeIn(v, 1, MAX_K)))}
								min={1}
								max={Math.min(MAX_K, Math.max(1, n))}
							/>
							<NumberField
								label="Seed"
								size="sm"
								value={seed}
								onchange={(v) => change(() => (seed = wholeIn(v, 0, MAX_SEED)))}
								min={0}
								max={MAX_SEED}
							/>
							<div class="seed-button">
								<Button size="sm" onclick={newSeed}>
									{#snippet icon()}<Icon name="shuffle" />{/snippet}
									New seed
								</Button>
							</div>
						{/if}
					</div>
					{#if init !== 'manual' && run.result.steps.length}
						<Button size="sm" variant="ghost" onclick={copyCentroids}>
							{#snippet icon()}<Icon name="pencil" />{/snippet}
							Write as centroid: lines
						</Button>
					{/if}
					<SegmentedControl
						label="Distance"
						showLabel
						size="sm"
						options={metricOptions}
						value={metric}
						onchange={(v) => change(() => (metric = v))}
					/>
					<div class="row">
						<Select
							label="Stop when"
							size="sm"
							options={stopOptions}
							value={stop}
							onchange={(v) => change(() => (stop = v))}
						/>
						<Select
							label="Empty clusters"
							size="sm"
							options={emptyOptions}
							value={empty}
							onchange={(v) => change(() => (empty = v))}
						/>
					</div>
					<p class="hint">
						A point at the same distance from two centroids joins the lower-numbered cluster. With
						either distance, a centroid is the mean of its cluster’s points and SSE adds up the
						squared distances in that measure. Every run stops after 100 iterations.
					</p>
				</div>
			</Panel>
		</div>

		<section class="run" aria-label="K-means run" bind:this={runArea}>
			<div class="step-bar">
				<StepControls {stepper} ariaLabel="K-means steps" speeds={[0.5, 1, 2, 4, 8]}>
					{#snippet label(i)}{describeStep(run, i, { digits })}{/snippet}
				</StepControls>
			</div>

			{#if textHasErrors}
				<Callout tone="warn">
					The points text has errors (listed under the editor). The views show the last points
					without errors.
				</Callout>
			{/if}
			{#each run.result.diagnostics as d, i (i)}
				<Callout tone="error">{d.message}</Callout>
			{/each}

			<div class="views">
				<div class="main">
					<Panel title="Points and centroids" subtitle={phase} padding="none">
						<div class="figure">
							<ScatterPlot
								points={data.points}
								style={pointStyle}
								tag={showTags ? (i) => data.names[i] : undefined}
								title={pointTitle}
								{bounds}
								frameOptions={{ equal: equalAxes, minRatio: 0.32, maxRatio: 0.95, height: 330 }}
								xLabel={data.xLabel}
								yLabel={data.yLabel}
								ariaLabel={plotLabel}
								{selected}
								onselect={(i) => (point = i)}
								describe={describePoint}
							>
								{#snippet over(frame)}
									{#if view.previous && view.centroids}
										{#each view.centroids as c, j (j)}
											{@const p = view.previous[j]}
											{#if p[0] !== c[0] || p[1] !== c[1]}
												<line
													class="trail"
													style="--c: {clusterColor(j)}"
													x1={frame.sx(p[0])}
													y1={frame.sy(p[1])}
													x2={frame.sx(c[0])}
													y2={frame.sy(c[1])}
												/>
												<circle
													class="old"
													style="--c: {clusterColor(j)}"
													cx={frame.sx(p[0])}
													cy={frame.sy(p[1])}
													r="3"
												/>
											{/if}
										{/each}
									{/if}
									{#if selected !== null && distances && view.centroids}
										{@const q = data.points[selected]}
										{#each view.centroids as c, j (j)}
											<line
												class={['probe', { near: j === distances.closest }]}
												x1={frame.sx(q[0])}
												y1={frame.sy(q[1])}
												x2={frame.sx(c[0])}
												y2={frame.sy(c[1])}
											/>
										{/each}
									{/if}
									{#if view.centroids}
										{#each view.centroids as c, j (j)}
											{@const x = frame.sx(c[0])}
											{@const y = frame.sy(c[1])}
											{@const color =
												view.kind === 'seed' || view.kind === 'init'
													? 'var(--text)'
													: clusterColor(j)}
											<g class="centroid" style="--c: {color}">
												<path class="halo" d={crossPath(x, y, 9)} />
												<path class="plus" d={crossPath(x, y, 9)} />
												<!-- Below the cross when it sits at the top edge, where a label above would be cut off. -->
												<text
													{x}
													y={y - frame.margin.top < 16 ? y + 21 : y - 12}
													text-anchor="middle">{centroidName(j)}</text
												>
											</g>
										{/each}
									{/if}
								{/snippet}
							</ScatterPlot>
						</div>
						<div class="legend-row">
							{#if view.assignment}
								<ul class="legend" aria-label="Clusters">
									{#each rows as r (r.cluster)}
										<li>
											<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
												<path
													d={markerPath(clusterShape(r.cluster), 7, 7, 4.5)}
													style="fill: {clusterColor(r.cluster)}"
												/>
											</svg>
											{clusterName(r.cluster)} ({r.size})
										</li>
									{/each}
									<li>
										<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
											<path class="legend-plus" d={crossPath(7, 7, 6)} />
										</svg>
										centroid
									</li>
									{#if view.kind === 'assign' && view.changed?.some(Boolean)}
										<li>
											<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
												<circle cx="7" cy="7" r="5.5" class="legend-ring" />
											</svg>
											changed cluster
										</li>
									{/if}
								</ul>
							{:else if view.kind === 'seed'}
								<p class="legend-note">
									Dot area ∝ D(x)², the squared distance to the nearest centroid chosen before this
									pick: the bigger the dot, the more likely the point was to be picked.
								</p>
							{/if}
							<Toggle label="Mark medoids" bind:checked={showMedoids} />
						</div>
						{#if selected !== null}
							<div class="probe-info" aria-live="polite">
								<p>
									<strong>{pointName(data.names, selected)}</strong>
									{coord(data.points[selected], digits)}{#if distances}: {METRIC_NAMES[metric]} to
										{#each distances.distances as d, j (j)}
											{j ? ', ' : ''}<span class={{ near: j === distances.closest }}
												>{centroidName(j)} {num(d, 3)}</span
											>
										{/each}; closest {centroidName(distances.closest)}.
									{/if}
								</p>
								<Button size="sm" variant="ghost" onclick={() => (point = null)}>Clear</Button>
							</div>
						{:else}
							<p class="probe-hint">
								Click a point (or focus the plot and use the arrow keys) to see its distances to the
								centroids.
							</p>
						{/if}
					</Panel>

					<Panel
						title="SSE per iteration"
						subtitle={history.length ? `${history.length} iterations` : ''}
					>
						{#if history.length}
							<LineChart
								xs={history.map((h) => h.iteration)}
								ys={history.map((h) => h.sseUpdate)}
								xLabel="Iteration"
								yLabel="SSE"
								ariaLabel="SSE after each iteration: {history
									.map((h) => num(h.sseUpdate, totalDigits(h.sseUpdate)))
									.join(', ')}"
								current={iteration ? iteration - 1 : null}
								digits={sseDigits}
								values={history.length <= 10}
							/>
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<div class="table-wrap" tabindex="0" role="region" aria-label="SSE per iteration">
								<table class="iters">
									<caption class="visually-hidden">SSE and changes per iteration</caption>
									<thead>
										<tr>
											<th scope="col">Iteration</th>
											<th scope="col">Points that change cluster</th>
											<th scope="col">SSE after assigning</th>
											<th scope="col">SSE after updating</th>
											<th scope="col">Largest centroid move</th>
										</tr>
									</thead>
									<tbody>
										{#each history as h (h.iteration)}
											<tr class={{ cur: h.iteration === iteration }}>
												<th scope="row">
													<button
														type="button"
														class="link"
														onclick={() => jumpToIteration(h.iteration)}>{h.iteration}</button
													>
												</th>
												<td>{h.iteration === 1 ? `all ${n}` : h.changed}</td>
												<td>{num(h.sseAssign, totalDigits(h.sseAssign))}</td>
												<td>{num(h.sseUpdate, totalDigits(h.sseUpdate))}</td>
												<td>{num(h.maxMove, 3)}</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
							{#if scaledNote}
								<p class="hint">SSE and distances are in scaled units.</p>
							{/if}
						{:else}
							<p class="hint">No run.</p>
						{/if}
					</Panel>
				</div>

				<div class="side">
					<Panel title="Pseudocode" subtitle="basic K-means">
						<Pseudocode title="Basic K-means" lines={code} current={current ? view.line : null} />
						<p class="code-cite"><CitationTag cite={{ deck: 'clustering', slide: 17 }} /></p>
					</Panel>

					{#if view.kind === 'seed' && current?.kind === 'seed'}
						<Panel title="k-means++ pick" subtitle="pick {current.pick + 1} of {run.k}">
							{#if current.weights}
								{@const top = topWeights(current.weights)}
								<p class="hint">
									P(x) = D(x)² / Σ D(y)², with Σ D(y)² = {num(current.total, 3)}. Random number
									{fixed(current.draw, 3)} × Σ falls on {pointName(data.names, current.point)}.
								</p>
								<div class="table-wrap">
									<table class="weights">
										<thead>
											<tr>
												<th scope="col">Point</th>
												<th scope="col">D(x)²</th>
												<th scope="col">P(x)</th>
											</tr>
										</thead>
										<tbody>
											{#each top as w (w.point)}
												<tr class={{ cur: w.point === current.point }}>
													<th scope="row">{pointName(data.names, w.point)}</th>
													<td>{num(w.weight, 3)}</td>
													<td>{fixed(w.p, 3)}</td>
												</tr>
											{/each}
											{#if !top.some((w) => w.point === current.point)}
												<tr class="cur">
													<th scope="row">{pointName(data.names, current.point)}</th>
													<td>{num(current.weights[current.point], 3)}</td>
													<td>{fixed(current.probability, 3)}</td>
												</tr>
											{/if}
										</tbody>
									</table>
								</div>
								<p class="hint">The five most likely points, and the one picked.</p>
							{:else}
								<p class="hint">
									The first centroid is uniform: every point has probability 1/{n}. Random number
									{fixed(current.draw, 3)} picks {pointName(data.names, current.point)}.
								</p>
							{/if}
							<p class="code-cite"><CitationTag cite={{ deck: 'clustering', slide: 27 }} /></p>
						</Panel>
					{/if}

					<Panel title="Clusters" subtitle={rows.length ? 'at this step' : ''}>
						{#if rows.length}
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<div class="table-wrap" tabindex="0" role="region" aria-label="Clusters at this step">
								<table class="clusters">
									<thead>
										<tr>
											<th scope="col">Cluster</th>
											<th scope="col">Points</th>
											<th scope="col">Centroid</th>
											<th scope="col">SSE</th>
											<th scope="col">Medoid</th>
										</tr>
									</thead>
									<tbody>
										{#each rows as r (r.cluster)}
											<tr>
												<th scope="row">
													<span
														class="swatch"
														style="--c: {clusterColor(r.cluster)}; --s: {clusterSoft(r.cluster)}"
														>{clusterName(r.cluster)}</span
													>
												</th>
												<td>{r.size}</td>
												<td class="mono">{coord(r.centroid, digits)}</td>
												<td>{num(r.sse, totalDigits(r.sse))}</td>
												<td>{r.medoid >= 0 ? pointName(data.names, r.medoid) : '—'}</td>
											</tr>
										{/each}
									</tbody>
									{#if view.sse !== null}
										<tfoot>
											<tr>
												<th scope="row">Total</th>
												<td>{n}</td>
												<td></td>
												<td>{num(view.sse, totalDigits(view.sse))}</td>
												<td></td>
											</tr>
										</tfoot>
									{/if}
								</table>
							</div>
							{#if atEnd}
								<p class="result" role="status">{describeResult(run)}</p>
							{/if}
						{:else}
							<p class="hint">
								{view.kind === 'none'
									? 'No run.'
									: 'No clusters yet: the first assignment step forms them.'}
							</p>
						{/if}
					</Panel>
				</div>
			</div>

			<p class="keys">
				With focus in the tool: <Kbd>←</Kbd>
				<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
				<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
			</p>
		</section>

		{#if runs.length}
			<Panel
				title="Runs from different seeds"
				subtitle="{init === 'random' ? 'random' : 'k-means++'} initialization, k = {run.k}"
			>
				<p class="hint">
					Different runs on the same data may end with different clusters; prefer the run with the
					smaller SSE. <CitationTag cite={{ deck: 'clustering', slide: [25, 26] }} />
				</p>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div class="table-wrap" tabindex="0" role="region" aria-label="Runs from different seeds">
					<table class="runs">
						<thead>
							<tr>
								<th scope="col">Seed</th>
								<th scope="col">Iterations</th>
								<th scope="col">Final SSE</th>
								<th scope="col">Cluster sizes</th>
								<th scope="col"><span class="visually-hidden">Action</span></th>
							</tr>
						</thead>
						<tbody>
							{#each runs as r, i (r.seed)}
								<tr class={{ cur: r.seed === seed, best: i === best }}>
									<th scope="row">{r.seed}</th>
									<td>{r.iterations}</td>
									<td>
										{num(r.sse, totalDigits(r.sse))}{#if i === best}
											<span class="best-tag">smallest</span>{/if}
									</td>
									<td>{r.sizes.join(', ')}</td>
									<td>
										{#if r.seed !== seed}
											<Button
												size="sm"
												variant="ghost"
												onclick={() => change(() => (seed = r.seed))}>Show</Button
											>
										{:else}
											<span class="shown">shown</span>
										{/if}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</Panel>
		{/if}

		<div class="evaluate">
			<Panel title="Silhouette coefficient" subtitle="final clusters">
				{#if sil && sil.mean !== null}
					<p class="sil-mean">
						Average s(i) = <strong>{fixed(sil.mean, 2)}</strong>
						<span class="per-cluster">
							({#each sil.clusters as c, j (j)}{j ? ', ' : ''}{clusterName(j)}
								{c === null ? '—' : fixed(c, 2)}{/each})
						</span>
					</p>
					<div class="row">
						<Select
							label="Point i"
							size="sm"
							options={pointOptions}
							value={selected ?? -1}
							onchange={(v) => (point = v < 0 ? null : v)}
						/>
					</div>
					{#if silPoint && selected !== null}
						<div class="sil-detail">
							<ScatterPlot
								points={data.points}
								style={(i) => ({
									color: clusterColor(run.result.assignment[i]),
									shape: clusterShape(run.result.assignment[i]),
									faded:
										i !== selected &&
										run.result.assignment[i] !== silPoint.cluster &&
										run.result.assignment[i] !== silPoint.nearest,
									r: i === selected ? 6 : 4
								})}
								title={pointTitle}
								tag={(i) => (i === selected ? pointTag(data.names, i) : null)}
								{bounds}
								frameOptions={{ equal: equalAxes, minRatio: 0.32, maxRatio: 0.8, height: 240 }}
								xLabel={data.xLabel}
								yLabel={data.yLabel}
								ariaLabel="Point {pointName(
									data.names,
									selected
								)} with lines to the points of its own cluster and of the nearest other cluster"
								{selected}
								onselect={(i) => (point = i)}
							>
								{#snippet under(frame)}
									{@const q = data.points[selected!]}
									{#each data.points as p, j (j)}
										{@const a = run.result.assignment[j]}
										{#if j !== selected && (a === silPoint.cluster || a === silPoint.nearest)}
											<line
												class={['sil-line', { other: a !== silPoint.cluster }]}
												style="--c: {clusterColor(a)}"
												x1={frame.sx(q[0])}
												y1={frame.sy(q[1])}
												x2={frame.sx(p[0])}
												y2={frame.sy(p[1])}
											/>
										{/if}
									{/each}
								{/snippet}
							</ScatterPlot>
							<dl class="sil-values">
								<div>
									<dt>a(i), average distance within {clusterName(silPoint.cluster)}</dt>
									<dd>
										{silPoint.a === null ? 'none (alone in its cluster)' : fixed(silPoint.a, 3)}
									</dd>
								</div>
								<div>
									<dt>
										b(i), smallest average distance to another cluster{silPoint.nearest !== null
											? ` (${clusterName(silPoint.nearest)})`
											: ''}
									</dt>
									<dd>{silPoint.b === null ? '—' : fixed(silPoint.b, 3)}</dd>
								</div>
								<div>
									<dt>s(i) = (b(i) − a(i)) / max(a(i), b(i))</dt>
									<dd>
										{#if silPoint.a !== null && silPoint.b !== null}
											({fixed(silPoint.b, 3)} − {fixed(silPoint.a, 3)}) / {fixed(
												Math.max(silPoint.a, silPoint.b),
												3
											)} = <strong>{fixed(silPoint.s, 2)}</strong>
										{:else}
											<strong>0</strong> (a point alone in its cluster)
										{/if}
									</dd>
								</div>
							</dl>
							<p class="hint">
								Average distances from {pointName(data.names, selected)} to each cluster: {#each silPoint.averages as v, j (j)}{j
										? ', '
										: ''}{clusterName(j)}
									{v === null ? '—' : fixed(v, 3)}{j === silPoint.cluster
										? ' (own)'
										: j === silPoint.nearest
											? ' (nearest)'
											: ''}{/each}. s(i) near 1: well clustered; near 0: on a boundary; negative:
								likely misassigned.
							</p>
						</div>
					{:else}
						<p class="hint">
							Choose a point (or click one in the plot above) to see a(i), b(i) and s(i).
						</p>
					{/if}
				{:else}
					<p class="hint">The silhouette needs at least two non-empty clusters.</p>
				{/if}
				<p class="code-cite">
					a(i) leaves out i itself; a point alone in its cluster has s(i) = 0.
					<CitationTag cite={{ deck: 'clustering', slide: 51 }} />
				</p>
			</Panel>

			<Panel title="Choosing k" subtitle={chart === 'slide' ? 'slide 50 values' : 'this data'}>
				<SegmentedControl
					label="SSE values"
					showLabel
					size="sm"
					options={[
						{ value: 'data', label: 'This data' },
						{ value: 'slide', label: 'Slide 50' }
					]}
					value={chart}
					onchange={(v) => (chart = v)}
				/>
				{#if sseCurve.length}
					<h3 class="chart-title">
						SSE vs. k{elbow !== null ? `: elbow at k = ${elbow + 1}` : ''}
					</h3>
					<LineChart
						xs={curveKs}
						ys={sseCurve}
						xLabel="k (number of clusters)"
						yLabel="SSE"
						ariaLabel="SSE for k = 1 to {curveKs.length}: {sseCurve
							.map((v) => num(v, totalDigits(v)))
							.join(', ')}{elbow !== null ? `; elbow at k = ${elbow + 1}` : ''}"
						mark={elbow}
						current={chart === 'data' && kIndex >= 0 ? kIndex : null}
						digits={chartDigits(sseCurve[0] ?? 0)}
						onpick={chart === 'data' ? useK : undefined}
						pickLabel={(i) => `k = ${i + 1}`}
					/>
					{#if elbow !== null}
						{@const before = sseCurve[elbow - 1] - sseCurve[elbow]}
						{@const after = sseCurve[elbow] - sseCurve[elbow + 1]}
						<p class="hint">
							Marked elbow: the k where the drop in SSE from adding one more cluster shrinks the
							most. Going to k = {elbow + 1} lowers SSE by {num(before, totalDigits(before))}; going
							on to k = {elbow + 2} lowers it by only {num(after, totalDigits(after))}{ratios[
								elbow
							] !== null && Number.isFinite(ratios[elbow]!)
								? ` (ratio ${num(ratios[elbow]!, 1)})`
								: ''}. The elbow is often ambiguous.
						</p>
					{/if}
					{#if chart === 'data'}
						<h3 class="chart-title">
							Average silhouette vs. k{bestSil !== null ? `: highest at k = ${bestSil + 1}` : ''}
						</h3>
						<LineChart
							xs={curveKs}
							ys={silCurve}
							xLabel="k (number of clusters)"
							yLabel="Average s(i)"
							ariaLabel="Average silhouette for k = 2 to {curveKs.length}: {silCurve
								.slice(1)
								.map((v) => (v === null ? '—' : fixed(v, 2)))
								.join(', ')}"
							mark={bestSil}
							current={kIndex >= 0 ? kIndex : null}
							digits={2}
							zero={false}
						/>
						<p class="hint">
							Each k: the run with the smallest SSE of {kRuns} k-means++ runs (seeds 1–{kRuns}){scaledNote
								? ', on the scaled data'
								: ''}. The buttons under the SSE chart run the tool with that k and seed.
						</p>
					{:else}
						<p class="hint">
							The values of the chart on slide 50: SSE always decreases as k grows, and k = n gives
							SSE = 0.
						</p>
					{/if}
				{/if}
				<p class="code-cite"><CitationTag cite={{ deck: 'clustering', slide: [49, 51] }} /></p>
			</Panel>
		</div>

		<Panel title="Clustering concepts">
			<div class="types-figure">
				<ClusterTypes />
			</div>
			<div class="notes">
				{#each CONCEPTS as note (note.id)}
					<section class="note" aria-labelledby="concept-{note.id}">
						<h3 id="concept-{note.id}">{note.title}</h3>
						<CitationTag cite={note.cite} />
						<ul>
							{#each note.points as p, i (i)}
								<li>{p}</li>
							{/each}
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

		<Panel title="From the slides">
			<div class="notes">
				{#each NOTES as note (note.id)}
					<section class="note" aria-labelledby="note-{note.id}">
						<h3 id="note-{note.id}">{note.title}</h3>
						<CitationTag cite={note.cite} />
						<ul>
							{#each note.points as p, i (i)}
								<li>{p}</li>
							{/each}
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

		<Panel title="Questions from the slides">
			<div class="questions">
				{#each QUESTIONS as q (q.id)}
					<div class="question">
						<p class="q">{q.question}</p>
						<CitationTag cite={q.cite} />
						<Disclosure openSummary="Hide answer">
							<p>{q.answer}</p>
							{#if q.presets}
								<div class="q-presets">
									{#each q.presets as p (p.id)}
										<Button size="sm" onclick={() => openPreset(p.id)}>
											{#snippet icon()}<Icon name="play" />{/snippet}
											{p.label}
										</Button>
									{/each}
								</div>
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
	.setup,
	.evaluate {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup {
			grid-template-columns: minmax(0, 6fr) minmax(0, 6fr);
		}
		.evaluate {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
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
	.data-controls {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
	}
	.disclosures {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin-top: var(--space-3);
	}
	.controls {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-3);
		min-width: 0;
		max-width: 100%;
	}
	.row :global(select) {
		max-width: 100%;
	}
	.seed-button {
		padding-bottom: 1px;
	}
	.hint {
		margin: 0;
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
	.figure {
		padding: 0 var(--space-3) var(--space-2);
	}
	.trail {
		stroke: var(--c);
		stroke-width: 1.6;
		stroke-dasharray: 4 3;
	}
	.old {
		fill: var(--surface);
		stroke: var(--c);
		stroke-width: 1.5;
	}
	.probe {
		stroke: var(--text-3);
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}
	.probe.near {
		stroke: var(--text);
		stroke-width: 1.6;
		stroke-dasharray: none;
	}
	.centroid .halo {
		stroke: var(--surface);
		stroke-width: 6;
		stroke-linecap: round;
	}
	.centroid .plus {
		stroke: var(--c);
		stroke-width: 2.6;
		stroke-linecap: round;
	}
	.centroid text {
		fill: var(--c);
		font-size: 11px;
		font-weight: 700;
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
	}
	.legend-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-2) var(--space-4);
		padding: 0 var(--space-4) var(--space-3);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
		color: var(--text-2);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.legend-plus {
		stroke: var(--text);
		stroke-width: 2;
	}
	.legend-ring {
		fill: none;
		stroke: var(--active);
		stroke-width: 2;
	}
	.legend-note {
		margin: 0;
		max-width: 46ch;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.probe-info {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-2);
		margin: 0 var(--space-4) var(--space-3);
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-size: var(--text-sm);
	}
	.probe-info p {
		margin: 0;
	}
	.probe-info .near {
		font-weight: 700;
	}
	.probe-hint {
		margin: 0 var(--space-4) var(--space-3);
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.table-wrap {
		/* Contains visually hidden text, which is absolutely positioned. */
		position: relative;
		max-width: 100%;
		overflow-x: auto;
	}
	table {
		width: 100%;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 4px var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: right;
		white-space: nowrap;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		white-space: normal;
		vertical-align: bottom;
	}
	th:first-child,
	td:first-child {
		text-align: left;
	}
	tbody th {
		font-weight: 600;
	}
	tr.cur {
		background: var(--active-soft);
	}
	tfoot th,
	tfoot td {
		border-bottom: none;
		font-weight: 600;
	}
	.mono {
		font-family: var(--font-mono);
		font-size: 0.92em;
	}
	.iters {
		margin-top: var(--space-3);
	}
	.link {
		padding: 0;
		border: none;
		background: none;
		color: var(--accent);
		font: inherit;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 0.18em;
		cursor: pointer;
	}
	.swatch {
		display: inline-block;
		padding: 0 6px;
		border-left: 4px solid var(--c);
		border-radius: 2px;
		background: var(--s);
		color: var(--text);
	}
	.weights {
		margin: var(--space-2) 0;
	}
	.code-cite {
		margin: var(--space-2) 0 0;
		color: var(--text-3);
		font-size: var(--text-xs);
		line-height: 1.6;
	}
	.result {
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
		font-size: var(--text-sm);
	}
	.runs tr.best td {
		font-weight: 600;
	}
	.best-tag {
		margin-left: var(--space-1);
		padding: 0 5px;
		border-radius: 999px;
		background: var(--accept-soft);
		color: var(--accept);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.shown {
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.runs {
		margin-top: var(--space-2);
	}
	.sil-mean {
		margin: 0 0 var(--space-3);
	}
	.per-cluster {
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.sil-detail {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		margin-top: var(--space-3);
	}
	.sil-line {
		stroke: var(--c);
		stroke-width: 1.2;
		opacity: 0.85;
	}
	.sil-line.other {
		stroke-dasharray: 4 3;
	}
	.sil-values {
		display: grid;
		gap: var(--space-1);
		margin: 0;
		font-size: var(--text-sm);
	}
	.sil-values div {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0 var(--space-3);
		padding: 3px 0;
		border-bottom: 1px solid var(--border);
	}
	.sil-values dt {
		color: var(--text-2);
	}
	.sil-values dd {
		margin: 0;
		font-variant-numeric: tabular-nums;
	}
	.chart-title {
		margin: var(--space-4) 0 var(--space-1);
		font-family: var(--font-sans);
		font-size: var(--text-sm);
		font-weight: 600;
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
	.types-figure {
		margin-bottom: var(--space-5);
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
	.q-presets {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
</style>
