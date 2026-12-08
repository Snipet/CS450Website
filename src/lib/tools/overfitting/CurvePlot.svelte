<!--
@component
Regression data with the true curve y = sin(2πx) (dashed) and the fitted
polynomial (solid), clipped to the plot.
-->
<script lang="ts">
	import {
		evalPolynomial,
		trueCurve,
		type CurveData,
		type PolynomialFit
	} from '$lib/theory/learning';
	import { sx, sy, tickLabel, type PlotFrame } from './plot';

	interface Props {
		data: CurveData;
		fit: PolynomialFit;
		frame: PlotFrame;
		ariaLabel: string;
	}

	let { data, fit, frame, ariaLabel }: Props = $props();
	const uid = $props.id();

	function path(f: (x: number) => number): string {
		const out: string[] = [];
		const n = 240;
		for (let i = 0; i <= n; i++) {
			const x = frame.bounds.x0 + ((frame.bounds.x1 - frame.bounds.x0) * i) / n;
			const y = Math.max(frame.bounds.y0 - 10, Math.min(frame.bounds.y1 + 10, f(x)));
			out.push(`${i ? 'L' : 'M'}${sx(frame, x).toFixed(1)} ${sy(frame, y).toFixed(1)}`);
		}
		return out.join('');
	}
	const truth = $derived(path(trueCurve));
	const fitted = $derived(path((x) => evalPolynomial(fit, x)));
</script>

<svg class="plot" viewBox="0 0 {frame.width} {frame.height}" role="img" aria-label={ariaLabel}>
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
	<text
		class="axis"
		x={(frame.inner.left + frame.inner.right) / 2}
		y={frame.height - 6}
		text-anchor="middle">x</text
	>
	<text
		class="axis"
		transform="translate(13 {(frame.inner.top + frame.inner.bottom) / 2}) rotate(-90)"
		text-anchor="middle">y</text
	>
	<g clip-path="url(#{uid}-clip)">
		<path d={truth} class="truth" />
		<path d={fitted} class="fit" />
		{#each data.xs as x, i (i)}
			<circle cx={sx(frame, x)} cy={sy(frame, data.ys[i])} r="4.5" class="pt">
				<title>({x}, {data.ys[i]})</title>
			</circle>
		{/each}
	</g>
</svg>
<ul class="legend" aria-label="Legend">
	<li>
		<svg width="26" height="10" aria-hidden="true"
			><line x1="1" x2="25" y1="5" y2="5" class="fit" /></svg
		>
		fitted polynomial, degree {fit.degree}
	</li>
	<li>
		<svg width="26" height="10" aria-hidden="true"
			><line x1="1" x2="25" y1="5" y2="5" class="truth" /></svg
		> true curve sin(2πx)
	</li>
	<li>
		<svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4.5" class="pt" /></svg> training
		point
	</li>
</ul>

<style>
	svg.plot {
		display: block;
		width: 100%;
		height: auto;
	}
	.legend svg {
		flex: none;
	}
	.area {
		fill: var(--surface);
	}
	.grid {
		stroke: var(--border);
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
		font-style: italic;
	}
	.truth {
		fill: none;
		stroke: var(--text-3);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.fit {
		fill: none;
		stroke: var(--tok-0);
		stroke-width: 2.5;
	}
	.pt {
		fill: var(--tok-2);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		margin: var(--space-2) 0 0;
		padding: 0;
		list-style: none;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
</style>
