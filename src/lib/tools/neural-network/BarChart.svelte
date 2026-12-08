<!--
@component
One bar per class around a zero line (slides 11 and 12): raw scores, which
can be negative, or probabilities. Bars take the categorical palette; the
highlighted class is outlined.
-->
<script lang="ts">
	import { formatNumber } from '$lib/theory/neural';
	import { bars, linearScale, niceTicks } from './chart';

	interface Props {
		title: string;
		names: readonly string[];
		values: readonly number[];
		/** Text above each bar. */
		labels: readonly string[];
		/** Fixed y range (probabilities: [0, 1]); otherwise from the values. */
		range?: [number, number];
		/** Class to outline (the correct class). */
		highlight?: number | null;
		ariaLabel: string;
	}

	let { title, names, values, labels, range, highlight = null, ariaLabel }: Props = $props();

	const H = 190;
	const M = { left: 34, right: 8, top: 18, bottom: 34 };
	const slot = $derived(Math.max(44, Math.min(90, 360 / Math.max(1, values.length))));
	const W = $derived(M.left + M.right + slot * values.length);
	const ticks = $derived(
		range
			? niceTicks(range[0], range[1], 4)
			: niceTicks(Math.min(0, ...values), Math.max(0, ...values), 4)
	);
	// Room under a negative bar for its label.
	const low = $derived(
		Math.min(...values) < 0 ? ticks[0] - 0.15 * (ticks[ticks.length - 1] - ticks[0]) : ticks[0]
	);
	const sy = $derived(linearScale(low, ticks[ticks.length - 1], H - M.bottom, M.top));
	const rects = $derived(bars(values, sy, M.left, slot));
	const short = (s: string) => (s.length > 9 ? `${s.slice(0, 8)}…` : s);
</script>

<figure class="chart">
	<figcaption>{title}</figcaption>
	<svg viewBox="0 0 {W} {H}" style="max-width: {W * 1.25}px" role="img" aria-label={ariaLabel}>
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
		{#each rects as r, i (i)}
			<rect
				class={['bar', { hl: highlight === i }]}
				x={r.x}
				y={r.y}
				width={r.width}
				height={r.height}
				style="fill: var(--tok-{i % 6})"
				rx="2"
			/>
			<text class="label" x={r.x + r.width / 2} y={r.labelY} text-anchor="middle">{labels[i]}</text>
			<text class="name" x={r.x + r.width / 2} y={H - M.bottom + 16} text-anchor="middle"
				>{short(names[i] ?? '')}</text
			>
		{/each}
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
		margin: 0 auto;
	}
	.grid {
		stroke: var(--border);
	}
	.grid.zero {
		stroke: var(--text-3);
	}
	.tick {
		fill: var(--text-3);
		font-size: 10px;
	}
	.bar {
		opacity: 0.9;
	}
	.bar.hl {
		stroke: var(--text);
		stroke-width: 2.5;
	}
	.label {
		fill: var(--text);
		font-family: var(--font-mono);
		font-size: 11px;
		font-weight: 600;
	}
	.name {
		fill: var(--text-2);
		font-size: 11px;
	}
</style>
