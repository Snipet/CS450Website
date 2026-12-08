<!--
@component
The dendrogram of an agglomerative run (Clustering, slides 31, 33, 42):
leaves in the run's order, each merge at its height. Merges after the
current step are faint; the current merge is highlighted. A dashed line
marks the cut into k clusters, whose clusters color the leaf markers.
-->
<script lang="ts">
	import { fixed } from '$lib/tools/k-means/format';
	import { clusterColor, clusterShape, markerPath, tickText, ticks } from '$lib/tools/k-means/plot';
	import type { DendrogramLayout } from './dendrogram';

	interface Props {
		layout: DendrogramLayout;
		/** Leaf names by point index. */
		names: readonly string[];
		/** Merges completed (they are drawn solid). */
		done: number;
		/** The merge of the current step, highlighted. */
		current: number | null;
		/** Height of the cut line, or null. */
		cut: number | null;
		/** Cluster of each point after the cut. */
		cutClusters: readonly number[];
		k: number;
		digits: number;
		ariaLabel: string;
	}

	let { layout, names, done, current, cut, cutClusters, k, digits, ariaLabel }: Props = $props();

	let measured = $state(0);
	const n = $derived(layout.slot.length);
	const M = { left: 50, right: 14, top: 18, bottom: 46 };
	const minSlot = 24;
	const width = $derived(Math.max(260, measured || 520, M.left + M.right + n * minSlot));
	const H = 260;
	const top = $derived(Math.max(layout.top, cut ?? 0) * 1.08 || 1);
	const yTicks = $derived(ticks(0, top, 4).filter((t) => t <= top));
	const slotW = $derived((width - M.left - M.right) / Math.max(1, n));
	const sx = (slot: number) => M.left + (slot + 0.5) * slotW;
	const sy = (h: number) => M.top + (H - M.top - M.bottom) * (1 - h / top);
	const leafOf = $derived(layout.slot.map((s, p) => ({ p, s })).sort((a, b) => a.s - b.s));
</script>

<div class="dendro" bind:clientWidth={measured}>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="scroll" tabindex="0" role="region" aria-label="Dendrogram">
		<svg viewBox="0 0 {width} {H}" {width} height={H} role="img" aria-label={ariaLabel}>
			<line class="axis" x1={M.left} x2={M.left} y1={M.top} y2={H - M.bottom} />
			{#each yTicks as t (t)}
				<line class="grid" x1={M.left} x2={width - M.right} y1={sy(t)} y2={sy(t)} />
				<text class="tick" x={M.left - 6} y={sy(t)} text-anchor="end" dominant-baseline="central"
					>{tickText(t, yTicks)}</text
				>
			{/each}
			<text
				class="axis-label"
				transform="translate(12 {(M.top + H - M.bottom) / 2}) rotate(-90)"
				text-anchor="middle">Merge height</text
			>
			{#each layout.links as l (l.merge)}
				{@const state = l.merge === current ? 'cur' : l.merge < done ? 'done' : 'later'}
				<path class="link {state}" d="M{sx(l.xl)} {sy(l.hl)}V{sy(l.h)}H{sx(l.xr)}V{sy(l.hr)}">
					<title>Merge {l.merge + 1} at {fixed(l.h, digits)}</title>
				</path>
				{#if state === 'cur'}
					<text class="h-label {state}" x={sx(l.x)} y={sy(l.h) - 4} text-anchor="middle"
						>{fixed(l.h, digits)}</text
					>
				{/if}
			{/each}
			{#if cut !== null}
				<line class="cut" x1={M.left} x2={width - M.right} y1={sy(cut)} y2={sy(cut)} />
				<text class="cut-label" x={width - M.right - 2} y={sy(cut) - 5} text-anchor="end"
					>cut: k = {k}</text
				>
			{/if}
			{#each leafOf as { p, s } (p)}
				{@const c = cutClusters[p] ?? 0}
				<path
					class="leaf"
					style="fill: {clusterColor(c)}"
					d={markerPath(clusterShape(c), sx(s), H - M.bottom + 8, 4)}
				/>
				<text
					class="leaf-label"
					x={sx(s)}
					y={H - M.bottom + 26}
					text-anchor="middle"
					transform={names[p].length > 3 ? `rotate(-35 ${sx(s)} ${H - M.bottom + 26})` : undefined}
					>{names[p]}</text
				>
			{/each}
		</svg>
	</div>
</div>

<style>
	.dendro {
		width: 100%;
		min-width: 0;
	}
	.scroll {
		/* Contains visually hidden text, which is absolutely positioned. */
		position: relative;
		max-width: 100%;
		overflow-x: auto;
	}
	svg {
		display: block;
	}
	.axis {
		stroke: var(--border-strong);
	}
	.grid {
		stroke: var(--border);
	}
	.tick {
		fill: var(--text-3);
		font-size: 11px;
		font-variant-numeric: tabular-nums;
	}
	.axis-label {
		fill: var(--text-2);
		font-size: 12px;
		font-weight: 500;
	}
	.link {
		fill: none;
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.link.done {
		stroke: var(--explored);
	}
	.link.cur {
		stroke: var(--active);
		stroke-width: 3;
	}
	.link.later {
		stroke: var(--border-strong);
		stroke-dasharray: 3 3;
		stroke-width: 1.2;
	}
	.h-label {
		fill: var(--text-2);
		font-size: 10px;
		font-variant-numeric: tabular-nums;
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
	}
	.h-label.cur {
		fill: var(--active);
		font-weight: 700;
	}
	.cut {
		stroke: var(--reject);
		stroke-width: 1.5;
		stroke-dasharray: 6 4;
	}
	.cut-label {
		fill: var(--reject);
		font-size: 11px;
		font-weight: 600;
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
	}
	.leaf {
		stroke: var(--surface);
		stroke-width: 0.8;
	}
	.leaf-label {
		fill: var(--text);
		font-size: 11px;
		font-family: var(--font-mono);
	}
</style>
