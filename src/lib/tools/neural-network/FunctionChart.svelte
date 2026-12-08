<!--
@component
One activation function on z from −6 to 6 (slide 8): the function as a solid
line, its slope dashed, and a marker at the chosen z.
-->
<script lang="ts">
	import { activate, formatNumber, slope, type ActivationId } from '$lib/theory/neural';
	import { functionPath, linearScale } from './chart';

	interface Props {
		id: ActivationId;
		title: string;
		y: [number, number];
		ticks: readonly number[];
		jumps?: readonly number[];
		z: number;
		ariaLabel: string;
	}

	let { id, title, y, ticks, jumps = [], z, ariaLabel }: Props = $props();

	const W = 260;
	const H = 170;
	const M = { left: 30, right: 10, top: 10, bottom: 24 };
	const sx = linearScale(-6, 6, M.left, W - M.right);
	const sy = $derived(linearScale(y[0], y[1], H - M.bottom, M.top));
	const fPath = $derived(
		functionPath((v) => activate(id, v), -6, 6, sx, sy, {
			jumps,
			yMin: y[0],
			yMax: y[1],
			samples: 160
		})
	);
	const sPath = $derived(
		functionPath((v) => slope(id, v), -6, 6, sx, sy, {
			jumps: id === 'relu' ? [0] : [],
			yMin: y[0],
			yMax: y[1],
			samples: 160
		})
	);
	const fz = $derived(activate(id, z));
	const sz = $derived(slope(id, z));
</script>

<figure class="chart">
	<figcaption>{title}</figcaption>
	<svg viewBox="0 0 {W} {H}" role="img" aria-label={ariaLabel}>
		{#each ticks as t (t)}
			<line
				class={['grid', { zero: t === 0 }]}
				x1={M.left}
				x2={W - M.right}
				y1={sy(t)}
				y2={sy(t)}
			/>
			<text class="tick" x={M.left - 5} y={sy(t)} text-anchor="end" dominant-baseline="central"
				>{formatNumber(t)}</text
			>
		{/each}
		{#each [-6, -3, 0, 3, 6] as t (t)}
			<line
				class={['grid', 'v', { zero: t === 0 }]}
				x1={sx(t)}
				x2={sx(t)}
				y1={M.top}
				y2={H - M.bottom}
			/>
			<text class="tick" x={sx(t)} y={H - M.bottom + 14} text-anchor="middle"
				>{formatNumber(t)}</text
			>
		{/each}
		<path class="slope" d={sPath} />
		<path class="fn" d={fPath} />
		<line class="marker" x1={sx(z)} x2={sx(z)} y1={M.top} y2={H - M.bottom} />
		<circle class="dot" cx={sx(z)} cy={sy(Math.min(y[1], Math.max(y[0], fz)))} r="4.5" />
		<circle class="dot slope-dot" cx={sx(z)} cy={sy(Math.min(y[1], Math.max(y[0], sz)))} r="3.5" />
	</svg>
</figure>

<style>
	.chart {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		margin: 0;
		min-width: 0;
	}
	figcaption {
		font-size: var(--text-sm);
		font-weight: 600;
		text-align: center;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.grid {
		stroke: var(--border);
	}
	.grid.zero {
		stroke: var(--border-strong);
	}
	.tick {
		fill: var(--text-3);
		font-size: 10px;
		font-variant-numeric: tabular-nums;
	}
	.fn {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
	.slope {
		fill: none;
		stroke: var(--tok-2);
		stroke-width: 1.75;
		stroke-dasharray: 5 3;
	}
	.marker {
		stroke: var(--active);
		stroke-width: 1;
	}
	.dot {
		fill: var(--accent);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.slope-dot {
		fill: var(--tok-2);
	}
</style>
