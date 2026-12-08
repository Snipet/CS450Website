<!--
@component
The loss curve loss = w² and the gradient-descent dots up to the current
step (slide 14's "Each step moves downhill"), with arrows from each dot to
the next. The w range grows to hold overshooting runs; dots beyond it are
left out and counted.
-->
<script lang="ts">
	import { formatNumber, type DescentPoint } from '$lib/theory/neural';
	import { linearScale, niceTicks, parabola, visible, wRange } from './plot';

	interface Props {
		points: readonly DescentPoint[];
		/** Steps shown: 0 … current. */
		current: number;
		ariaLabel: string;
	}

	let { points, current, ariaLabel }: Props = $props();

	const W = 420;
	const H = 280;
	const M = { left: 44, right: 14, top: 22, bottom: 40 };
	const uid = $props.id();
	const range = $derived(wRange(points));
	const top = $derived(range[1] * range[1]);
	const sx = $derived(linearScale(range[0], range[1], M.left, W - M.right));
	const sy = $derived(linearScale(0, top, H - M.bottom, M.top));
	const xTicks = $derived(
		niceTicks(range[0], range[1], 6).filter((t) => t >= range[0] && t <= range[1])
	);
	const yTicks = $derived(niceTicks(0, top, 5).filter((t) => t <= top + 1e-9));
	const curve = $derived(parabola(range, sx, sy));
	const shown = $derived(points.slice(0, current + 1));
	const hidden = $derived(shown.filter((p) => !visible(p, range)).length);
	const hops = $derived(
		shown.slice(1).flatMap((p, i) => {
			const a = shown[i];
			if (!visible(a, range) || !visible(p, range)) return [];
			return [{ key: i, x1: sx(a.w), y1: sy(a.loss), x2: sx(p.w), y2: sy(p.loss) }];
		})
	);
</script>

<svg viewBox="0 0 {W} {H}" role="img" aria-label={ariaLabel}>
	<defs>
		<marker
			id="gd-arrow-{uid}"
			viewBox="0 0 10 10"
			refX="9"
			refY="5"
			markerWidth="8"
			markerHeight="8"
			markerUnits="userSpaceOnUse"
			orient="auto-start-reverse"
		>
			<path d="M0 0 L10 5 L0 10 Z" class="head" />
		</marker>
	</defs>
	{#each yTicks as t (t)}
		<line class="grid" x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} />
		<text class="tick" x={M.left - 6} y={sy(t)} text-anchor="end" dominant-baseline="central"
			>{formatNumber(t, 2)}</text
		>
	{/each}
	{#each xTicks as t (t)}
		<line class={['grid', { zero: t === 0 }]} x1={sx(t)} x2={sx(t)} y1={M.top} y2={H - M.bottom} />
		<text class="tick" x={sx(t)} y={H - M.bottom + 15} text-anchor="middle"
			>{formatNumber(t, 2)}</text
		>
	{/each}
	<text class="axis" x={(M.left + W - M.right) / 2} y={H - 6} text-anchor="middle">weight w</text>
	<text class="axis" x={6} y={14}>loss</text>
	<path class="curve" d={curve} />
	{#each hops as h (h.key)}
		<line class="hop" x1={h.x1} y1={h.y1} x2={h.x2} y2={h.y2} marker-end="url(#gd-arrow-{uid})" />
	{/each}
	{#each shown as p, i (i)}
		{#if visible(p, range)}
			<circle
				class={['dot', { now: i === current }]}
				cx={sx(p.w)}
				cy={sy(p.loss)}
				r={i === current ? 7 : 5.5}
			/>
		{/if}
	{/each}
	{#if hidden}
		<text class="note" x={W - M.right} y={M.top + 12} text-anchor="end"
			>{hidden} dot{hidden === 1 ? '' : 's'} beyond the chart</text
		>
	{/if}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		max-width: 520px;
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
	.axis,
	.note {
		fill: var(--text-3);
		font-size: 13px;
		font-variant-numeric: tabular-nums;
	}
	.axis {
		fill: var(--text-2);
	}
	.note {
		fill: var(--reject);
	}
	.curve {
		fill: none;
		stroke: var(--info);
		stroke-width: 2.5;
	}
	.hop {
		stroke: var(--text-3);
		stroke-width: 1.25;
		stroke-dasharray: 3 3;
	}
	.head {
		fill: var(--text-3);
	}
	.dot {
		fill: var(--tok-2);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.dot.now {
		fill: var(--active);
		stroke: var(--text);
		stroke-width: 2;
	}
</style>
