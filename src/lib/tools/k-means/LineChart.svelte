<!--
@component
A small line chart over whole-number x values (k, or the iteration): SSE
against k for the elbow method (slide 50), the average silhouette against k
(slide 51), and SSE per iteration. One point can be marked (the elbow, the
best k) and one x can carry a "current" rule.
-->
<script lang="ts">
	import { num } from './format';
	import { plotFrame, tickText, ticks } from './plot';

	interface Props {
		xs: readonly number[];
		ys: readonly (number | null)[];
		xLabel: string;
		yLabel: string;
		ariaLabel: string;
		/** Index of the marked point. */
		mark?: number | null;
		/** Index of the current x. */
		current?: number | null;
		/** Decimals of the value labels. */
		digits?: number;
		/** Value labels above the points. */
		values?: boolean;
		/** Start the y axis at 0 (default) or at the smallest value. */
		zero?: boolean;
		/** Plot-area height in px. */
		height?: number;
		/** Called with an index when a point is clicked. */
		onpick?: (index: number) => void;
		pickLabel?: (index: number) => string;
		/** A horizontal reference line (e.g. Eps on a k-distance plot) and its label. */
		hline?: number | null;
		hlineLabel?: string;
		/** Point markers (default: when there are at most 40 points). */
		dots?: boolean;
	}

	let {
		xs,
		ys,
		xLabel,
		yLabel,
		ariaLabel,
		mark = null,
		current = null,
		digits = 2,
		values = true,
		zero = true,
		height = 170,
		onpick,
		pickLabel,
		hline = null,
		hlineLabel = '',
		dots
	}: Props = $props();

	let measured = $state(0);
	const width = $derived(Math.max(260, measured || 420));
	const known = $derived(ys.filter((v): v is number => v !== null && Number.isFinite(v)));
	const bounds = $derived.by(() => {
		const lo = Math.min(...known, ...(hline !== null ? [hline] : []), known.length ? Infinity : 0);
		const hi = Math.max(...known, ...(hline !== null ? [hline] : []), known.length ? -Infinity : 1);
		const y0 = zero ? Math.min(0, lo) : lo - (hi - lo) * 0.1;
		const y1 = hi + (hi - y0) * 0.14 || 1;
		const x0 = xs.length ? Math.min(...xs) - 0.5 : 0;
		const x1 = xs.length ? Math.max(...xs) + 0.5 : 1;
		return { x0, x1, y0, y1: y1 > y0 ? y1 : y0 + 1 };
	});
	const frame = $derived(
		plotFrame(bounds, {
			width,
			height,
			margin: { left: 58, right: 12, top: 14, bottom: 40 }
		})
	);
	const yTicks = $derived(ticks(bounds.y0, bounds.y1, 4).filter((t) => t >= bounds.y0));
	const path = $derived(
		xs
			.map((x, i) => (ys[i] === null ? null : `${frame.sx(x)},${frame.sy(ys[i]!)}`))
			.filter(Boolean)
			.join(' ')
	);
	/** Point markers: by default only when there are few points. */
	const showDots = $derived(dots ?? xs.length <= 40);
	/** Every x when there are few, else nice ticks. */
	const xTicks = $derived(
		xs.length <= 16 || !xs.length
			? [...xs]
			: ticks(Math.min(...xs), Math.max(...xs), 6).filter((t) => Number.isInteger(t))
	);
	/** Value labels only when the points are far enough apart for them. */
	const showValues = $derived(
		values &&
			xs.length > 0 &&
			(frame.width - frame.margin.left - frame.margin.right) / xs.length >= 46
	);
</script>

