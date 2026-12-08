<!--
@component
The training points and the network's decision regions (x2 across, x1 up,
as on slide 5): each cell of a grid takes the color of the class the network
picks there, stronger where it is more sure. Points are dots in their class
color; points the network gets wrong get a dashed ring. The chosen example is
ringed.
-->
<script lang="ts">
	import { formatNumber, type DataPoint } from '$lib/theory/neural';
	import { linearScale, niceTicks } from './chart';
	import type { Bounds, GridCell } from './training';

	interface Props {
		points: readonly DataPoint[];
		cells: readonly GridCell[];
		grid: number;
		bounds: Bounds;
		wrong: readonly boolean[];
		classes: number;
		selected?: number | null;
		ariaLabel: string;
		onselect?: (index: number) => void;
	}

	let {
		points,
		cells,
		grid,
		bounds,
		wrong,
		classes,
		selected = null,
		ariaLabel,
		onselect
	}: Props = $props();

	const S = 300;
	const M = { left: 34, right: 8, top: 20, bottom: 32 };
	const plot = S - M.left - M.right;
	const H = M.top + plot + M.bottom;
	const sx = $derived(linearScale(bounds.x2[0], bounds.x2[1], M.left, M.left + plot));
	const sy = $derived(linearScale(bounds.x1[0], bounds.x1[1], M.top + plot, M.top));
	const cw = $derived(plot / grid);
	const ticks = $derived(
		niceTicks(bounds.x2[0], bounds.x2[1], 4).filter((t) => t >= bounds.x2[0] && t <= bounds.x2[1])
	);
	const r = $derived(points.length > 40 ? 4 : 7);
	/** The two-class palette: class 0 tok-0, class 1 tok-2 (more distinct than tok-1). */
	const color = (c: number) => `var(--tok-${classes === 2 ? (c === 0 ? 0 : 2) : c % 6})`;

	function nearest(event: MouseEvent): number | null {
		const svg = event.currentTarget as SVGSVGElement;
		const box = svg.getBoundingClientRect();
		const k = S / box.width; // the viewBox keeps its aspect ratio
		const px = (event.clientX - box.left) * k;
		const py = (event.clientY - box.top) * k;
		let best: number | null = null;
		let bestD = Infinity;
		points.forEach((p, i) => {
			const d = Math.hypot(sx(p.x[1]) - px, sy(p.x[0]) - py);
			if (d < bestD) {
				bestD = d;
				best = i;
			}
		});
		return bestD < 18 ? best : null;
	}
</script>

<!-- Clicking picks the nearest point as the example (the example field does the same by keyboard). -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<svg
	viewBox="0 0 {S} {H}"
	role="img"
	aria-label={ariaLabel}
	onclick={(e) => {
		const i = nearest(e);
		if (i !== null) onselect?.(i);
	}}
>
	{#each cells as c, i (i)}
		<rect
			x={sx(c.x2) - cw / 2}
			y={sy(c.x1) - cw / 2}
			width={cw + 0.5}
			height={cw + 0.5}
			style="fill: {color(c.label)}; fill-opacity: {0.08 +
				0.32 * Math.max(0, (c.p - 1 / classes) / (1 - 1 / classes))}"
		/>
	{/each}
	<rect class="frame" x={M.left} y={M.top} width={plot} height={plot} />
	{#each ticks as t (t)}
		<text class="tick" x={sx(t)} y={M.top + plot + 14} text-anchor="middle">{formatNumber(t)}</text>
		<text class="tick" x={M.left - 5} y={sy(t)} text-anchor="end" dominant-baseline="central"
			>{formatNumber(t)}</text
		>
	{/each}
	<text class="axis" x={M.left + plot} y={H - 3} text-anchor="end">x2 →</text>
	<text class="axis" x={M.left} y={13}>x1 ↑</text>
	{#each points as p, i (i)}
		{@const cx = sx(p.x[1])}
		{@const cy = sy(p.x[0])}
		{#if selected === i}
			<circle class="selected" {cx} {cy} r={r + 6} />
		{/if}
		<circle class="pt" {cx} {cy} {r} style="fill: {color(p.label)}" />
		{#if wrong[i]}
			<circle class="wrong" {cx} {cy} r={r + 2.5} />
		{/if}
	{/each}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		max-width: 340px;
		height: auto;
		margin: 0 auto;
		cursor: crosshair;
	}
	.frame {
		fill: none;
		stroke: var(--border-strong);
	}
	.tick,
	.axis {
		fill: var(--text-3);
		font-size: 10px;
		font-variant-numeric: tabular-nums;
	}
	.axis {
		fill: var(--text-2);
		font-style: italic;
		font-size: 12px;
	}
	.pt {
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.wrong {
		fill: none;
		stroke: var(--reject);
		stroke-width: 2;
		stroke-dasharray: 3 2;
	}
	.selected {
		fill: none;
		stroke: var(--active);
		stroke-width: 3;
	}
</style>
