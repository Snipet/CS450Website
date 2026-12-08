<!--
@component
Training and held-out error against model complexity (Decision Trees,
slides 67 and 73): simplest on the left, the level with the lowest validation
error marked, underfitting to its left and overfitting to its right, and the
level shown in the model view outlined. Click a level to show it.
-->
<script lang="ts">
	import { formatNumber, type ComplexitySweep } from '$lib/theory/learning';
	import { errorChart, seriesPath, type SeriesKey } from './chart';

	interface Props {
		sweep: ComplexitySweep;
		/** Index of the level shown. */
		current: number;
		showTest: boolean;
		xLabel: string;
		yLabel: string;
		onpick?: (index: number) => void;
	}

	let { sweep, current, showTest, xLabel, yLabel, onpick }: Props = $props();

	let width = $state(640);
	const chart = $derived(
		errorChart(sweep, Math.max(300, Math.min(760, Math.round(width || 640))), showTest)
	);
	const bestX = $derived(chart.xs[sweep.best] ?? chart.inner.left);
	const COLORS: Record<SeriesKey, string> = {
		train: 'var(--tok-0)',
		validation: 'var(--tok-2)',
		test: 'var(--tok-3)'
	};
	const DASH: Record<SeriesKey, string> = { train: '', validation: '7 4', test: '2 4' };
	const fmt = (v: number) => formatNumber(v, 3);

	function pick(event: MouseEvent & { currentTarget: SVGSVGElement }) {
		if (!onpick) return;
		const ctm = event.currentTarget.getScreenCTM();
		if (!ctm) return;
		const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse());
		let best = 0;
		chart.xs.forEach((x, i) => {
			if (Math.abs(x - p.x) < Math.abs(chart.xs[best] - p.x)) best = i;
		});
		onpick(best);
	}
</script>

<div class="chart" bind:clientWidth={width}>
	<!-- Clicking picks a level; the step controls do the same from the keyboard. -->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
	<svg
		viewBox="0 0 {chart.width} {chart.height}"
		role="img"
		aria-label="{yLabel} on the training and validation sets against {xLabel}; the lowest validation error is at {sweep
			.levels[sweep.best]?.value}"
		onclick={pick}
		class:pickable={!!onpick}
	>
		<rect
			class="under"
			x={chart.inner.left}
			y={chart.inner.top}
			width={Math.max(0, bestX - chart.inner.left)}
			height={chart.inner.bottom - chart.inner.top}
		/>
		<rect
			class="over"
			x={bestX}
			y={chart.inner.top}
			width={Math.max(0, chart.inner.right - bestX)}
			height={chart.inner.bottom - chart.inner.top}
		/>
		{#each chart.yTicks as t (t.value)}
			<line class="grid" x1={chart.inner.left} x2={chart.inner.right} y1={t.y} y2={t.y} />
			<text class="tick" x={chart.inner.left - 6} y={t.y + 4} text-anchor="end">{fmt(t.value)}</text
			>
		{/each}
		<line
			class="axis"
			x1={chart.inner.left}
			x2={chart.inner.right}
			y1={chart.inner.bottom}
			y2={chart.inner.bottom}
		/>
		<line
			class="axis"
			x1={chart.inner.left}
			x2={chart.inner.left}
			y1={chart.inner.top}
			y2={chart.inner.bottom}
		/>
		{#each sweep.levels as l, i (i)}
			<text class="tick" x={chart.xs[i]} y={chart.inner.bottom + 16} text-anchor="middle"
				>{l.value}</text
			>
		{/each}
		<text
			class="axis-label"
			x={(chart.inner.left + chart.inner.right) / 2}
			y={chart.height - 6}
			text-anchor="middle"
		>
			{xLabel}
		</text>
		<text
			class="axis-label"
			transform="translate(13 {(chart.inner.top + chart.inner.bottom) / 2}) rotate(-90)"
			text-anchor="middle">{yLabel}</text
		>
		{#if sweep.best > 0}
			<text class="regime" x={chart.inner.left + 4} y={chart.inner.top - 8}>← Underfitting</text>
		{/if}
		{#if sweep.best < sweep.levels.length - 1}
			<text class="regime" x={chart.inner.right - 4} y={chart.inner.top - 8} text-anchor="end"
				>Overfitting →</text
			>
		{/if}
		<line class="best" x1={bestX} x2={bestX} y1={chart.inner.top} y2={chart.inner.bottom} />
		<line
			class="current"
			x1={chart.xs[current]}
			x2={chart.xs[current]}
			y1={chart.inner.top}
			y2={chart.inner.bottom}
		/>
		{#each chart.series as s (s.key)}
			<path
				d={seriesPath(s)}
				fill="none"
				stroke={COLORS[s.key]}
				stroke-width="2"
				stroke-dasharray={DASH[s.key]}
			/>
			{#each s.points as p, i (i)}
				<circle
					cx={p.x}
					cy={p.y}
					r={i === current ? 5.5 : 4}
					fill={p.clipped ? 'var(--surface)' : COLORS[s.key]}
					stroke={COLORS[s.key]}
					stroke-width="2"
					class="dot"
				>
					<title
						>{s.label}, {sweep.levels[i].value}: {fmt(p.value)}{p.clipped
							? ' (above the axis)'
							: ''}</title
					>
				</circle>
			{/each}
		{/each}
	</svg>
	<ul class="legend" aria-label="Legend">
		{#each chart.series as s (s.key)}
			<li>
				<svg width="26" height="10" aria-hidden="true">
					<line
						x1="1"
						x2="25"
						y1="5"
						y2="5"
						stroke={COLORS[s.key]}
						stroke-width="2"
						stroke-dasharray={DASH[s.key]}
					/>
				</svg>
				{s.label}
			</li>
		{/each}
		<li>
			<svg width="14" height="14" aria-hidden="true"
				><line x1="7" x2="7" y1="0" y2="14" class="best" /></svg
			>
			lowest validation error
		</li>
		<li>
			<svg width="14" height="14" aria-hidden="true"
				><line x1="7" x2="7" y1="0" y2="14" class="current" /></svg
			>
			level shown
		</li>
	</ul>
	{#if chart.clipped}
		<p class="note">Hollow points lie above the top of the axis.</p>
	{/if}
</div>

<style>
	.chart {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	svg.pickable {
		cursor: pointer;
	}
	.under {
		fill: var(--info-soft);
		opacity: 0.6;
	}
	.over {
		fill: var(--reject-soft);
		opacity: 0.6;
	}
	.grid {
		stroke: var(--border);
	}
	.axis {
		stroke: var(--border-strong);
	}
	.tick {
		fill: var(--text-3);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
	}
	.axis-label {
		fill: var(--text-2);
		font-size: 13px;
	}
	.regime {
		fill: var(--text-2);
		font-size: 12px;
		font-weight: 600;
	}
	.best {
		stroke: var(--text);
		stroke-width: 1.5;
		stroke-dasharray: 2 3;
	}
	.current {
		stroke: var(--active);
		stroke-width: 3;
		opacity: 0.7;
	}
	.dot {
		stroke-width: 2;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
		white-space: nowrap;
	}
	.note {
		margin: 0;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
</style>
