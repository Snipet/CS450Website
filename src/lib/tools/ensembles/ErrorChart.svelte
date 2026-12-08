<!--
@component
Ensemble error against base classifier error (Ensemble Methods, slide 7,
Figure 5.30): the solid curve for n independent classifiers with a dot every
0.05, the dashed diagonal for identical ones, and the current ε marked.
-->
<script lang="ts">
	import { ensembleError } from '$lib/theory/trees';
	import { polyline, scale } from '$lib/tools/decision-tree/plots';
	import { num } from './format';

	interface Props {
		n: number;
		eps: number;
	}

	let { n, eps }: Props = $props();

	const W = 440;
	const H = 300;
	const M = { left: 46, right: 14, top: 12, bottom: 42 };
	const sx = scale(0, 1, M.left, W - M.right);
	const sy = scale(0, 1, H - M.bottom, M.top);
	const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1];
	const curve = $derived(
		Array.from({ length: 101 }, (_, i) => ({ x: i / 100, y: ensembleError(n, i / 100) }))
	);
	const dots = $derived(
		Array.from({ length: 21 }, (_, i) => ({ x: i / 20, y: ensembleError(n, i / 20) }))
	);
	const current = $derived(ensembleError(n, eps));
</script>

<figure class="chart">
	<svg
		viewBox="0 0 {W} {H}"
		role="img"
		aria-label="Ensemble error against base classifier error for {n} classifiers: independent classifiers below the diagonal for ε below 0.5 and above it for ε above 0.5; at ε = {num(
			eps
		)} the ensemble error is {num(current)}."
	>
		<rect
			class="worse"
			x={sx(0.5)}
			y={M.top}
			width={sx(1) - sx(0.5)}
			height={H - M.bottom - M.top}
		/>
		<text class="note" x={sx(0.75)} y={M.top + 14} text-anchor="middle">ε > 0.5</text>
		{#each ticks as t (t)}
			<line class="grid" x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} />
			<text class="tick" x={M.left - 6} y={sy(t)} text-anchor="end" dominant-baseline="central"
				>{t}</text
			>
			<text class="tick" x={sx(t)} y={H - M.bottom + 15} text-anchor="middle">{t}</text>
		{/each}
		<line class="axis" x1={M.left} x2={W - M.right} y1={sy(0)} y2={sy(0)} />
		<line class="axis" x1={M.left} x2={M.left} y1={sy(0)} y2={sy(1)} />
		<text class="label" x={(M.left + W - M.right) / 2} y={H - 6} text-anchor="middle"
			>Base classifier error ε</text
		>
		<text
			class="label"
			transform="translate(13 {(M.top + H - M.bottom) / 2}) rotate(-90)"
			text-anchor="middle">Ensemble classifier error</text
		>
		<line class="diagonal" x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} />
		<polyline class="curve" points={polyline(curve, sx, sy)} />
		{#each dots as d (d.x)}
			<circle class="dot" cx={sx(d.x)} cy={sy(d.y)} r="2.6" />
		{/each}
		<line class="guide" x1={sx(eps)} x2={sx(eps)} y1={sy(0)} y2={sy(Math.max(eps, current))} />
		<circle class="mark identical" cx={sx(eps)} cy={sy(eps)} r="5" />
		<circle class="mark" cx={sx(eps)} cy={sy(current)} r="5.5" />
	</svg>
	<figcaption>
		<span class="key"><span class="swatch solid"></span>{n} independent classifiers</span>
		<span class="key"><span class="swatch dashed"></span>identical classifiers (error = ε)</span>
		<span class="key"><span class="swatch ring"></span>ε = {num(eps)}</span>
	</figcaption>
</figure>

<style>
	.chart {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		max-width: 520px;
		height: auto;
	}
	.worse {
		fill: var(--reject-soft);
		opacity: 0.6;
	}
	.note {
		fill: var(--reject);
		font-size: 11px;
		font-weight: 600;
	}
	.grid {
		stroke: var(--border);
	}
	.axis {
		stroke: var(--border-strong);
	}
	.tick,
	.label {
		fill: var(--text-2);
		font-family: var(--font-sans);
		font-size: 11px;
	}
	.label {
		font-size: 12px;
		font-weight: 600;
	}
	.diagonal {
		stroke: var(--text-3);
		stroke-width: 1.5;
		stroke-dasharray: 6 5;
	}
	.curve {
		fill: none;
		stroke: var(--tok-0);
		stroke-width: 2;
	}
	.dot {
		fill: var(--tok-0);
	}
	.guide {
		stroke: var(--active);
		stroke-dasharray: 3 3;
	}
	.mark {
		fill: none;
		stroke: var(--active);
		stroke-width: 2.5;
	}
	.mark.identical {
		stroke: var(--text-3);
		stroke-width: 2;
	}
	figcaption {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
	.swatch {
		display: inline-block;
		width: 18px;
		height: 0;
		border-top: 2px solid var(--tok-0);
	}
	.swatch.dashed {
		border-top: 2px dashed var(--text-3);
	}
	.swatch.ring {
		width: 10px;
		height: 10px;
		border: 2px solid var(--active);
		border-radius: 50%;
	}
</style>
