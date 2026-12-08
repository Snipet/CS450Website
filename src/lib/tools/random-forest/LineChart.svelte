<!--
@component
Error rates against a whole-number x (number of trees, or m): one line per
series, optional dashed reference lines, and labelled marks on the x axis.
The numbers are also listed in a table.
-->
<script lang="ts">
	import Disclosure from '$lib/components/ui/Disclosure.svelte';
	import { polyline, scale, ticks } from '$lib/tools/decision-tree/plots';
	import { pct } from '$lib/tools/ensembles/format';

	interface Series {
		name: string;
		tone: number;
		points: readonly { x: number; y: number | null }[];
	}

	interface Props {
		series: readonly Series[];
		/** Horizontal reference lines. */
		references?: readonly { name: string; y: number }[];
		/** Labelled positions on the x axis. */
		marks?: readonly { x: number; label: string }[];
		xLabel: string;
		ariaLabel: string;
	}

	let { series, references = [], marks = [], xLabel, ariaLabel }: Props = $props();

	const W = 460;
	const H = 250;
	const M = { left: 46, right: 14, top: 12, bottom: 54 };
	const xs = $derived(series.flatMap((s) => s.points.map((p) => p.x)));
	const x0 = $derived(Math.min(...xs, 1));
	const x1 = $derived(Math.max(...xs, x0 + 1));
	const yMax = $derived(
		Math.min(
			1,
			Math.max(
				0.1,
				...series.flatMap((s) => s.points.map((p) => p.y ?? 0)),
				...references.map((r) => r.y)
			) * 1.15
		)
	);
	const sx = $derived(scale(x0, x1, M.left, W - M.right));
	const sy = $derived(scale(0, yMax, H - M.bottom, M.top));
	const xTicks = $derived(ticks(x0, x1, 6).filter((t) => Number.isInteger(t)));
	const yTicks = $derived(ticks(0, yMax, 4));
	const drawn = (s: Series) => s.points.filter((p): p is { x: number; y: number } => p.y !== null);
	const rows = $derived(
		[...new Set(xs)]
			.sort((a, b) => a - b)
			.map((x) => ({
				x,
				values: series.map((s) => s.points.find((p) => p.x === x)?.y ?? null)
			}))
	);
</script>

<div class="chart">
	<figure>
		<svg viewBox="0 0 {W} {H}" role="img" aria-label={ariaLabel}>
			{#each yTicks as t (t)}
				<line class="grid" x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} />
				<text class="tick" x={M.left - 6} y={sy(t)} text-anchor="end" dominant-baseline="central"
					>{pct(t, 0)}</text
				>
			{/each}
			{#each xTicks as t (t)}
				<text class="tick" x={sx(t)} y={H - M.bottom + 15} text-anchor="middle">{t}</text>
			{/each}
			<line class="axis" x1={M.left} x2={W - M.right} y1={sy(0)} y2={sy(0)} />
			<text class="label" x={(M.left + W - M.right) / 2} y={H - 22} text-anchor="middle"
				>{xLabel}</text
			>
			{#each marks as m (m.label)}
				<line class="mark" x1={sx(m.x)} x2={sx(m.x)} y1={M.top} y2={sy(0)} />
				<text
					class="mark-label"
					x={sx(m.x)}
					y={H - 6}
					text-anchor={sx(m.x) > W - M.right - 30
						? 'end'
						: sx(m.x) < M.left + 30
							? 'start'
							: 'middle'}>{m.label}</text
				>
			{/each}
			{#each references as r (r.name)}
				<line class="reference" x1={M.left} x2={W - M.right} y1={sy(r.y)} y2={sy(r.y)} />
			{/each}
			{#each series as s (s.name)}
				<polyline
					class="line"
					style="--c: var(--tok-{s.tone})"
					points={polyline(drawn(s), sx, sy)}
				/>
				{#if drawn(s).length <= 12}
					{#each drawn(s) as p (p.x)}
						<circle
							class="dot"
							style="--c: var(--tok-{s.tone})"
							cx={sx(p.x)}
							cy={sy(p.y)}
							r="3.5"
						/>
					{/each}
				{/if}
			{/each}
		</svg>
		<figcaption>
			{#each series as s (s.name)}
				<span class="key"
					><span class="swatch" style="--c: var(--tok-{s.tone})"></span>{s.name}</span
				>
			{/each}
			{#each references as r (r.name)}
				<span class="key"><span class="swatch dashed"></span>{r.name}: {pct(r.y)}</span>
			{/each}
		</figcaption>
	</figure>
	<Disclosure summary="Show the numbers" openSummary="Hide the numbers">
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="table-scroll" tabindex="0" role="region" aria-label="The numbers of the chart">
			<table class="data-table">
				<thead>
					<tr>
						<th scope="col">{xLabel}</th>
						{#each series as s (s.name)}<th scope="col" class="num">{s.name}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each rows as r (r.x)}
						<tr>
							<th scope="row">{r.x}</th>
							{#each r.values as v, i (i)}<td class="num">{v === null ? '–' : pct(v)}</td>{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</Disclosure>
</div>

<style>
	.chart,
	figure {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		max-width: 540px;
		height: auto;
	}
	.grid {
		stroke: var(--border);
	}
	.axis {
		stroke: var(--border-strong);
	}
	.tick,
	.label,
	.mark-label {
		fill: var(--text-2);
		font-family: var(--font-sans);
		font-size: 11px;
	}
	.label {
		font-size: 12px;
		font-weight: 600;
	}
	.mark {
		stroke: var(--active);
		stroke-dasharray: 3 3;
	}
	.mark-label {
		fill: var(--text);
		font-weight: 600;
	}
	.reference {
		stroke: var(--text-3);
		stroke-width: 1.5;
		stroke-dasharray: 6 4;
	}
	.line {
		fill: none;
		stroke: var(--c);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.dot {
		fill: var(--c);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	figcaption {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
	.swatch {
		display: inline-block;
		width: 18px;
		border-top: 2px solid var(--c);
	}
	.swatch.dashed {
		border-top: 2px dashed var(--text-3);
	}
</style>
