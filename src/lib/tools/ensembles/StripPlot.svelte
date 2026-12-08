<!--
@component
The 1-D data on an x axis: each instance with its class (1 as a green
triangle, -1 as an orange circle), how often it is in the current sample
(stacked marks above it), a stump's split point with each side's
prediction, and the ensemble's prediction along x as a band below the axis,
with a legend of the marks shown.
-->
<script lang="ts">
	import { type Data1D, type Label, type StumpRule, numberText } from '$lib/theory/trees';
	import { scale } from '$lib/tools/decision-tree/plots';
	import { labelText } from './format';

	interface Props {
		data: Data1D;
		range: { from: number; to: number };
		/** Times each instance is in the sample (marks above it). */
		counts?: readonly number[] | null;
		/** Weight of each instance (bar heights instead of marks). */
		weights?: readonly number[] | null;
		stump?: StumpRule | null;
		/** The ensemble's prediction along x. */
		pieces?: readonly { from: number; to: number; sign: Label }[] | null;
		/** Instances drawn with a ring (misclassified). */
		ringed?: readonly boolean[] | null;
		ariaLabel: string;
	}

	let {
		data,
		range,
		counts = null,
		weights = null,
		stump = null,
		pieces = null,
		ringed = null,
		ariaLabel
	}: Props = $props();

	const W = 460;
	const H = 156;
	const axisY = 106;
	const sx = $derived(scale(range.from, range.to, 18, W - 18));
	const maxCount = $derived(Math.max(1, ...(counts ?? [0])));
	const step = $derived(Math.min(11, 56 / maxCount));
	const maxWeight = $derived(Math.max(1e-12, ...(weights ?? [0])));
	const tone = (y: number) => (y === 1 ? 1 : 2);
	const xs = $derived([...new Set(data.x)].sort((a, b) => a - b));
	const tickEvery = $derived(Math.max(1, Math.ceil(xs.length / 10)));
</script>

<svg viewBox="0 0 {W} {H}" role="img" aria-label={ariaLabel}>
	{#if pieces}
		{#each pieces as p (p.from)}
			<rect
				class="band"
				style="--c: var(--tok-{tone(p.sign)}-soft); --s: var(--tok-{tone(p.sign)})"
				x={sx(Math.max(range.from, p.from))}
				y={axisY + 24}
				width={Math.max(0, sx(Math.min(range.to, p.to)) - sx(Math.max(range.from, p.from)))}
				height="16"
			/>
			<text
				class="band-label"
				x={(sx(Math.max(range.from, p.from)) + sx(Math.min(range.to, p.to))) / 2}
				y={axisY + 32}
				text-anchor="middle"
				dominant-baseline="central">{labelText(p.sign)}</text
			>
		{/each}
	{/if}
	<line class="axis" x1={sx(range.from)} x2={sx(range.to)} y1={axisY} y2={axisY} />
	{#each xs as x, i (x)}
		{#if i % tickEvery === 0}
			<text class="tick" x={sx(x)} y={axisY + 16} text-anchor="middle">{numberText(x)}</text>
		{/if}
	{/each}
	{#if stump}
		{#if stump.constant}
			<text class="side" x={sx((range.from + range.to) / 2)} y="12" text-anchor="middle"
				>y = {labelText(stump.left)} for every x</text
			>
		{:else}
			<line class="split" x1={sx(stump.threshold)} x2={sx(stump.threshold)} y1="4" y2={axisY + 6} />
			<text class="side" x={sx(stump.threshold) - 6} y="13" text-anchor="end"
				>x ≤ {numberText(stump.threshold)}: y = {labelText(stump.left)}</text
			>
			<text class="side" x={sx(stump.threshold) + 6} y="13">y = {labelText(stump.right)}</text>
		{/if}
	{/if}
	{#each data.x as x, j (j)}
		{@const cx = sx(x)}
		{#if weights}
			{@const h = (weights[j] / maxWeight) * 62}
			<rect class="weight" x={cx - 5} y={axisY - 12 - h} width="10" height={h} />
		{:else if counts}
			{#each Array.from({ length: counts[j] }, (_, k) => k) as k (k)}
				<rect
					class="draw"
					x={cx - 4}
					y={axisY - 16 - (k + 1) * step}
					width="8"
					height={step - 2}
					rx="1.5"
				/>
			{/each}
		{/if}
		{#if data.y[j] === 1}
			<path class="pt" style="--c: var(--tok-1)" d="M{cx} {axisY - 11} l5.5 9.5 h-11 z" />
		{:else}
			<circle class="pt" style="--c: var(--tok-2)" {cx} cy={axisY - 6} r="5" />
		{/if}
		{#if ringed?.[j]}
			<circle class="ring" {cx} cy={axisY - 6} r="9" />
		{/if}
	{/each}
</svg>
<ul class="legend" aria-hidden="true">
	<li>
		<svg viewBox="0 0 12 12" width="12" height="12"
			><path class="pt" style="--c: var(--tok-1)" d="M6 1 l5.5 9.5 h-11 z" /></svg
		>y = 1
	</li>
	<li>
		<svg viewBox="0 0 12 12" width="12" height="12"
			><circle class="pt" style="--c: var(--tok-2)" cx="6" cy="6" r="5" /></svg
		>y = -1
	</li>
	{#if weights}
		<li>
			<svg viewBox="0 0 12 12" width="12" height="12"
				><rect class="weight" x="3" y="1" width="6" height="10" /></svg
			>weight ω
		</li>
	{:else if counts}
		<li>
			<svg viewBox="0 0 12 12" width="12" height="12"
				><rect class="draw" x="2" y="3" width="8" height="6" rx="1.5" /></svg
			>one mark per draw in the sample
		</li>
	{/if}
	{#if ringed?.some(Boolean)}
		<li>
			<svg viewBox="0 0 12 12" width="12" height="12"
				><circle class="ring" cx="6" cy="6" r="4.5" /></svg
			>misclassified
		</li>
	{/if}
	{#if pieces}
		<li>band: the ensemble’s prediction</li>
	{/if}
</ul>

<style>
	svg {
		display: block;
		width: 100%;
		max-width: 600px;
		height: auto;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-3);
		margin: var(--space-1) 0 0;
		padding: 0;
		list-style: none;
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
	.legend svg {
		display: inline-block;
		width: 12px;
		height: 12px;
		overflow: visible;
	}
	.axis {
		stroke: var(--border-strong);
	}
	.tick,
	.side,
	.band-label {
		fill: var(--text-2);
		font-family: var(--font-sans);
		font-size: 12px;
	}
	.side {
		fill: var(--text);
		font-weight: 600;
	}
	.band {
		fill: var(--c);
		stroke: var(--s);
		stroke-width: 1;
	}
	.band-label {
		fill: var(--text);
		font-weight: 700;
	}
	.split {
		stroke: var(--active);
		stroke-width: 2;
		stroke-dasharray: 5 3;
	}
	.pt {
		fill: var(--c);
		stroke: var(--surface);
		stroke-width: 1;
	}
	.ring {
		fill: none;
		stroke: var(--reject);
		stroke-width: 2;
	}
	.draw {
		fill: var(--info);
		opacity: 0.75;
	}
	.weight {
		fill: var(--heuristic);
		opacity: 0.8;
	}
</style>