<div class="line-chart" bind:clientWidth={measured}>
	<svg
		viewBox="0 0 {frame.width} {frame.height}"
		width={frame.width}
		height={frame.height}
		role="img"
		aria-label={ariaLabel}
	>
		<rect
			class="area"
			x={frame.margin.left}
			y={frame.margin.top}
			width={frame.width - frame.margin.left - frame.margin.right}
			height={frame.height - frame.margin.top - frame.margin.bottom}
		/>
		{#each yTicks as t (t)}
			<line
				class="grid"
				x1={frame.margin.left}
				x2={frame.width - frame.margin.right}
				y1={frame.sy(t)}
				y2={frame.sy(t)}
			/>
			<text
				class="tick"
				x={frame.margin.left - 6}
				y={frame.sy(t)}
				text-anchor="end"
				dominant-baseline="central">{tickText(t, yTicks)}</text
			>
		{/each}
		{#each xTicks as x (x)}
			<text
				class="tick"
				x={frame.sx(x)}
				y={frame.height - frame.margin.bottom + 15}
				text-anchor="middle">{x}</text
			>
		{/each}
		<text
			class="axis-label"
			x={(frame.margin.left + frame.width - frame.margin.right) / 2}
			y={frame.height - 5}
			text-anchor="middle">{xLabel}</text
		>
		<text
			class="axis-label"
			transform="translate(12 {(frame.margin.top + frame.height - frame.margin.bottom) /
				2}) rotate(-90)"
			text-anchor="middle">{yLabel}</text
		>
		{#if current !== null && xs[current] !== undefined}
			<line
				class="current"
				x1={frame.sx(xs[current])}
				x2={frame.sx(xs[current])}
				y1={frame.margin.top}
				y2={frame.height - frame.margin.bottom}
			/>
		{/if}
		{#if hline !== null}
			<line
				class="hline"
				x1={frame.margin.left}
				x2={frame.width - frame.margin.right}
				y1={frame.sy(hline)}
				y2={frame.sy(hline)}
			/>
			{#if hlineLabel}
				<text
					class="hline-label"
					x={frame.width - frame.margin.right - 4}
					y={frame.sy(hline) - 5}
					text-anchor="end">{hlineLabel}</text
				>
			{/if}
		{/if}
		<polyline class="line" points={path} />
		{#each xs as x, i (i)}
			{#if ys[i] !== null && (showDots || i === mark || i === current)}
				{@const cx = frame.sx(x)}
				{@const cy = frame.sy(ys[i]!)}
				<g class={['pt', { marked: i === mark, cur: i === current }]}>
					{#if i === mark}<circle class="halo" {cx} {cy} r="9" />{/if}
					<circle class="dot" {cx} {cy} r={i === mark ? 5.5 : 3.8} />
					{#if showValues}
						<text class="value" x={cx} y={cy - (i === mark ? 13 : 9)} text-anchor="middle"
							>{num(ys[i]!, digits)}</text
						>
					{/if}
					<title>{x}: {num(ys[i]!, digits)}</title>
				</g>
			{/if}
		{/each}
	</svg>
	{#if onpick}
		<div class="picks" role="group" aria-label="Choose {xLabel}">
			{#each xs as x, i (i)}
				<button
					type="button"
					class={['pick', { on: i === current }]}
					aria-pressed={i === current}
					onclick={() => onpick(i)}>{pickLabel ? pickLabel(i) : x}</button
				>
			{/each}
		</div>
	{/if}
</div>

<style>
	.line-chart {
		width: 100%;
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.area {
		fill: var(--surface);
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
	.line {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.dot {
		fill: var(--accent);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.marked .dot {
		fill: var(--reject);
	}
	.halo {
		fill: var(--reject-soft);
		stroke: var(--reject);
		stroke-width: 1.2;
	}
	.hline {
		stroke: var(--reject);
		stroke-width: 1.5;
		stroke-dasharray: 6 4;
	}
	.hline-label {
		fill: var(--reject);
		font-size: 11px;
		font-weight: 600;
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
	}
	.current {
		stroke: var(--active);
		stroke-width: 2;
		stroke-dasharray: 4 3;
	}
	.value {
		fill: var(--text-2);
		font-size: 10.5px;
		font-variant-numeric: tabular-nums;
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
	}
	.marked .value {
		fill: var(--reject);
		font-weight: 600;
	}
	.picks {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin-top: var(--space-2);
	}
	.pick {
		min-width: 2rem;
		padding: 2px var(--space-2);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--text-2);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
		cursor: pointer;
	}
	.pick:hover {
		border-color: var(--accent);
		color: var(--accent);
	}
	.pick.on {
		border-color: var(--accent);
		background: var(--accent-soft);
		color: var(--accent);
		font-weight: 600;
	}
</style>
