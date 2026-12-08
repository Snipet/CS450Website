<!--
@component
Decision regions of a tree on two numeric attributes (Decision Trees,
slides 93–95): each leaf's axis-parallel box in its class's color, the
points (one marker shape per class), and optionally a linear model's
boundary and the true boundary the points were drawn from.
-->
<script lang="ts">
	import {
		type Bounds,
		type Line,
		type Region,
		type BoundaryRule,
		classTone,
		clipLine,
		numberText
	} from '$lib/theory/trees';
	import { scale, ticks } from './plots';

	interface PlotPoint {
		x: number;
		y: number;
		label: string | null;
		id: string;
	}

	interface Props {
		bounds: Bounds;
		regions: readonly Region[];
		points: readonly PlotPoint[];
		/** Test points, drawn hollow. */
		testPoints?: readonly PlotPoint[];
		classes: readonly string[];
		xName: string;
		yName: string;
		/** A linear model's boundary. */
		line?: Line | null;
		/** The boundary the points were drawn from (slides 93–94). */
		rule?: BoundaryRule | null;
		ariaLabel: string;
	}

	let {
		bounds,
		regions,
		points,
		testPoints = [],
		classes,
		xName,
		yName,
		line = null,
		rule = null,
		ariaLabel
	}: Props = $props();

	const W = 440;
	const H = 400;
	const M = { left: 44, right: 12, top: 12, bottom: 40 };
	const sx = $derived(scale(bounds.x0, bounds.x1, M.left, W - M.right));
	const sy = $derived(scale(bounds.y0, bounds.y1, H - M.bottom, M.top));
	const xTicks = $derived(ticks(bounds.x0, bounds.x1, 5));
	const yTicks = $derived(ticks(bounds.y0, bounds.y1, 5));
	const segment = $derived(line ? clipLine(line, bounds) : null);
	const tone = (label: string | null) => {
		const k = label === null ? -1 : classes.indexOf(label);
		return k < 0 ? null : classTone(k);
	};
	const shapeOf = (label: string | null) => Math.max(0, classes.indexOf(label ?? ''));

	/** Marker path centered at (x, y): circle, down-triangle, square, diamond, up-triangle. */
	function marker(k: number, x: number, y: number, r = 5): string {
		switch (k % 5) {
			case 0:
				return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
			case 1:
				return `M${x - r * 1.1} ${y - r * 0.8}L${x + r * 1.1} ${y - r * 0.8}L${x} ${y + r * 1.1}Z`;
			case 2:
				return `M${x - r * 0.9} ${y - r * 0.9}h${r * 1.8}v${r * 1.8}h${-r * 1.8}Z`;
			case 3:
				return `M${x} ${y - r * 1.2}L${x + r * 1.2} ${y}L${x} ${y + r * 1.2}L${x - r * 1.2} ${y}Z`;
			default:
				return `M${x - r * 1.1} ${y + r * 0.8}L${x + r * 1.1} ${y + r * 0.8}L${x} ${y - r * 1.1}Z`;
		}
	}

	const ruleSegments = $derived.by(() => {
		if (rule === 'linear') {
			const s = clipLine({ w0: 0.5, w1: -0.55, w2: 1 }, bounds);
			return s ? [s] : [];
		}
		if (rule === 'box')
			return [
				[
					{ x: -1, y: bounds.y0 },
					{ x: -1, y: bounds.y1 }
				],
				[
					{ x: -1, y: 1 },
					{ x: bounds.x1, y: 1 }
				]
			];
		return [];
	});
</script>

