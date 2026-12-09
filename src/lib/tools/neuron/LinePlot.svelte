<!--
@component
The four Boolean points on the axes of slide 5 (x2 across, x1 up; a filled
dot is output 1, an open dot output 0), the line w1·x1 + w2·x2 + b = 0, and
the side where sgn(w·x + b) = +1 shaded. Each point is ringed green when the
neuron gets it right and red (with a cross) when it gets it wrong. Clicking a
point flips its output (the truth table next to the plot does the same by
keyboard).
-->
<script lang="ts">
	import { BOOLEAN_INPUTS, booleanExamples, checkPoints } from '$lib/theory/neural';
	import { PLOT_MAX, PLOT_MIN, lineSegment, positiveRegion, type Pt } from './view';

	interface Props {
		table: string;
		w1: number;
		w2: number;
		b: number;
		/** Example to ring as the current one (perceptron step). */
		current?: number | null;
		label: string;
		ontoggle?: (index: number) => void;
	}

	let { table, w1, w2, b, current = null, label, ontoggle }: Props = $props();

	const SIZE = 300;
	const M = { left: 34, right: 14, top: 14, bottom: 34 };
	const span = PLOT_MAX - PLOT_MIN;
	const plotW = SIZE - M.left - M.right;
	const plotH = SIZE - M.top - M.bottom;
	/** Screen x of an x2 value and screen y of an x1 value. */
	const sx = (x2: number) => M.left + ((x2 - PLOT_MIN) / span) * plotW;
	const sy = (x1: number) => M.top + (1 - (x1 - PLOT_MIN) / span) * plotH;
	const screen = (p: Pt) => `${sx(p[1]).toFixed(1)},${sy(p[0]).toFixed(1)}`;

	const region = $derived(positiveRegion(w1, w2, b));
	const segment = $derived(lineSegment(w1, w2, b));
	const checks = $derived(checkPoints(booleanExamples(table), [w1, w2], b));
</script>

<svg class="plot" viewBox="0 0 {SIZE} {SIZE}" role="img" aria-label={label}>
	<rect class="frame" x={M.left} y={M.top} width={plotW} height={plotH} />
	{#if region.length > 2}
		<polygon class="region" points={region.map(screen).join(' ')} />
	{/if}
	<!-- Axes through 0, ticks at 0 and 1 (slide 5) -->
	<line class="axis" x1={M.left} x2={M.left + plotW} y1={sy(0)} y2={sy(0)} />
	<line class="axis" x1={sx(0)} x2={sx(0)} y1={M.top} y2={M.top + plotH} />
	{#each [0, 1] as t (t)}
		<line class="tick" x1={sx(t)} x2={sx(t)} y1={sy(0)} y2={sy(0) + 5} />
		<text class="tick-label" x={sx(t)} y={M.top + plotH + 14} text-anchor="middle">{t}</text>
		<line class="tick" x1={sx(0) - 5} x2={sx(0)} y1={sy(t)} y2={sy(t)} />
		<text class="tick-label" x={M.left - 8} y={sy(t)} text-anchor="end" dominant-baseline="central"
			>{t}</text
		>
	{/each}
	<text class="axis-label" x={M.left + plotW - 4} y={sy(0) + 16} text-anchor="end">x₂</text>
	<text class="axis-label" x={sx(0) - 8} y={M.top + 12} text-anchor="end">x₁</text>
	{#if segment}
		<line
			class="line"
			x1={sx(segment[0][1])}
			y1={sy(segment[0][0])}
			x2={sx(segment[1][1])}
			y2={sy(segment[1][0])}
		/>
	{/if}
	{#each BOOLEAN_INPUTS as p, i (i)}
		{@const cx = sx(p[1])}
		{@const cy = sy(p[0])}
		{@const ok = checks[i].correct}
		<!-- Pointer shortcut; the truth table offers the same toggle by keyboard. -->
		<g class={['pt', { clickable: !!ontoggle }]} onclick={() => ontoggle?.(i)} aria-hidden="true">
			{#if current === i}
				<circle class="current" {cx} {cy} r="19" />
			{/if}
			<circle class={['ring', ok ? 'right' : 'wrong']} {cx} {cy} r="14" />
			<circle class={['dot', table[i] === '1' ? 'one' : 'zero']} {cx} {cy} r="8" />
			{#if !ok}
				<path class="cross" d="M{cx + 12} {cy - 20} l8 8 m0 -8 l-8 8" />
			{/if}
			<circle class="hit" {cx} {cy} r="20" />
		</g>
	{/each}
</svg>

<style>
	.plot {
		display: block;
		width: 100%;
		max-width: 320px;
		height: auto;
		touch-action: manipulation;
	}
	.frame {
		fill: var(--surface);
		stroke: var(--border);
	}
	.region {
		fill: var(--accent-soft);
		stroke: none;
	}
	.axis {
		stroke: var(--text-3);
		stroke-width: 1;
	}
	.tick {
		stroke: var(--text-3);
	}
	.axis-label {
		font-style: italic;
	}
	.tick-label,
	.axis-label {
		fill: var(--text-2);
		font-size: 12px;
		font-family: var(--font-mono);
	}
	.line {
		stroke: var(--accent);
		stroke-width: 2.5;
		stroke-linecap: round;
	}
	.ring {
		fill: none;
		stroke-width: 2.5;
	}
	.ring.right {
		stroke: var(--accept);
	}
	.ring.wrong {
		stroke: var(--reject);
		stroke-dasharray: 4 3;
	}
	.dot {
		stroke: var(--text);
		stroke-width: 2;
	}
	.dot.one {
		fill: var(--text);
	}
	.dot.zero {
		fill: var(--surface);
	}
	.cross {
		stroke: var(--reject);
		stroke-width: 2.5;
		stroke-linecap: round;
		fill: none;
	}
	.current {
		fill: var(--active-soft);
		stroke: var(--active);
		stroke-width: 2.5;
	}
	.hit {
		fill: transparent;
	}
	.pt.clickable {
		cursor: pointer;
	}
</style>
