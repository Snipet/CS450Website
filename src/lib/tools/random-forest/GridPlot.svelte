<!--
@component
Decision regions on X1 and X2 from a vote grid: each cell in the color of
the winning class, fainter where the vote is close; the training points on
top (green triangles and orange circles, as in the decision tree tool).
-->
<script lang="ts">
	import { type Dataset, type VoteGrid, classTone } from '$lib/theory/trees';
	import { scale } from '$lib/tools/decision-tree/plots';

	interface Props {
		grid: VoteGrid;
		data: Pick<Dataset, 'classes' | 'training'>;
		/** Draw the training points. */
		points?: boolean;
		/** Pixel size of the square plot (viewBox). */
		size?: number;
		ariaLabel: string;
	}

	let { grid, data, points = true, size = 300, ariaLabel }: Props = $props();

	const sx = $derived(scale(grid.bounds.x0, grid.bounds.x1, 0, size));
	const sy = $derived(scale(grid.bounds.y0, grid.bounds.y1, size, 0));
	const cw = $derived(size / grid.cols);
	const ch = $derived(size / grid.rows);
	const tone = (label: string | null) => {
		const k = label === null ? -1 : data.classes.indexOf(label);
		return k < 0 ? 0 : classTone(k);
	};
	const r = $derived(Math.max(2, size / 90));
	/** Color strength (%) of a cell: 28% at a tied vote, 80% when every tree agrees. */
	const shade = (share: number) => Math.round(28 + 52 * Math.max(0, (share - 0.5) * 2));
</script>

<svg viewBox="0 0 {size} {size}" role="img" aria-label={ariaLabel}>
	{#each grid.labels as label, i (i)}
		<rect
			class="cell"
			style="--c: var(--tok-{tone(label)}); --o: {shade(grid.shares[i])}%"
			x={(i % grid.cols) * cw}
			y={Math.floor(i / grid.cols) * ch}
			width={cw + 0.5}
			height={ch + 0.5}
		/>
	{/each}
	{#if points}
		{#each data.training as e, i (i)}
			{@const x = sx(e.values[0] as number)}
			{@const y = sy(e.values[1] as number)}
			{#if e.label === data.classes[0]}
				<path
					class="pt"
					style="--c: var(--tok-{tone(e.label)})"
					d="M{x} {y - r * 1.2} l{r * 1.1} {r * 1.9} h{-r * 2.2} z"
				/>
			{:else}
				<circle class="pt" style="--c: var(--tok-{tone(e.label)})" cx={x} cy={y} r={r * 0.9} />
			{/if}
		{/each}
	{/if}
	<rect class="frame" x="0" y="0" width={size} height={size} />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		border-radius: var(--radius-sm);
	}
	.cell {
		fill: color-mix(in srgb, var(--c) var(--o), var(--surface));
		shape-rendering: crispEdges;
	}
	.pt {
		fill: var(--c);
		stroke: var(--surface);
		stroke-width: 0.8;
	}
	.frame {
		fill: none;
		stroke: var(--border-strong);
	}
</style>
