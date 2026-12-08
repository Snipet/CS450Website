<!--
@component
Training points of two or more classes over a model's decision regions,
with optional lines (a linear model, and its earlier position dashed) and
cells marked where the regions changed. (Adapted from the classifiers tool's
point plot: tools do not import each other's folders.)
-->
<script lang="ts">
	import { lineInBounds, type PointSet, type RegionGrid } from '$lib/theory/learning';
	import {
		classColor,
		classShape,
		markerPath,
		regionRuns,
		sx,
		sy,
		tickLabel,
		type PlotFrame
	} from './plot';

	interface Props {
		set: PointSet;
		frame: PlotFrame;
		regions?: RegionGrid | null;
		/** Cells to mark (class 0 = marked). */
		mask?: RegionGrid | null;
		line?: { w: [number, number]; b: number } | null;
		ghostLine?: { w: [number, number]; b: number } | null;
		/** Points drawn hollow (e.g. points added later). */
		hollowFrom?: number;
		ariaLabel: string;
		axes?: { x: string; y: string };
	}

	let {
		set,
		frame,
		regions = null,
		mask = null,
		line = null,
		ghostLine = null,
		hollowFrom = Infinity,
		ariaLabel,
		axes = { x: 'x1', y: 'x2' }
	}: Props = $props();

	const uid = $props.id();
	const runs = $derived(regions ? regionRuns(frame, regions) : []);
	const marks = $derived(mask ? regionRuns(frame, mask).filter((r) => r.cls === 0) : []);
	const seg = $derived(line ? lineInBounds(line, frame.bounds) : null);
	const ghost = $derived(ghostLine ? lineInBounds(ghostLine, frame.bounds) : null);
	const size = $derived(set.points.length > 120 ? 7 : 9);
</script>

<svg viewBox="0 0 {frame.width} {frame.height}" role="img" aria-label={ariaLabel}>
	<defs>
		<clipPath id="{uid}-clip">
			<rect
				x={frame.inner.left}
				y={frame.inner.top}
				width={frame.inner.right - frame.inner.left}
				height={frame.inner.bottom - frame.inner.top}
			/>
		</clipPath>
		<pattern
			id="{uid}-hatch"
			width="6"
			height="6"
			patternUnits="userSpaceOnUse"
			patternTransform="rotate(45)"
		>
			<line x1="0" y1="0" x2="0" y2="6" class="hatch" />
		</pattern>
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
		{#each marks as r, i (i)}
			<rect
				x={r.x}
				y={r.y}
				width={r.width + 0.5}
				height={r.height + 0.5}
				fill="url(#{uid}-hatch)"
			/>
		{/each}
	</g>
	{#each frame.xTicks as t (t)}
		<text class="tick" x={sx(frame, t)} y={frame.inner.bottom + 16} text-anchor="middle"
			>{tickLabel(t)}</text
		>
	{/each}
	{#each frame.yTicks as t (t)}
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
	<text
		class="axis"
		x={(frame.inner.left + frame.inner.right) / 2}
		y={frame.height - 6}
		text-anchor="middle">{axes.x}</text
	>
	<text
		class="axis"
		transform="translate(13 {(frame.inner.top + frame.inner.bottom) / 2}) rotate(-90)"
		text-anchor="middle">{axes.y}</text
	>
	<g clip-path="url(#{uid}-clip)">
		{#if ghost}
			<line
				class="ghost"
				x1={sx(frame, ghost[0].x)}
				y1={sy(frame, ghost[0].y)}
				x2={sx(frame, ghost[1].x)}
				y2={sy(frame, ghost[1].y)}
			/>
		{/if}
		{#if seg}
			<line
				class="boundary"
				x1={sx(frame, seg[0].x)}
				y1={sy(frame, seg[0].y)}
				x2={sx(frame, seg[1].x)}
				y2={sy(frame, seg[1].y)}
			/>
		{/if}
		{#each set.points as p, i (i)}
			{@const ci = set.classes.indexOf(p.label)}
			<path
				d={markerPath(classShape(ci), sx(frame, p.x), sy(frame, p.y), size)}
				fill={i >= hollowFrom ? 'var(--surface)' : classColor(p.label, ci)}
				stroke={i >= hollowFrom ? classColor(p.label, ci) : 'var(--surface)'}
				stroke-width={i >= hollowFrom ? 2 : 1.25}
			>
				<title>({p.x}, {p.y}): {p.label}{i >= hollowFrom ? ', added' : ''}</title>
			</path>
		{/each}
	</g>
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.area {
		fill: var(--surface);
	}
	.frame {
		fill: none;
		stroke: var(--border-strong);
	}
	.tick {
		fill: var(--text-3);
		font-size: 12px;
	}
	.axis {
		fill: var(--text-2);
		font-size: 13px;
	}
	.hatch {
		stroke: var(--text);
		stroke-width: 2;
		opacity: 0.55;
	}
	.boundary {
		stroke: var(--text);
		stroke-width: 2;
	}
	.ghost {
		stroke: var(--text-3);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
</style>
