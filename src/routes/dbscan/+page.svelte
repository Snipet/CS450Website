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
		StepControls,
		Stepper,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { hasErrors } from '$lib/theory/diagnostics';
	import {
		MIN_PTS_MAX,
		distance,
		parsePointsText,
		pointName,
		pointTag,
		type Metric
	} from '$lib/theory/clustering';
	import { tool } from '$lib/tools/catalog/dbscan';
	import { NOTES, QUESTIONS } from '$lib/tools/dbscan/content';
	import { describeResult, describeStep } from '$lib/tools/dbscan/describe';
	import {
		DBSCAN_PRESETS,
		matchPreset,
		presetById,
		presetWithText
	} from '$lib/tools/dbscan/presets';
	import {
		MAX_DBSCAN_POINTS,
		PARSE_OPTIONS,
		completeDbscanState,
		defaultDbscanState,
		isSavedDbscanState,
		type DbscanScenario
	} from '$lib/tools/dbscan/state';
	import { kDistancePlot, kindCounts, ordinal, runDb, viewAt } from '$lib/tools/dbscan/view';
	import LineChart from '$lib/tools/k-means/LineChart.svelte';
	import PointsEditor from '$lib/tools/k-means/PointsEditor.svelte';
	import ScatterPlot from '$lib/tools/k-means/ScatterPlot.svelte';
	import { coord, coordDigits, num, plural } from '$lib/tools/k-means/format';
	import {
		clusterColor,
		dataBounds,
		markerPath,
		niceStep,
		xPath,
		type PointStyle
	} from '$lib/tools/k-means/plot';
	import { toolLink } from '$lib/tools/links';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultDbscanState();

	let text = $state(initial.points);
	let validText = $state(initial.points);
	let eps = $state(initial.eps);
	let minPts = $state(initial.minPts);
	let metric = $state<Metric>(initial.metric);
	let point = $state<number | null>(initial.point);
	let hovered = $state<number | null>(null);

	const parsed = $derived(parsePointsText(text, PARSE_OPTIONS));
	const textHasErrors = $derived(hasErrors(parsed.diagnostics));
	const data = $derived(parsePointsText(validText, PARSE_OPTIONS).data!);
	const n = $derived(data.points.length);
	const scenario = $derived<DbscanScenario>({ points: validText, eps, minPts, metric });
	const run = $derived(runDb(data, scenario));
	const r = $derived(run.result);

	const stepper = new Stepper(() => r.steps.length, { speed: 2 });
	const step = $derived(stepper.index);
	const view = $derived(viewAt(run, step));
	const counts = $derived(kindCounts(view.known));
	const atEnd = $derived(stepper.total > 0 && stepper.atEnd);
	const selected = $derived(point !== null && point < n ? point : null);
	/** The neighborhood shown: the hovered point, else the selected one, else the step's point. */
	const shown = $derived(hovered ?? selected ?? view.focus);

	syncToHash(
		() => {
			const preset = presetWithText(validText)?.id;
			return { preset, points: preset ? undefined : validText, eps, minPts, metric, step, point };
		},
		{
			validate: isSavedDbscanState,
			onLoad(saved) {
				const s = completeDbscanState(saved);
				load(s, s.step);
				point = s.point;
			}
		}
	);

	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(presetId ? presetById(presetId) : undefined);

	function load(s: DbscanScenario, at = 0) {
		stepper.pause();
		text = s.points;
		validText = s.points;
		eps = s.eps;
		minPts = s.minPts;
		metric = s.metric;
		point = null;
		stepper.set(at);
	}

	function loadPreset(p: Preset<DbscanScenario>) {
		load(p.value, 0);
	}

	let runArea = $state<HTMLElement>();
	async function openPreset(id: string) {
		const p = presetById(id);
		if (!p) return;
		loadPreset(p);
		await tick();
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		runArea?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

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
			point = null;
		});
	}

	const tight = $derived(dataBounds(data.points, 0.1));
	const span = $derived(Math.max(tight.x1 - tight.x0, tight.y1 - tight.y0));
	/** Room for the Eps circles of the outermost points (at most a quarter of the span). */
	const bounds = $derived.by(() => {
		const m = Math.min(Math.max(0, eps - span * 0.05), span * 0.25);
		return { x0: tight.x0 - m, x1: tight.x1 + m, y0: tight.y0 - m, y1: tight.y1 + m };
	});
	const digits = $derived(coordDigits(span));
	const epsStep = $derived(niceStep(span, 5) / 20);
	const metricOptions: { value: Metric; label: string }[] = [
		{ value: 'euclidean', label: 'Euclidean' },
		{ value: 'manhattan', label: 'Manhattan' }
	];

	const PRE = { core: 'var(--info)', border: 'var(--tok-2)', noise: 'var(--reject)' };
	const neighborSet = $derived(new Set(shown !== null ? r.neighbors[shown] : []));

	function pointStyle(i: number): PointStyle {
		const k = view.known[i];
		const c = view.cluster[i];
		const ring =
			i === view.focus
				? 'var(--active)'
				: neighborSet.has(i) && i !== shown
					? 'var(--text-3)'
					: null;
		if (k === null) return { color: null, shape: 0, r: 4, ring };
		if (k === 'noise') return { color: PRE.noise, shape: 0, cross: true, r: 4.5, ring };
		if (k === 'not-core') return { color: 'var(--text-3)', shape: 0, r: 4, hollow: true, ring };
		const color = c !== null ? clusterColor(c) : k === 'core' ? PRE.core : PRE.border;
		return k === 'core'
			? { color, shape: 0, r: 5.5, ring }
			: { color, shape: 0, r: 4.5, hollow: true, ring };
	}

	function title(i: number): string {
		const k = r.kinds[i];
		return `${pointName(data.names, i)} ${coord(data.points[i], digits)}: ${plural(
			r.neighbors[i].length,
			'point'
		)} within Eps, ${k}${r.cluster[i] !== null ? `, cluster ${r.cluster[i]! + 1}` : ''}`;
	}

	function describePoint(i: number): string {
		const k = r.kinds[i];
		return `${pointName(data.names, i)}: ${plural(r.neighbors[i].length, 'point')} within Eps, itself included; ${k}${
			r.cluster[i] !== null ? ` in cluster ${r.cluster[i]! + 1}` : ''
		}.`;
	}

	const showTags = $derived(n <= 40 && data.names.some((x) => x !== null));
	const plotLabel = $derived(
		`Scatter plot of ${n} points with Eps = ${num(eps, 4)} and MinPts = ${minPts}: ${counts.core} core, ${counts.border} border and ${counts.noise} noise points labeled so far.`
	);

	const kdist = $derived(kDistancePlot(run, minPts));
	const kneighbor = $derived(minPts - 1);
	const coreByPlot = $derived(kdist.filter((d) => d <= eps + 1e-9 * Math.max(1, eps)).length);

	/** k-means needs k = 2 ≤ the number of points. */
	const kMeansLink = $derived(
		n >= 2 ? toolLink('k-means', { points: validText, k: 2, init: 'kmeans++', seed: 1 }) : null
	);
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={DBSCAN_PRESETS} selected={presetId} onselect={loadPreset} align="end" />
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<div class="setup">
			<Panel title="Data" subtitle="{n} point{n === 1 ? '' : 's'}">
				{#if preset}
					<div class="preset-note">
						<p><strong>{preset.label}.</strong> {preset.description}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}
				<Disclosure summary="Edit points" openSummary="Hide points text" variant="boxed">
					<PointsEditor
						{text}
						diagnostics={parsed.diagnostics}
						oninput={editText}
						maxPoints={MAX_DBSCAN_POINTS}
					/>
				</Disclosure>
				{#if kMeansLink}
					<p class="link-row">
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
						<a href={kMeansLink}>Open these points in the k-means tool (k = 2)</a>
					</p>
				{/if}
			</Panel>

			<Panel title="Parameters" subtitle="Eps = {num(eps, 4)}, MinPts = {minPts}">
				<div class="controls">
					<div class="row">
						<NumberField
							label="Eps (radius)"
							size="sm"
							value={eps}
							min={epsStep}
							max={1_000_000}
							step={epsStep}
							onchange={(v) => change(() => (eps = v))}
						/>
						<NumberField
							label="MinPts"
							size="sm"
							value={minPts}
							min={1}
							max={MIN_PTS_MAX}
							onchange={(v) => change(() => (minPts = v))}
						/>
					</div>
					<SegmentedControl
						label="Distance"
						showLabel
						size="sm"
						options={metricOptions}
						value={metric}
						onchange={(v) => change(() => (metric = v))}
					/>
					<p class="hint">
						“Within Eps” means a distance of at most Eps, and a point counts itself. A border point
						within Eps of core points of two clusters joins the cluster of the nearest one.
						<CitationTag cite={{ deck: 'clustering', slide: 46 }} />
					</p>
				</div>
			</Panel>
		</div>

		<section class="run" aria-label="DBSCAN run" bind:this={runArea}>
			<div class="step-bar">
				<StepControls {stepper} ariaLabel="DBSCAN steps" speeds={[0.5, 1, 2, 4, 8]}>
					{#snippet label(i)}{describeStep(run, i)}{/snippet}
				</StepControls>
			</div>

			{#if textHasErrors}
				<Callout tone="warn">
					The points text has errors (listed under the editor). The views show the last points
					without errors.
				</Callout>
			{/if}

			<div class="views">
				<Panel
					title="Points"
					subtitle="{counts.core} core · {counts.border} border · {counts.noise} noise"
					padding="none"
				>
					<div class="figure">
						<ScatterPlot
							points={data.points}
							style={pointStyle}
							tag={showTags ? (i) => pointTag(data.names, i) : undefined}
							{title}
							{bounds}
							frameOptions={{ equal: true, minRatio: 0.35, maxRatio: 0.9 }}
							xLabel={data.xLabel}
							yLabel={data.yLabel}
							ariaLabel={plotLabel}
							{selected}
							onselect={(i) => (point = i)}
							onhover={(i) => (hovered = i)}
							describe={describePoint}
						>
							{#snippet under(frame)}
								{#each view.links as [a, b], i (i)}
									{@const c = view.cluster[a]}
									<line
										class="link"
										style="--c: {c !== null ? clusterColor(c) : 'var(--info)'}"
										x1={frame.sx(data.points[a][0])}
										y1={frame.sy(data.points[a][1])}
										x2={frame.sx(data.points[b][0])}
										y2={frame.sy(data.points[b][1])}
									/>
								{/each}
								{#if shown !== null}
									{@const p = data.points[shown]}
									{@const cx = frame.sx(p[0])}
									{@const cy = frame.sy(p[1])}
									{@const rx = eps / frame.ux}
									{#if metric === 'euclidean'}
										<circle class={['eps', { focus: shown === view.focus }]} {cx} {cy} r={rx} />
									{:else}
										<path
											class={['eps', { focus: shown === view.focus }]}
											d="M{cx} {cy - rx}L{cx + rx} {cy}L{cx} {cy + rx}L{cx - rx} {cy}Z"
										/>
									{/if}
									<line class="radius" x1={cx} y1={cy} x2={cx + rx} y2={cy} />
									<text class="radius-label" x={cx + rx / 2} y={cy - 4} text-anchor="middle"
										>Eps</text
									>
								{/if}
							{/snippet}
							{#snippet over(frame)}
								{#if view.via !== null && view.focus !== null}
									{@const a = data.points[view.focus]}
									{@const b = data.points[view.via]}
									<line
										class="via"
										x1={frame.sx(a[0])}
										y1={frame.sy(a[1])}
										x2={frame.sx(b[0])}
										y2={frame.sy(b[1])}
									/>
								{/if}
							{/snippet}
						</ScatterPlot>
					</div>
					<ul class="legend" aria-label="Legend">
						<li>
							<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"
								><path d={markerPath(0, 7, 7, 5)} style="fill: var(--info)" /></svg
							> core
						</li>
						<li>
							<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"
								><path class="hollow-key" d={markerPath(0, 7, 7, 4)} /></svg
							> border
						</li>
						<li>
							<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"
								><path class="noise-key" d={xPath(7, 7, 4)} /></svg
							> noise
						</li>
						<li>
							<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"
								><circle cx="7" cy="7" r="5" class="unknown-key" /></svg
							> not counted yet
						</li>
						<li>
							<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"
								><path class="notcore-key" d={markerPath(0, 7, 7, 4)} /></svg
							> not core (border or noise next)
						</li>
						<li><span class="eps-key"></span> Eps neighborhood</li>
					</ul>
					<p class="probe-hint">
						Colors are clusters once core points are linked. Hover or click a point (or focus the
						plot and use the arrow keys) to see its Eps neighborhood.
					</p>
					{#if selected !== null}
						<p class="probe" aria-live="polite">
							<strong>{pointName(data.names, selected)}</strong>: {plural(
								r.neighbors[selected].length,
								'point'
							)} within Eps ({r.neighbors[selected]
								.map(
									(j) =>
										`${pointName(data.names, j)}${j === selected ? '' : ` ${num(distance(data.points[selected], data.points[j], metric), 3)}`}`
								)
								.join(', ')}); {r.kinds[selected]}{r.cluster[selected] !== null
								? `, cluster ${r.cluster[selected]! + 1}`
								: ''}.
							<Button size="sm" variant="ghost" onclick={() => (point = null)}>Clear</Button>
						</p>
					{/if}
				</Panel>

				<div class="side">
					<Panel title="Labels" subtitle="all points">
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<div class="table-wrap" tabindex="0" role="region" aria-label="Labels">
							<table>
								<thead>
									<tr>
										<th scope="col">Point</th>
										<th scope="col">Within Eps</th>
										<th scope="col">Label</th>
										<th scope="col">Cluster</th>
									</tr>
								</thead>
								<tbody>
									{#each data.points as p, i (i)}
										{@const k = view.known[i]}
										<tr class={{ cur: i === view.focus }}>
											<th scope="row" title={coord(p, digits)}>{pointName(data.names, i)}</th>
											<td>{view.known[i] === null ? '' : r.neighbors[i].length}</td>
											<td class="kind {k ?? ''}"
												>{k === null ? '' : k === 'not-core' ? 'not core' : k}</td
											>
											<td>{view.cluster[i] !== null ? view.cluster[i]! + 1 : ''}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
						{#if atEnd}
							<p class="result" role="status">{describeResult(run)}</p>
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

		{#if kdist.length}
			<Panel title="Sorted k-distance plot" subtitle="k = MinPts − 1 = {kneighbor}">
				<LineChart
					xs={kdist.map((_, i) => i + 1)}
					ys={kdist}
					xLabel="Points, sorted by distance"
					yLabel="Distance to {ordinal(kneighbor)} nearest"
					ariaLabel="Sorted distances to the {ordinal(kneighbor)} nearest other point, from {num(
						kdist[0],
						3
					)} down to {num(kdist[kdist.length - 1], 3)}; Eps = {num(eps, 4)}"
					hline={eps}
					hlineLabel="Eps = {num(eps, 4)}"
					values={false}
					height={190}
				/>
				<p class="hint">
					Each point’s distance to its {ordinal(kneighbor)} nearest other point, largest first. With the
					point itself counted, a point is core exactly when this distance is at most Eps: here {coreByPlot}
					of {n}. Eps is chosen at the knee of the curve.
					<CitationTag cite={{ deck: 'clustering', slide: 47 }} />
				</p>
			</Panel>
		{/if}

		<Panel title="From the slides">
			<div class="notes">
				{#each NOTES as note (note.id)}
					<section class="note" aria-labelledby="note-{note.id}">
						<h3 id="note-{note.id}">{note.title}</h3>
						<CitationTag cite={note.cite} />
						<ul>
							{#each note.points as p, i (i)}<li>{p}</li>{/each}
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
	.setup {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup {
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
	.link-row {
		margin: var(--space-3) 0 0;
		font-size: var(--text-sm);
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
		gap: var(--space-3);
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
			grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		}
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.figure {
		padding: 0 var(--space-3) var(--space-2);
	}
	.link {
		stroke: var(--c);
		stroke-width: 1.6;
		opacity: 0.7;
	}
	.eps {
		fill: var(--text-3);
		fill-opacity: 0.06;
		stroke: var(--text-2);
		stroke-width: 1.4;
		stroke-dasharray: 5 4;
	}
	.eps.focus {
		fill: var(--active-soft);
		fill-opacity: 0.45;
		stroke: var(--active);
	}
	.radius {
		stroke: var(--text-3);
		stroke-width: 1;
	}
	.radius-label {
		fill: var(--text-2);
		font-size: 10px;
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
	}
	.via {
		stroke: var(--active);
		stroke-width: 2.4;
		stroke-linecap: round;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-3);
		margin: 0;
		padding: 0 var(--space-4);
		list-style: none;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.hollow-key {
		fill: var(--surface);
		stroke: var(--tok-2);
		stroke-width: 2;
	}
	.noise-key {
		stroke: var(--reject);
		stroke-width: 2;
		stroke-linecap: round;
	}
	.unknown-key {
		fill: var(--surface);
		stroke: var(--text-3);
		stroke-width: 1.3;
	}
	.notcore-key {
		fill: var(--surface);
		stroke: var(--text-3);
		stroke-width: 2.2;
	}
	.eps-key {
		display: inline-block;
		width: 16px;
		height: 16px;
		border: 1.4px dashed var(--active);
		border-radius: 50%;
		background: var(--active-soft);
	}
	.probe-hint {
		margin: var(--space-2) var(--space-4) var(--space-3);
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.probe {
		margin: 0 var(--space-4) var(--space-3);
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-size: var(--text-sm);
	}
	.table-wrap {
		/* Contains visually hidden text, which is absolutely positioned. */
		position: relative;
		max-height: 520px;
		max-width: 100%;
		overflow: auto;
	}
	table {
		width: 100%;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 3px var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	thead th {
		position: sticky;
		top: 0;
		background: var(--surface);
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	tr.cur {
		background: var(--active-soft);
	}
	.kind.core {
		color: var(--info);
		font-weight: 600;
	}
	.kind.border {
		color: var(--tok-2);
		font-weight: 600;
	}
	.kind.noise {
		color: var(--reject);
		font-weight: 600;
	}
	.kind.not-core {
		color: var(--text-3);
	}
	.result {
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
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
