<!--
@component
The three impurity measures for two classes against p, the fraction of
records in one class (Decision Trees, slide 36, Figure 4.13): entropy
(solid), Gini (dashed), misclassification error (dash-dot), with the
current p marked.
-->
<script lang="ts">
	import { binaryImpurity, formatMeasure, type ImpurityMeasure } from '$lib/theory/trees';
	import { polyline, sampleCurve, scale, ticks } from './plots';

	interface Props {
		/** The current fraction p (null: none). */
		p: number | null;
	}

	let { p }: Props = $props();

	const W = 440;
	const H = 260;
	const M = { left: 40, right: 16, top: 14, bottom: 38 };
	const sx = scale(0, 1, M.left, W - M.right);
	const sy = scale(0, 1, H - M.bottom, M.top);
	const xs = ticks(0, 1, 10);
	const ys = ticks(0, 1, 5);
	const SERIES: {
		m: ImpurityMeasure;
		name: string;
		tone: number;
		dash: string;
		/** Label position: p, offsets, and anchor. */
		at: number;
		dx: number;
		dy: number;
		anchor: 'start' | 'end';
	}[] = [
		{ m: 'entropy', name: 'Entropy', tone: 0, dash: '', at: 0.3, dx: 6, dy: -8, anchor: 'start' },
		{ m: 'gini', name: 'Gini', tone: 3, dash: '6 4', at: 0.18, dx: 6, dy: -8, anchor: 'start' },
		{
			m: 'misclassification',
			name: 'Misclassification error',
			tone: 5,
			dash: '9 3 2 3',
			at: 0.8,
			dx: -6,
			dy: 16,
			anchor: 'end'
		}
	];
	const curves = SERIES.map((s) => ({
		...s,
		points: polyline(
			sampleCurve((q) => binaryImpurity(s.m, q)),
			sx,
			sy
		)
	}));
</script>

<figure class="curves">
	<svg
		viewBox="0 0 {W} {H}"
		role="img"
		aria-label="Entropy, Gini, and misclassification error for two classes against p. All are 0 at p = 0 and 1 and largest at p = 0.5: entropy 1, Gini 0.5, misclassification error 0.5.{p !==
		null
			? ` At p = ${formatMeasure(p)}: entropy ${formatMeasure(binaryImpurity('entropy', p))}, Gini ${formatMeasure(binaryImpurity('gini', p))}, misclassification error ${formatMeasure(binaryImpurity('misclassification', p))}.`
			: ''}"
	>
		{#each ys as t (t)}
			<line class="grid" x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} />
			<text
				class="tick-label"
				x={M.left - 6}
				y={sy(t)}
				text-anchor="end"
				dominant-baseline="central">{t}</text
			>
		{/each}
		{#each xs as t (t)}
			<text class="tick-label" x={sx(t)} y={H - M.bottom + 15} text-anchor="middle">{t}</text>
		{/each}
		<line class="axis" x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} />
		<text class="axis-label" x={(M.left + W - M.right) / 2} y={H - 6} text-anchor="middle">p</text>
		{#each curves as c (c.m)}
			<polyline
				class="curve"
				style="--c: var(--tok-{c.tone})"
				stroke-dasharray={c.dash || undefined}
				points={c.points}
			/>
			<text
				class="curve-label"
				x={sx(c.at) + c.dx}
				y={sy(binaryImpurity(c.m, c.at)) + c.dy}
				text-anchor={c.anchor}>{c.name}</text
			>
		{/each}
		{#if p !== null}
			<line class="marker-line" x1={sx(p)} x2={sx(p)} y1={M.top} y2={H - M.bottom} />
			{#each curves as c (c.m)}
				<circle
					class="dot"
					style="--c: var(--tok-{c.tone})"
					cx={sx(p)}
					cy={sy(binaryImpurity(c.m, p))}
					r="4.5"
				/>
			{/each}
		{/if}
	</svg>
</figure>

<style>
	.curves {
		margin: 0;
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		max-width: 520px;
		height: auto;
	}
	.grid {
		stroke: var(--border);
	}
	.axis {
		stroke: var(--border-strong);
	}
	.tick-label,
	.axis-label,
	.curve-label {
		fill: var(--text-2);
		font-family: var(--font-sans);
		font-size: 11px;
	}
	.axis-label {
		font-style: italic;
		font-size: 13px;
	}
	.curve-label {
		fill: var(--text);
		font-weight: 600;
	}
	.curve {
		fill: none;
		stroke: var(--c);
		stroke-width: 2;
	}
	.marker-line {
		stroke: var(--active);
		stroke-width: 1.5;
	}
	.dot {
		fill: var(--c);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
</style>
