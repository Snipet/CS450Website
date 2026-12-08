<!--
@component
The cross-entropy loss −ln(p) against the probability p given to the true
next token, with the slide 30 rows marked and the current p highlighted.
-->
<script lang="ts">
	import { crossEntropy, fixed } from '$lib/theory/llm';

	interface Props {
		/** The current probability. */
		p: number;
		/** Probabilities to mark (slide 30). */
		marks: readonly number[];
	}

	let { p, marks }: Props = $props();

	const HEIGHT = 170;
	const M = { top: 12, right: 16, bottom: 30, left: 34 };
	const Y_MAX = 5;
	const P_MIN = 0.007;

	let width = $state(420);
	const plotW = $derived(Math.max(10, width - M.left - M.right));
	const plotH = HEIGHT - M.top - M.bottom;
	const x = (v: number) => M.left + v * plotW;
	const y = (v: number) => M.top + plotH - (Math.min(v, Y_MAX) / Y_MAX) * plotH;

	const path = $derived.by(() => {
		const pts: string[] = [];
		const n = 120;
		for (let i = 0; i <= n; i++) {
			// Denser near 0, where the curve is steep.
			const v = P_MIN + (1 - P_MIN) * (i / n) ** 2;
			pts.push(`${i === 0 ? 'M' : 'L'}${x(v).toFixed(1)},${y(crossEntropy(v)).toFixed(1)}`);
		}
		return pts.join(' ');
	});

	const yTicks = [0, 1, 2, 3, 4, 5];
	const xTicks = [0, 0.25, 0.5, 0.75, 1];
	const loss = $derived(crossEntropy(p));
	const summary = $derived(
		`The loss −ln(p) falls from about 5 at p = ${P_MIN} to 0 at p = 1. Marked: ${marks
			.map((m) => `p = ${m}, loss ${fixed(crossEntropy(m), 2)}`)
			.join('; ')}. Current: p = ${fixed(p, 3)}, loss ${fixed(loss, 2)}.`
	);
</script>

<div class="plot" bind:clientWidth={width}>
	<svg {width} height={HEIGHT} role="img" aria-label={summary}>
		{#each yTicks as t (t)}
			<line class="grid" x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} />
			<text class="tick" x={M.left - 6} y={y(t)} text-anchor="end" dominant-baseline="middle"
				>{t}</text
			>
		{/each}
		{#each xTicks as t (t)}
			<text class="tick" x={x(t)} y={HEIGHT - M.bottom + 16} text-anchor="middle">{t}</text>
		{/each}
		<text class="axis" x={width - M.right} y={HEIGHT - 2} text-anchor="end"
			>p given to the true next token</text
		>
		<!-- Right of the curve's steep start and the p = 0.01 mark. -->
		<text class="axis" x={M.left + 16} y={M.top + 2} dominant-baseline="hanging">−ln(p)</text>
		<path d={path} class="curve" />
		{#each marks as m (m)}
			<circle class="mark" cx={x(m)} cy={y(crossEntropy(m))} r="4" />
		{/each}
		<line class="guide" x1={x(p)} x2={x(p)} y1={y(loss)} y2={M.top + plotH} />
		<circle class="current" cx={x(p)} cy={y(loss)} r="5.5" />
	</svg>
</div>

<style>
	.plot {
		width: 100%;
		min-width: 0;
	}
	svg {
		display: block;
		overflow: visible;
	}
	.grid {
		stroke: var(--border);
	}
	.tick,
	.axis {
		fill: var(--text-3);
		font-size: 11px;
	}
	.curve {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2;
	}
	.mark {
		fill: var(--surface);
		stroke: var(--text-2);
		stroke-width: 1.5;
	}
	.guide {
		stroke: var(--active);
		stroke-dasharray: 3 3;
	}
	.current {
		fill: var(--active);
		stroke: var(--surface);
		stroke-width: 2;
	}
</style>
