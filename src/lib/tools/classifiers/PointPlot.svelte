<!--
@component
A scatter plot of labeled points: one marker shape and color per class,
optional decision regions, a query star with the circle through its k-th
neighbor, ranked neighbors, a linear classifier's line with its positive side
shaded, and points on the wrong side ringed. With `onpick`, clicking or
dragging moves the query, and so do the arrow keys while the plot has focus.
-->
<script lang="ts">
	import type { PointSet, RegionGrid } from '$lib/theory/learning';
	import {
		classColor,
		classShape,
		ellipseRadii,
		halfPlane,
		markerPath,
		regionRuns,
		starPath,
		sx,
		sy,
		tickLabel,
		toData,
		type PlotFrame
	} from './plot';
	import { lineInBounds } from '$lib/theory/learning';

	interface Props {
		set: PointSet;
		frame: PlotFrame;
		axes?: { x: string; y: string };
		regions?: RegionGrid | null;
		query?: { x: number; y: number } | null;
		/** Radius of the circle around the query, in data units (0: none). */
		radius?: number;
		/** Rank labels of neighbors: training index → rank. */
		ranks?: ReadonlyMap<number, number>;
		line?: { w: [number, number]; b: number } | null;
		/** Class index of the positive side (its color shades that side). */
		positiveIndex?: number;
		wrong?: ReadonlySet<number>;
		ariaLabel: string;
		/** Point descriptions for the hover titles. */
		describePoint?: (index: number) => string;
		onpick?: (x: number, y: number) => void;
		/** Data units per arrow-key press (Shift: ten times). */
		keyStep?: number;
	}

	let {
		set,
		frame,
		axes,
		regions = null,
		query = null,
		radius = 0,
		ranks,
		line = null,
		positiveIndex = 1,
		wrong,
		ariaLabel,
		describePoint,
		onpick,
		keyStep = 1
	}: Props = $props();

	const uid = $props.id();
	let svg: SVGSVGElement | undefined = $state();
	let dragging = false;

	const runs = $derived(regions ? regionRuns(frame, regions) : []);
	const segment = $derived(line ? lineInBounds(line, frame.bounds) : null);
	const shade = $derived(line ? halfPlane(frame, line) : []);
	const circle = $derived(query && radius > 0 ? ellipseRadii(frame, radius) : null);
	const markerSize = $derived(set.points.length > 120 ? 8 : set.points.length > 40 ? 10 : 12);

	function pick(event: PointerEvent) {
		if (!svg || !onpick) return;
		const ctm = svg.getScreenCTM();
		if (!ctm) return;
		const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse());
		const px = Math.max(frame.inner.left, Math.min(frame.inner.right, p.x));
		const py = Math.max(frame.inner.top, Math.min(frame.inner.bottom, p.y));
		const d = toData(frame, px, py);
		onpick(round(d.x), round(d.y));
	}

	/** Rounds a picked coordinate to the plot's scale (a few significant digits). */
	function round(v: number): number {
		const span = Math.max(frame.bounds.x1 - frame.bounds.x0, frame.bounds.y1 - frame.bounds.y0);
		const step = 10 ** Math.floor(Math.log10(span / 500));
		return Number((Math.round(v / step) * step).toFixed(10));
	}

	function onpointerdown(event: PointerEvent) {
		if (!onpick || event.button !== 0) return;
		dragging = true;
		svg?.setPointerCapture(event.pointerId);
		pick(event);
	}
	function onpointermove(event: PointerEvent) {
		if (dragging) pick(event);
	}
	function onpointerup(event: PointerEvent) {
		dragging = false;
		if (svg?.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
	}

	function onkeydown(event: KeyboardEvent) {
		if (!onpick || !query) return;
		const step = keyStep * (event.shiftKey ? 10 : 1);
		const moves: Record<string, [number, number]> = {
			ArrowLeft: [-step, 0],
			ArrowRight: [step, 0],
			ArrowUp: [0, step],
			ArrowDown: [0, -step]
		};
		const m = moves[event.key];
		if (!m) return;
		event.preventDefault();
		const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
		onpick(
			Number(clamp(query.x + m[0], frame.bounds.x0, frame.bounds.x1).toFixed(10)),
			Number(clamp(query.y + m[1], frame.bounds.y0, frame.bounds.y1).toFixed(10))
		);
	}

	const pts = (p: { x: number; y: number }[]) => p.map((q) => `${q.x},${q.y}`).join(' ');
</script>

<div class="plot">
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<svg
		bind:this={svg}
		viewBox="0 0 {frame.width} {frame.height}"
		role={onpick ? 'application' : 'img'}
		aria-label={ariaLabel}
		aria-describedby={onpick ? `${uid}-keys` : undefined}
		tabindex={onpick ? 0 : undefined}
		class:pickable={!!onpick}
		{onpointerdown}
		{onpointermove}
		{onpointerup}
		onpointercancel={onpointerup}
		{onkeydown}
	>
		<defs>
			<clipPath id="{uid}-clip">
				<rect
					x={frame.inner.left}
					y={frame.inner.top}
					width={frame.inner.right - frame.inner.left}
					height={frame.inner.bottom - frame.inner.top}
				/>
			</clipPath>
		</defs>
		<rect
			class="area"
			x={frame.inner.left}
			y={frame.inner.top}
			width={frame.inner.right - frame.inner.left}
			height={frame.inner.bottom - frame.inner.top}
		/>
		<g clip-path="url(#{uid}-clip)">
			{#each runs as r, i (i)}
				{#if r.cls >= 0}
					<rect
						x={r.x}
						y={r.y}
						width={r.width + 0.5}
						height={r.height + 0.5}
						fill="color-mix(in srgb, {classColor(
							set.classes[r.cls] ?? '',
							r.cls
						)} 20%, var(--surface))"
					/>
				{/if}
			{/each}
			{#if shade.length > 2}
				<polygon
					points={pts(shade)}
					fill={classColor(set.classes[positiveIndex] ?? '', positiveIndex)}
					class="half"
				/>
			{/if}
		</g>
		{#each frame.xTicks as t (t)}
			<line
				class="grid"
				x1={sx(frame, t)}
				x2={sx(frame, t)}
				y1={frame.inner.top}
				y2={frame.inner.bottom}
			/>
			<text class="tick" x={sx(frame, t)} y={frame.inner.bottom + 16} text-anchor="middle"
				>{tickLabel(t)}</text
			>
		{/each}
		{#each frame.yTicks as t (t)}
			<line
				class="grid"
				y1={sy(frame, t)}
				y2={sy(frame, t)}
				x1={frame.inner.left}
				x2={frame.inner.right}
			/>
			<text class="tick" x={frame.inner.left - 6} y={sy(frame, t) + 4} text-anchor="end"
				>{tickLabel(t)}</text
			>
		{/each}
		<rect
			class="frame"
			x={frame.inner.left}
			y={frame.inner.top}
			width={frame.inner.right - frame.inner.left}
			height={frame.inner.bottom - frame.inner.top}
		/>
		{#if axes}
			<text
				class="axis"
				x={(frame.inner.left + frame.inner.right) / 2}
				y={frame.height - 6}
				text-anchor="middle"
			>
				{axes.x}
			</text>
			<text
				class="axis"
				transform="translate(13 {(frame.inner.top + frame.inner.bottom) / 2}) rotate(-90)"
				text-anchor="middle">{axes.y}</text
			>
		{/if}
		<g clip-path="url(#{uid}-clip)">
			{#if segment}
				<line
					class="boundary"
					x1={sx(frame, segment[0].x)}
					y1={sy(frame, segment[0].y)}
					x2={sx(frame, segment[1].x)}
					y2={sy(frame, segment[1].y)}
				/>
			{/if}
			{#if query && circle}
				<ellipse
					class="circle"
					cx={sx(frame, query.x)}
					cy={sy(frame, query.y)}
					rx={circle.rx}
					ry={circle.ry}
				/>
			{/if}
			{#each set.points as p, i (i)}
				{@const ci = set.classes.indexOf(p.label)}
				{@const x = sx(frame, p.x)}
				{@const y = sy(frame, p.y)}
				{@const rank = ranks?.get(i)}
				<g class="point" class:dim={ranks && ranks.size > 0 && rank === undefined}>
					<title
						>{describePoint
							? describePoint(i)
							: `${p.name ? `${p.name} ` : ''}(${p.x}, ${p.y}): ${p.label}`}</title
					>
					{#if rank !== undefined}
						<circle class="ring" cx={x} cy={y} r={markerSize * 0.95} />
					{/if}
					{#if wrong?.has(i)}
						<circle class="wrong" cx={x} cy={y} r={markerSize * 0.95} />
					{/if}
					<path
						d={markerPath(classShape(ci), x, y, markerSize)}
						fill={classColor(p.label, ci)}
						class="mark"
					/>
					{#if rank !== undefined}
						<text class="rank" x={x + markerSize * 0.8} y={y - markerSize * 0.7}>{rank}</text>
					{/if}
				</g>
			{/each}
			{#if query}
				<path class="query" d={starPath(sx(frame, query.x), sy(frame, query.y), 10)} />
			{/if}
		</g>
	</svg>
	{#if onpick}
		<p id="{uid}-keys" class="visually-hidden">
			Click or drag to move the query. With the plot focused, arrow keys move it; Shift moves it
			further.
		</p>
	{/if}
	<ul class="legend" aria-label="Legend">
		{#each set.classes as c, i (c)}
			<li>
				<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
					<path d={markerPath(classShape(i), 8, 8, 11)} fill={classColor(c, i)} class="mark" />
				</svg>
				{c}
			</li>
		{/each}
		{#if query}
			<li>
				<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
					<path class="query" d={starPath(8, 8, 7)} />
				</svg>
				query
			</li>
		{/if}
		{#if ranks && ranks.size}
			<li>
				<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
					<circle class="ring" cx="8" cy="8" r="6" />
				</svg>
				neighbor (with its rank)
			</li>
		{/if}
		{#if wrong && wrong.size}
			<li>
				<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
					<circle class="wrong" cx="8" cy="8" r="6" />
				</svg>
				wrong side of the line
			</li>
		{/if}
		{#if regions && runs.some((r) => r.cls < 0)}
			<li>
				<span class="tie-swatch" aria-hidden="true"></span>
				unshaded: tied vote (no class)
			</li>
		{/if}
	</ul>
</div>

<style>
	.plot {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		touch-action: none;
		user-select: none;
	}
	svg.pickable {
		cursor: crosshair;
	}
	svg:focus {
		outline: none;
	}
	svg:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
		border-radius: var(--radius-sm);
	}
	.area {
		fill: var(--surface);
	}
	.half {
		fill-opacity: 0.1;
	}
	.grid {
		stroke: var(--border);
		stroke-width: 1;
	}
	.frame {
		fill: none;
		stroke: var(--border-strong);
		stroke-width: 1;
	}
	.tick {
		fill: var(--text-3);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
	}
	.axis {
		fill: var(--text-2);
		font-size: 13px;
	}
	.boundary {
		stroke: var(--text);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.circle {
		fill: none;
		stroke: var(--text-2);
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
	}
	.mark {
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.point.dim .mark {
		opacity: 0.6;
	}
	.ring {
		fill: none;
		stroke: var(--active);
		stroke-width: 2.5;
	}
	.wrong {
		fill: none;
		stroke: var(--reject);
		stroke-width: 2.5;
	}
	.rank {
		fill: var(--text);
		font-size: 12px;
		font-weight: 700;
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
	}
	.query {
		fill: var(--active-soft);
		stroke: var(--active);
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
		white-space: nowrap;
		align-items: center;
		gap: var(--space-1);
	}
	.tie-swatch {
		display: inline-block;
		width: 14px;
		height: 14px;
		border: 1px dashed var(--border-strong);
		background: var(--surface);
	}
</style>
