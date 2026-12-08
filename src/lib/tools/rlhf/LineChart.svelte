<!--
@component
A small line chart drawn from data (the PPO clip plots of slide 42 and the illustrative
over-optimization curves of slide 47): axes with ticks, one or more series, shaded x
ranges, and a marked point.
-->
<script lang="ts">
	import { formatNumber } from './format';
	import { linePath, linear, ticks } from './view';

	interface Series {
		id: string;
		label: string;
		points: readonly [number, number][];
		/** A color token name, e.g. 'accent', 'reject', 'accept'. */
		tone: string;
		dashed?: boolean;
	}

	interface Props {
		series: readonly Series[];
		x: { domain: [number, number]; step: number; label: string };
		y: { domain: [number, number]; step: number; label: string };
		/** Shaded x ranges (e.g. where the objective is flat). */
		bands?: readonly { from: number; to: number; label: string }[];
		marker?: { x: number; y: number; tone: string } | null;
		/** Hide tick numbers (for the illustrative chart). */
		bareTicks?: boolean;
		ariaLabel: string;
		legend?: boolean;
	}

	let {
		series,
		x,
		y,
		bands = [],
		marker = null,
		bareTicks = false,
		ariaLabel,
		legend = true
	}: Props = $props();

	const W = 320;
	const H = 200;
	const M = { top: 12, right: 12, bottom: 38, left: 46 };
	const sx = $derived(linear(x.domain, [M.left, W - M.right]));
	const sy = $derived(linear(y.domain, [H - M.bottom, M.top]));
	const xt = $derived(ticks(x.domain[0], x.domain[1], x.step));
	const yt = $derived(ticks(y.domain[0], y.domain[1], y.step));
</script>

<figure class="chart">
	<svg viewBox="0 0 {W} {H}" role="img" aria-label={ariaLabel}>
		{#each bands as band (band.from)}
			<rect
				x={sx(band.from)}
				y={M.top}
				width={Math.max(0, sx(band.to) - sx(band.from))}
				height={H - M.top - M.bottom}
				class="band"
			/>
		{/each}
		{#each yt as t (t)}
			<line x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} class={t === 0 ? 'zero' : 'grid'} />
			{#if !bareTicks}<text x={M.left - 6} y={sy(t)} class="ytick">{formatNumber(t, 2)}</text>{/if}
		{/each}
		{#each xt as t (t)}
			<line x1={sx(t)} x2={sx(t)} y1={H - M.bottom} y2={H - M.bottom + 4} class="axis" />
			{#if !bareTicks}<text x={sx(t)} y={H - M.bottom + 14} class="xtick">{formatNumber(t, 2)}</text
				>{/if}
		{/each}
		<line x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} class="axis" />
		<line x1={M.left} x2={M.left} y1={M.top} y2={H - M.bottom} class="axis" />
		{#each series as s (s.id)}
			<path
				d={linePath(s.points.map(([px, py]) => [sx(px), sy(py)]))}
				class={['line', { dashed: s.dashed }]}
				style="stroke: var(--{s.tone})"
			/>
		{/each}
		{#if marker}
			<circle
				cx={sx(marker.x)}
				cy={sy(marker.y)}
				r="5"
				class="marker"
				style="fill: var(--{marker.tone})"
			/>
		{/if}
		<text x={(M.left + W - M.right) / 2} y={H - 6} class="xlabel">{x.label}</text>
		<text
			x="12"
			y={(M.top + H - M.bottom) / 2}
			class="ylabel"
			transform="rotate(-90 12 {(M.top + H - M.bottom) / 2})">{y.label}</text
		>
	</svg>
	{#if legend && (series.length > 1 || bands.length)}
		<figcaption class="legend">
			{#each series as s (s.id)}
				<span
					><i class={{ dashed: s.dashed }} style="background: var(--{s.tone})"></i>{s.label}</span
				>
			{/each}
			{#each bands.slice(0, 1) as band (band.from)}
				<span><i class="band-key"></i>{band.label}</span>
			{/each}
		</figcaption>
	{/if}
</figure>

<style>
	.chart {
		margin: 0;
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		max-width: 480px;
		height: auto;
	}
	.grid {
		stroke: var(--border);
		stroke-width: 1;
	}
	.zero {
		stroke: var(--border-strong);
		stroke-width: 1;
	}
	.axis {
		stroke: var(--text-3);
		stroke-width: 1;
	}
	.band {
		fill: var(--surface-3);
		opacity: 0.8;
	}
	.line {
		fill: none;
		stroke-width: 2.5;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
	.line.dashed {
		stroke-dasharray: 6 4;
	}
	.marker {
		stroke: var(--surface);
		stroke-width: 2;
	}
	text {
		fill: var(--text-2);
		font-size: 10px;
	}
	.ytick {
		text-anchor: end;
		dominant-baseline: middle;
	}
	.xtick {
		text-anchor: middle;
	}
	.xlabel,
	.ylabel {
		fill: var(--text-2);
		font-size: 10.5px;
		font-weight: 600;
		text-anchor: middle;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		margin-top: var(--space-1);
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.legend i {
		display: inline-block;
		width: 16px;
		height: 3px;
		border-radius: 2px;
	}
	.legend i.band-key {
		height: 10px;
		background: var(--surface-3);
	}
</style>
