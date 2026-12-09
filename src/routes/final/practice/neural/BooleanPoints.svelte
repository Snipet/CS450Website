<!--
@component
The four Boolean inputs on the axes of Neural Networks slide 5 (x₂ across,
x₁ up), each drawn as a filled dot (output 1) or an open dot (output 0), with
no line: the question view of the neuron tool's LinePlot.
-->
<script lang="ts">
	import { BOOLEAN_INPUTS } from '$lib/theory/neural';

	interface Props {
		/** Outputs for (0, 0), (0, 1), (1, 0), (1, 1). */
		table: string;
		label: string;
	}

	let { table, label }: Props = $props();

	const SIZE = 220;
	const M = { left: 30, right: 12, top: 12, bottom: 30 };
	const MIN = -0.5;
	const SPAN = 2;
	const plotW = SIZE - M.left - M.right;
	const plotH = SIZE - M.top - M.bottom;
	const sx = (x2: number) => M.left + ((x2 - MIN) / SPAN) * plotW;
	const sy = (x1: number) => M.top + (1 - (x1 - MIN) / SPAN) * plotH;
</script>

<svg class="plot" viewBox="0 0 {SIZE} {SIZE}" role="img" aria-label={label}>
	<rect class="frame" x={M.left} y={M.top} width={plotW} height={plotH} />
	<line class="axis" x1={M.left} x2={M.left + plotW} y1={sy(0)} y2={sy(0)} />
	<line class="axis" x1={sx(0)} x2={sx(0)} y1={M.top} y2={M.top + plotH} />
	{#each [0, 1] as t (t)}
		<line class="axis" x1={sx(t)} x2={sx(t)} y1={sy(0)} y2={sy(0) + 5} />
		<text class="tick" x={sx(t)} y={M.top + plotH + 14} text-anchor="middle">{t}</text>
		<line class="axis" x1={sx(0) - 5} x2={sx(0)} y1={sy(t)} y2={sy(t)} />
		<text class="tick" x={M.left - 8} y={sy(t)} text-anchor="end" dominant-baseline="central"
			>{t}</text
		>
	{/each}
	<text class="tick name" x={M.left + plotW - 4} y={sy(0) + 16} text-anchor="end">x₂</text>
	<text class="tick name" x={sx(0) - 8} y={M.top + 12} text-anchor="end">x₁</text>
	{#each BOOLEAN_INPUTS as p, i (i)}
		<circle class={['dot', table[i] === '1' ? 'one' : 'zero']} cx={sx(p[1])} cy={sy(p[0])} r="9" />
	{/each}
</svg>

<style>
	.plot {
		display: block;
		width: 100%;
		max-width: 220px;
		height: auto;
	}
	.frame {
		fill: var(--surface);
		stroke: var(--border);
	}
	.axis {
		stroke: var(--text-3);
	}
	.tick {
		fill: var(--text-2);
		font-family: var(--font-mono);
		font-size: 12px;
	}
	.name {
		font-style: italic;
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
</style>