<figure class="region-plot">
	<svg viewBox="0 0 {W} {H}" role="img" aria-label={ariaLabel}>
		<defs>
			<clipPath id="plot-area">
				<rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} />
			</clipPath>
		</defs>
		<rect
			class="frame"
			x={M.left}
			y={M.top}
			width={W - M.left - M.right}
			height={H - M.top - M.bottom}
		/>
		<g clip-path="url(#plot-area)">
			{#each regions as r (r.leaf)}
				{@const t = tone(r.label)}
				<rect
					class="region"
					style={t !== null ? `--c-soft: var(--tok-${t}-soft)` : ''}
					x={sx(r.x0)}
					y={sy(r.y1)}
					width={Math.max(0, sx(r.x1) - sx(r.x0))}
					height={Math.max(0, sy(r.y0) - sy(r.y1))}
				>
					<title
						>Leaf {r.label ?? '?'}: {numberText(r.x0)} to {numberText(r.x1)} on {xName}, {numberText(
							r.y0
						)} to {numberText(r.y1)} on {yName}</title
					>
				</rect>
			{/each}
			{#each ruleSegments as s, i (i)}
				<line class="rule" x1={sx(s[0].x)} y1={sy(s[0].y)} x2={sx(s[1].x)} y2={sy(s[1].y)} />
			{/each}
			{#if segment}
				<line
					class="lsq"
					x1={sx(segment[0].x)}
					y1={sy(segment[0].y)}
					x2={sx(segment[1].x)}
					y2={sy(segment[1].y)}
				/>
			{/if}
		</g>
		<g class="axes">
			{#each xTicks as t (t)}
				<line class="tick" x1={sx(t)} x2={sx(t)} y1={H - M.bottom} y2={H - M.bottom + 4} />
				<text class="tick-label" x={sx(t)} y={H - M.bottom + 15} text-anchor="middle"
					>{numberText(t)}</text
				>
			{/each}
			{#each yTicks as t (t)}
				<line class="tick" x1={M.left - 4} x2={M.left} y1={sy(t)} y2={sy(t)} />
				<text
					class="tick-label"
					x={M.left - 7}
					y={sy(t)}
					text-anchor="end"
					dominant-baseline="central">{numberText(t)}</text
				>
			{/each}
			<text class="axis-label" x={(M.left + W - M.right) / 2} y={H - 6} text-anchor="middle"
				>{xName}</text
			>
			<text
				class="axis-label"
				transform="translate(12 {(M.top + H - M.bottom) / 2}) rotate(-90)"
				text-anchor="middle">{yName}</text
			>
		</g>
		<g class="points">
			{#each testPoints as p, i (`t${i}`)}
				{@const t = tone(p.label)}
				<path
					class="pt test"
					style={t !== null ? `--c: var(--tok-${t})` : ''}
					d={marker(shapeOf(p.label), sx(p.x), sy(p.y), 4)}
				>
					<title>Test {p.id}: {xName} {numberText(p.x)}, {yName} {numberText(p.y)}, {p.label}</title
					>
				</path>
			{/each}
			{#each points as p, i (i)}
				{@const t = tone(p.label)}
				<path
					class="pt"
					style={t !== null ? `--c: var(--tok-${t})` : ''}
					d={marker(shapeOf(p.label), sx(p.x), sy(p.y))}
				>
					<title>{p.id}: {xName} {numberText(p.x)}, {yName} {numberText(p.y)}, {p.label}</title>
				</path>
			{/each}
		</g>
	</svg>
	<figcaption>
		<ul class="legend" aria-label="Legend">
			{#each classes as c, k (c)}
				<li>
					<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
						<rect
							class="sw-region"
							style="--c-soft: var(--tok-{classTone(k)}-soft)"
							x="0"
							y="0"
							width="16"
							height="16"
							rx="3"
						/>
						<path class="pt" style="--c: var(--tok-{classTone(k)})" d={marker(k, 8, 8, 4.5)} />
					</svg>
					{c}
				</li>
			{/each}
			{#if testPoints.length}
				<li>
					<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
						<path class="pt test" d={marker(0, 8, 8, 4)} />
					</svg>
					test points (hollow)
				</li>
			{/if}
			{#if segment}
				<li>
					<svg width="22" height="10" aria-hidden="true"
						><line class="lsq" x1="1" y1="5" x2="21" y2="5" /></svg
					> least-squares line
				</li>
			{/if}
			{#if ruleSegments.length}
				<li>
					<svg width="22" height="10" aria-hidden="true"
						><line class="rule" x1="1" y1="5" x2="21" y2="5" /></svg
					> true boundary
				</li>
			{/if}
		</ul>
	</figcaption>
</figure>

<style>
	.region-plot {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		max-width: 520px;
		height: auto;
	}
	.frame {
		fill: var(--surface);
		stroke: var(--border-strong);
	}
	.region {
		fill: var(--c-soft, var(--surface-2));
		stroke: var(--edge);
		stroke-width: 1;
	}
	.rule {
		stroke: var(--text-2);
		stroke-width: 1.5;
		stroke-dasharray: 5 4;
	}
	.lsq {
		stroke: var(--text);
		stroke-width: 2;
	}
	.tick {
		stroke: var(--border-strong);
	}
	.tick-label,
	.axis-label {
		fill: var(--text-2);
		font-family: var(--font-sans);
		font-size: 11px;
	}
	.axis-label {
		font-size: 12px;
		font-weight: 600;
	}
	.pt {
		fill: var(--c, var(--text-2));
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.pt.test {
		fill: var(--surface);
		stroke: var(--c, var(--text-2));
		stroke-width: 1.5;
	}
	.sw-region {
		fill: var(--c-soft);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.legend svg {
		width: auto;
	}
</style>
