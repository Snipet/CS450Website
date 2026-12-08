<!--
@component
Slide 13's 2-D embedding cartoon (invented coordinates): three clusters of
words. The selected word is ringed and joined to its two nearest neighbours.
Words are picked with the buttons under the plot.
-->
<script lang="ts">
	import {
		SLIDE_13_CLUSTERS,
		SLIDE_13_POINTS,
		SLIDE_13_RADII,
		fixed,
		nearest,
		type Cluster
	} from '$lib/theory/llm';

	interface Props {
		selected: string;
		onselect: (word: string) => void;
	}

	let { selected, onselect }: Props = $props();

	const W = 400;
	const H = 300;
	const PAD = 20;
	const x = (v: number) => PAD + (v / 10) * (W - 2 * PAD);
	const y = (v: number) => H - PAD - (v / 10) * (H - 2 * PAD);
	const sx = (W - 2 * PAD) / 10;
	const sy = (H - 2 * PAD) / 10;

	const TONE: Record<Cluster, number> = { Animals: 1, Cities: 3, Vehicles: 2 };
	const near = $derived(nearest(selected));
	const from = $derived(SLIDE_13_POINTS.find((p) => p.word === selected));
	const summary = $derived(
		`2-D cartoon of word vectors with invented coordinates. Animals: cat, dog, horse; cities: Paris, Rome, London; vehicles: bus, truck, car. Selected: ${selected}; nearest: ${near
			.slice(0, 2)
			.map((n) => `${n.point.word} (${fixed(n.distance, 2)})`)
			.join(', ')}.`
	);
</script>

<div class="embedding">
	<svg viewBox="0 0 {W} {H}" role="img" aria-label={summary}>
		<rect x="0.5" y="0.5" width={W - 1} height={H - 1} rx="6" class="frame" />
		{#each SLIDE_13_CLUSTERS as c (c.cluster)}
			<ellipse
				cx={x(c.cx)}
				cy={y(c.cy)}
				rx={SLIDE_13_RADII.rx * sx}
				ry={SLIDE_13_RADII.ry * sy}
				class="cluster"
				style="--c: var(--tok-{TONE[c.cluster]}); --cs: var(--tok-{TONE[c.cluster]}-soft);"
			/>
		{/each}
		{#if from}
			{#each near.slice(0, 2) as n (n.point.word)}
				<line x1={x(from.x)} y1={y(from.y)} x2={x(n.point.x)} y2={y(n.point.y)} class="link" />
			{/each}
		{/if}
		{#each SLIDE_13_POINTS as p (p.word)}
			<g style="--c: var(--tok-{TONE[p.cluster]});">
				{#if p.word === selected}<circle cx={x(p.x)} cy={y(p.y)} r="10" class="ring" />{/if}
				<circle cx={x(p.x)} cy={y(p.y)} r="5" class="dot" />
				<text x={x(p.x) + 9} y={y(p.y)} dominant-baseline="middle" class="label">{p.word}</text>
			</g>
		{/each}
	</svg>
	<ul class="legend" aria-label="Clusters">
		{#each SLIDE_13_CLUSTERS as c (c.cluster)}
			<li style="--c: var(--tok-{TONE[c.cluster]}); --cs: var(--tok-{TONE[c.cluster]}-soft);">
				<span class="swatch" aria-hidden="true"></span>{c.cluster}
			</li>
		{/each}
		<li class="note">(invented coordinates)</li>
	</ul>
	<div class="words" role="group" aria-label="Pick a word">
		{#each SLIDE_13_POINTS as p (p.word)}
			<button
				type="button"
				class="word"
				aria-pressed={p.word === selected}
				style="--c: var(--tok-{TONE[p.cluster]}); --cs: var(--tok-{TONE[p.cluster]}-soft);"
				onclick={() => onselect(p.word)}>{p.word}</button
			>
		{/each}
	</div>
</div>

<style>
	.embedding {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		max-width: 460px;
		height: auto;
	}
	.frame {
		fill: var(--surface);
		stroke: var(--border-strong);
	}
	.cluster {
		fill: var(--cs);
		stroke: var(--c);
		stroke-width: 1.5;
		fill-opacity: 0.7;
	}
	.link {
		stroke: var(--active);
		stroke-width: 2;
		stroke-dasharray: 4 3;
	}
	.dot {
		fill: var(--c);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.ring {
		fill: none;
		stroke: var(--active);
		stroke-width: 2.5;
	}
	.label {
		fill: var(--text);
		font-size: 13px;
		/* A halo keeps a label readable where a neighbour line crosses it. */
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
		stroke-linejoin: round;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.swatch {
		width: 14px;
		height: 10px;
		border: 1.5px solid var(--c);
		border-radius: 50%;
		background: var(--cs);
	}
	.legend .note {
		color: var(--text-3);
	}
	.words {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1);
	}
	.word {
		padding: 2px 10px;
		border: 1px solid var(--c);
		border-radius: 999px;
		background: var(--surface);
		color: var(--text);
		font-size: var(--text-sm);
		cursor: pointer;
	}
	.word[aria-pressed='true'] {
		background: var(--cs);
		font-weight: 700;
		box-shadow: inset 0 0 0 1px var(--c);
	}
</style>
