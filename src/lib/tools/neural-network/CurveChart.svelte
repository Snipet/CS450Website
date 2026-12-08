<!--
@component
A line chart with a marked point: the cross-entropy curve −ln p (slide 13)
or the training loss per epoch (slide 14's "each step moves downhill").
-->
<script lang="ts">
	import { formatNumber } from '$lib/theory/neural';
	import { linearScale, niceTicks, polyline } from './chart';

	interface Props {
		points: readonly (readonly [number, number])[];
		x: [number, number];
		y: [number, number];
		xLabel: string;
		yLabel: string;
		marker?: { x: number; y: number } | null;
		xTicks?: readonly number[];
		ariaLabel: string;
		height?: number;
	}

	let {
		points,
		x,
		y,
		xLabel,
		yLabel,
		marker = null,
		xTicks,
		ariaLabel,
		height = 200
	}: Props = $props();

	const W = 380;
	const M = { left: 40, right: 16, top: 24, bottom: 36 };
	const sx = $derived(linearScale(x[0], x[1], M.left, W - M.right));
	const yTicks = $derived(
		niceTicks(y[0], y[1], 4).filter((t) => t >= y[0] - 1e-9 && t <= y[1] + 1e-9)
	);
	const sy = $derived(linearScale(y[0], y[1], height - M.bottom, M.top));
	const xs = $derived(xTicks ?? niceTicks(x[0], x[1], 5).filter((t) => t >= x[0] && t <= x[1]));
	const clampY = (v: number) => Math.min(y[1], Math.max(y[0], v));
	const path = $derived(polyline(points.map(([a, b]) => [sx(a), sy(clampY(b))])));
</script>

<svg viewBox="0 0 {W} {height}" style="max-width: {W * 1.25}px" role="img" aria-label={ariaLabel}>
	{#each yTicks as t (t)}
		<line class={['grid', { zero: t === 0 }]} x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} />
		<text class="tick" x={M.left - 5} y={sy(t)} text-anchor="end" dominant-baseline="central"
			>{formatNumber(t, 3)}</text
		>
	{/each}
	{#each xs as t, i (t)}
		<text
			class="tick"
			x={sx(t)}
			y={height - M.bottom + 14}
			text-anchor={i === xs.length - 1 && sx(t) > W - M.right - 12 ? 'end' : 'middle'}
			>{t >= 1000 ? t.toLocaleString('en-US') : formatNumber(t, 3)}</text
		>
	{/each}
	<text class="axis" x={(M.left + W - M.right) / 2} y={height - 4} text-anchor="middle"
		>{xLabel}</text
	>
	<text class="axis" x={4} y={12}>{yLabel}</text>
	<path class="line" d={path} />
	{#if marker}
		<line class="now" x1={sx(marker.x)} x2={sx(marker.x)} y1={M.top} y2={height - M.bottom} />
		<circle class="dot" cx={sx(marker.x)} cy={sy(clampY(marker.y))} r="5" />
	{/if}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0 auto;
	}
	.grid {
		stroke: var(--border);
	}
	.grid.zero {
		stroke: var(--border-strong);
	}
	.tick,
	.axis {
		fill: var(--text-3);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
	}
	.axis {
		fill: var(--text-2);
	}
	.line {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.now {
		stroke: var(--active);
		stroke-width: 1;
	}
	.dot {
		fill: var(--active);
		stroke: var(--surface);
		stroke-width: 2;
	}
</style>
