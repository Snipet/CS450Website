<!--
@component
One iteration of k-means by hand: six to eight points with whole-number
coordinates and two or three initial centroids taken from the points. The
answers are each point's cluster (closest centroid, Euclidean distance), the
new centroids (the means), the SSE of the new clusters, and whether a point
changes cluster when the points are assigned to the new centroids (slides 14,
17, 23, 25). "Show answer" tabulates every distance, writes out the means and
the squared errors with exact fractions, draws the clusters and the centroid
moves, and links to the k-means tool at this run's first update step.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import ScatterPlot from '$lib/tools/k-means/ScatterPlot.svelte';
	import { clusterColor, clusterShape, crossPath, type Frame } from '$lib/tools/k-means/plot';
	import { toolLink } from '$lib/tools/links';
	import type { Vector } from '$lib/theory/clustering';
	import { feedbackTone } from './answers';
	import {
		CENTROID_TOLERANCE,
		SSE_TOLERANCE,
		centroidText,
		centroidWork,
		clusterSseWork,
		drillPointsText,
		errorWork,
		gradeKMeans,
		kMeansDrill,
		kMeansFeedback,
		num,
		plotBounds,
		pointText,
		rootText,
		sseWork,
		type KMeansGrade
	} from './k-means-drill';

	/** A cluster chosen in a segmented control ('' = not answered). */
	type Choice = '' | '0' | '1' | '2';
	type YesNo = '' | 'yes' | 'no';

	const FIRST_SEED = 1;
	const first = kMeansDrill(FIRST_SEED);

	let seed = $state(FIRST_SEED);
	let assignment = $state<Choice[]>(first.points.map(() => ''));
	let centroids = $state<string[]>(Array.from({ length: 2 * first.k }, () => ''));
	let sse = $state('');
	let moves = $state<YesNo>('');
	let grade = $state<KMeansGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(kMeansDrill(seed));
	const lines = $derived(grade ? kMeansFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const clusterOptions = $derived(
		Array.from({ length: drill.k }, (_, j) => ({ value: String(j) as Choice, label: `C${j + 1}` }))
	);
	const yesNo = [
		{ value: 'yes' as const, label: 'Yes' },
		{ value: 'no' as const, label: 'No' }
	];
	const href = $derived(
		toolLink('k-means', {
			points: drillPointsText(drill),
			init: 'manual',
			metric: 'euclidean',
			scaling: 'none',
			step: 2
		})
	);
	const bounds = $derived(plotBounds(drill.points));
	const seedNames = $derived(drill.seeds.map((i) => drill.names[i]));
	const movedText = $derived(
		drill.moved.map(
			(i) => `${drill.names[i]} (C${drill.assignment[i] + 1} → C${drill.next[i] + 1})`
		)
	);

	function next() {
		seed++;
		const d = kMeansDrill(seed);
		assignment = d.points.map(() => '');
		centroids = Array.from({ length: 2 * d.k }, () => '');
		sse = '';
		moves = '';
		grade = null;
		revealed = false;
	}

	function changed() {
		grade = null;
	}

	function submit() {
		grade = gradeKMeans(drill, {
			assignment: assignment.map((c) => (c === '' ? null : Number(c))),
			centroids,
			sse,
			moves: moves === '' ? null : moves === 'yes'
		});
	}

	const invalid = (wrong: boolean) => (wrong ? 'true' : undefined);
	const badPoint = (i: number) => grade?.assignment.wrong.includes(i) ?? false;
	const badCoord = (f: number) => grade?.centroids.wrong.includes(f) ?? false;
	const list = (items: readonly string[]) =>
		items.length <= 1
			? items.join('')
			: `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
	/** The closest centroid of a row of distances. */
	const argmin = (row: readonly number[]) => row.indexOf(Math.min(...row));
</script>

{#snippet crosses(frame: Frame, cs: readonly Vector[], faded: boolean)}
	{#each cs as c, j (j)}
		{@const x = frame.sx(c[0])}
		{@const y = frame.sy(c[1])}
		<g class={['centroid', { faded }]} style="--c: {clusterColor(j)}">
			<path class="halo" d={crossPath(x, y, 8)} />
			<path class="arm" d={crossPath(x, y, 8)} />
			{#if !faded}<text x={x + 7} y={y + 16}>c{j + 1}</text>{/if}
		</g>
	{/each}
{/snippet}

{#snippet initialCrosses(frame: Frame)}
	{@render crosses(frame, drill.initial, false)}
{/snippet}

{#snippet moveLines(frame: Frame)}
	{#each drill.centroids as c, j (j)}
		{@const a = drill.initial[j]}
		<line
			class="move"
			style="--c: {clusterColor(j)}"
			x1={frame.sx(a[0])}
			y1={frame.sy(a[1])}
			x2={frame.sx(c[0])}
			y2={frame.sy(c[1])}
		/>
	{/each}
{/snippet}

{#snippet newCrosses(frame: Frame)}
	{@render crosses(frame, drill.initial, true)}
	{@render crosses(frame, drill.centroids, false)}
{/snippet}

<div class="drill">
	<div class="controls">
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">
		k-means with k = {drill.k} on the {drill.points.length} points below. The initial centroids are the
		points {list(seedNames)}, chosen at random:
		{#each drill.initial as c, j (j)}
			<span class="nowrap">c<sub>{j + 1}</sub> = {pointText(c)}</span>{j < drill.k - 1
				? ', '
				: '. '}
		{/each}
		Run one iteration: assign each point to its closest centroid, then recompute each centroid.
		<CitationTag cite={{ deck: 'clustering', slide: [17, 20] }} />
	</p>

	<div class="problem">
		<div class="table-wrap">
			<table>
				<caption class="visually-hidden">The points’ coordinates</caption>
				<thead>
					<tr>
						<th scope="col">Point</th>
						<th scope="col" class="n">x</th>
						<th scope="col" class="n">y</th>
					</tr>
				</thead>
				<tbody>
					{#each drill.points as p, i (i)}
						<tr>
							<th scope="row">
								{drill.names[i]}{#if drill.seeds.includes(i)}<span class="seed"
										>= c<sub>{drill.seeds.indexOf(i) + 1}</sub></span
									>{/if}
							</th>
							<td class="n">{p[0]}</td>
							<td class="n">{p[1]}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<div class="plot">
			<ScatterPlot
				points={drill.points}
				style={() => ({ color: null, shape: 0 })}
				tag={(i) => drill.names[i]}
				{bounds}
				frameOptions={{ equal: true, maxRatio: 1, minRatio: 0.6 }}
				ariaLabel="The {drill.points.length} points and the initial centroids {drill.initial
					.map((c, j) => `c${j + 1} ${pointText(c)}`)
					.join(', ')}"
				over={initialCrosses}
			/>
		</div>
	</div>

	<p class="rules">
		Euclidean distance d(x, c) = √((x<sub>1</sub> − c<sub>1</sub>)² + (x<sub>2</sub> − c<sub>2</sub
		>)²); no point is equally close to two centroids. A new centroid is the mean of its cluster’s
		points. SSE = Σ<sub>i</sub> Σ<sub>x ∈ C<sub>i</sub></sub> dist(c<sub>i</sub>, x)², each point’s
		squared distance to the new centroid of its cluster (the standard formula; the slide gives SSE
		in words). Centroid coordinates within {num(CENTROID_TOLERANCE)} and the SSE within {num(
			SSE_TOLERANCE
		)} count (decimals or fractions such as 11/3).
	</p>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<fieldset>
			<legend>1. Assign each point to its closest centroid</legend>
			<div class="points">
				{#each drill.points as p, i (i)}
					<div class={['point', { bad: badPoint(i) }]}>
						<span class="label" aria-hidden="true">{drill.names[i]} {pointText(p)}</span>
						<SegmentedControl
							label="Cluster of {drill.names[i]} {pointText(p)}"
							options={clusterOptions}
							bind:value={assignment[i]}
							size="sm"
							onchange={changed}
						/>
					</div>
				{/each}
			</div>
		</fieldset>

		<fieldset>
			<legend>2. Recompute the centroids (the mean of each cluster)</legend>
			<div class="centroids">
				{#each Array.from({ length: drill.k }, (_, j) => j) as j (j)}
					<div class="centroid-row">
						<span class="label mono">c<sub>{j + 1}</sub> = (</span>
						<TextField
							label="New centroid c{j + 1}, x"
							hideLabel
							placeholder="x"
							size="sm"
							mono
							inputmode="decimal"
							bind:value={centroids[2 * j]}
							aria-invalid={invalid(badCoord(2 * j))}
							oninput={changed}
						/>
						<span class="label mono">,</span>
						<TextField
							label="New centroid c{j + 1}, y"
							hideLabel
							placeholder="y"
							size="sm"
							mono
							inputmode="decimal"
							bind:value={centroids[2 * j + 1]}
							aria-invalid={invalid(badCoord(2 * j + 1))}
							oninput={changed}
						/>
						<span class="label mono">)</span>
					</div>
				{/each}
			</div>
		</fieldset>

		<fieldset>
			<legend>3. SSE of the new clusters</legend>
			<div class="single">
				<TextField
					label="SSE with the new centroids"
					hideLabel
					placeholder="SSE"
					size="sm"
					mono
					inputmode="decimal"
					bind:value={sse}
					aria-invalid={invalid(grade?.sse.status === 'wrong')}
					oninput={changed}
				/>
			</div>
		</fieldset>

		<fieldset>
			<legend>4. The next assignment step</legend>
			<SegmentedControl
				label="Assigned to the new centroids, does any point change cluster?"
				showLabel
				options={yesNo}
				bind:value={moves}
				size="sm"
				onchange={changed}
			/>
		</fieldset>

		<div class="buttons">
			<Button type="submit" variant="primary" size="sm">Check</Button>
			<Button size="sm" onclick={() => (revealed = !revealed)}>
				{revealed ? 'Hide answer' : 'Show answer'}
			</Button>
		</div>
	</form>

	<div aria-live="polite">
		{#if lines}
			<Callout {tone}>
				{#each lines as l, i (i)}<span class="line">{l.text}</span>{/each}
			</Callout>
		{/if}
	</div>

	{#if revealed}
		<div class="reveal">
			<h4>1. Assignment</h4>
			<p>
				Each point goes to the centroid at the smallest distance (marked). With whole-number
				coordinates, d² is a whole number, so comparing d² gives the same order.
				<CitationTag cite={{ deck: 'clustering', slide: 17 }} />
				<CitationTag cite={{ deck: 'clustering', slide: 23 }} />
			</p>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-wrap" role="region" tabindex="0" aria-label="Distances (scrolls)">
				<table>
					<caption class="visually-hidden">
						Distance from each point to each initial centroid, and the point’s cluster
					</caption>
					<thead>
						<tr>
							<th scope="col">Point</th>
							{#each drill.initial, j (j)}
								<th scope="col" class="n">d(·, c<sub>{j + 1}</sub>)</th>
							{/each}
							<th scope="col">Cluster</th>
						</tr>
					</thead>
					<tbody>
						{#each drill.points as p, i (i)}
							<tr>
								<th scope="row">{drill.names[i]} {pointText(p)}</th>
								{#each drill.squared[i] as s, j (j)}
									<td class={['n', { best: drill.assignment[i] === j }]}>
										{rootText(s)}{#if drill.assignment[i] === j}<span class="visually-hidden">
												(closest)</span
											>{/if}
									</td>
								{/each}
								<td class="strong">C{drill.assignment[i] + 1}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p>
				{#each drill.members as m, j (j)}
					<span class="nowrap"
						>C<sub>{j + 1}</sub> = &lbrace;{m.map((i) => drill.names[i]).join(', ')}&rbrace;</span
					>{j < drill.k - 1 ? '; ' : '.'}
				{/each}
			</p>

			<h4>2. New centroids</h4>
			<ul class="work">
				{#each drill.members, j (j)}
					<li class="mono">{centroidWork(drill, j)}</li>
				{/each}
			</ul>
			<p>
				Each centroid is the mean of its cluster’s points.
				<CitationTag cite={{ deck: 'clustering', slide: 14 }} />
			</p>
			<div class="plot reveal-plot">
				<ScatterPlot
					points={drill.points}
					style={(i) => ({
						color: clusterColor(drill.assignment[i]),
						shape: clusterShape(drill.assignment[i])
					})}
					tag={(i) => drill.names[i]}
					{bounds}
					frameOptions={{ equal: true, maxRatio: 1, minRatio: 0.6 }}
					ariaLabel="The clusters after the assignment step, each centroid’s move from its initial position (faded) to the cluster mean: {drill.centroids
						.map((_, j) => `c${j + 1} to ${centroidText(drill, j)}`)
						.join(', ')}"
					under={moveLines}
					over={newCrosses}
				/>
			</div>

			<h4>3. SSE</h4>
			<p>Each point’s squared distance to its new centroid, cluster by cluster:</p>
			{#each drill.members as m, j (j)}
				<ul class="work">
					{#each m as i (i)}
						<li>
							<span class="at">{drill.names[i]}:</span>
							<span class="mono">{errorWork(drill, i)}</span>
						</li>
					{/each}
				</ul>
				<p class="mono sum">{clusterSseWork(drill, j)}</p>
			{/each}
			<p class="mono strong">{sseWork(drill)}</p>
			<p>
				SSE adds up the squared errors of every point.
				<CitationTag cite={{ deck: 'clustering', slide: 25 }} />
			</p>

			<h4>4. The next assignment step</h4>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div
				class="table-wrap"
				role="region"
				tabindex="0"
				aria-label="Distances to the new centroids (scrolls)"
			>
				<table>
					<caption class="visually-hidden">
						Distance from each point to each new centroid, and the closest one
					</caption>
					<thead>
						<tr>
							<th scope="col">Point</th>
							{#each drill.centroids, j (j)}
								<th scope="col" class="n">d(·, c<sub>{j + 1}</sub>)</th>
							{/each}
							<th scope="col">Closest</th>
						</tr>
					</thead>
					<tbody>
						{#each drill.points, i (i)}
							{@const best = argmin(drill.nextDistances[i])}
							<tr class={{ moved: drill.moved.includes(i) }}>
								<th scope="row">{drill.names[i]}</th>
								{#each drill.nextDistances[i] as d, j (j)}
									<td class={['n', { best: best === j }]}>
										{d.toFixed(2)}{#if best === j}<span class="visually-hidden">
												(closest)</span
											>{/if}
									</td>
								{/each}
								<td class="strong">
									C{drill.next[i] + 1}{#if drill.moved.includes(i)}<span class="was">
											(was C{drill.assignment[i] + 1})</span
										>{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p>
				{#if drill.moved.length}
					Yes: {list(movedText)}
					{drill.moved.length === 1 ? 'changes' : 'change'} cluster, so the centroids move again. From
					these initial centroids k-means stops after {drill.iterations} iterations, when the centroids
					don’t change.
				{:else}
					No: every point stays in its cluster, so recomputing gives the same centroids and k-means
					stops after this second iteration (until the centroids don’t change).
				{/if}
				<CitationTag cite={{ deck: 'clustering', slide: 17 }} />
			</p>
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" {href}>
					Step through this run in the k-means <span class="last"
						>tool <Icon name="arrow-right" size={15} /></span
					>
				</a>
			{/if}
		</div>
	{/if}
</div>

<style>
	.drill {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
	}
	.prompt,
	.rules {
		margin: 0;
	}
	.rules {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.nowrap {
		white-space: nowrap;
	}
	.problem {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: var(--space-3) var(--space-5);
	}
	.plot {
		flex: 1 1 16rem;
		min-width: 0;
		max-width: 26rem;
	}
	.reveal .reveal-plot {
		flex: none;
		width: 100%;
		max-width: 26rem;
	}
	.seed {
		margin-left: 0.3em;
		color: var(--text-3);
		font-weight: 400;
	}
	.answers {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	fieldset {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
		margin: 0;
		padding: var(--space-2) var(--space-3) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	legend {
		padding: 0 var(--space-1);
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.points {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
		gap: var(--space-2);
		width: 100%;
	}
	.point {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		min-width: 0;
		padding: 4px 8px;
		border: 1px solid transparent;
		border-radius: var(--radius-sm);
	}
	.point.bad {
		border-color: var(--reject);
		background: var(--reject-soft);
	}
	.centroids {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}
	.centroid-row {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.centroid-row :global(.field) {
		width: 5.5rem;
	}
	.single :global(.field) {
		width: 8rem;
	}
	.label {
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.buttons {
		display: flex;
		gap: var(--space-2);
	}
	.line {
		display: block;
	}
	.reveal {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
		padding: var(--space-3) var(--space-4);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.reveal > :global(*) {
		max-width: 100%;
	}
	.reveal p {
		margin: 0;
	}
	.reveal h4 {
		margin: var(--space-2) 0 0;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.work {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding-left: var(--space-5);
	}
	.at {
		font-weight: 500;
		white-space: nowrap;
	}
	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-variant-ligatures: none;
		overflow-wrap: anywhere;
	}
	.sum {
		padding-left: var(--space-5);
	}
	.strong {
		font-weight: 700;
	}
	.was {
		color: var(--text-3);
		font-weight: 400;
	}
	.table-wrap {
		position: relative;
		max-width: 100%;
		overflow-x: auto;
	}
	.table-wrap:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	table {
		border-collapse: collapse;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 4px 10px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	tbody th {
		font-weight: 500;
	}
	th.n,
	td.n {
		text-align: right;
	}
	tbody td.n {
		font-family: var(--font-mono);
	}
	td.best {
		outline: 2px solid var(--active);
		outline-offset: -2px;
		background: var(--active-soft);
		font-weight: 700;
	}
	tr.moved > * {
		background: var(--info-soft);
	}
	@media (max-width: 480px) {
		th,
		td {
			padding: 4px 6px;
		}
	}
	.centroid .arm {
		fill: none;
		stroke: var(--c);
		stroke-width: 2.6;
		stroke-linecap: round;
	}
	.centroid .halo {
		fill: none;
		stroke: var(--surface);
		stroke-width: 5.5;
		stroke-linecap: round;
	}
	.centroid.faded {
		opacity: 0.4;
	}
	.centroid text {
		fill: var(--c);
		font-size: 11px;
		font-weight: 700;
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
		stroke-linejoin: round;
	}
	.move {
		stroke: var(--c);
		stroke-width: 1.6;
		stroke-dasharray: 4 3;
	}
	.tool-link {
		display: inline;
		font-weight: 500;
	}
	.tool-link .last {
		white-space: nowrap;
	}
	.tool-link :global(svg) {
		vertical-align: -2px;
	}
</style>
