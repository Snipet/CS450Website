<!--
@component
Training and test error rate against the number of nodes of the tree
(Decision Trees, slide 73), one point per depth limit; the current depth
limit is ringed. The numbers are also listed in a table.
-->
<script lang="ts">
	import Disclosure from '$lib/components/ui/Disclosure.svelte';
	import type { CurvePoint } from '$lib/theory/trees';
	import { polyline, scale, ticks } from './plots';

	interface Props {
		points: readonly CurvePoint[];
		/** The depth limit in use (null: none, the last point). */
		depth: number | null;
	}

	let { points, depth }: Props = $props();

	const W = 440;
	const H = 240;
	const M = { left: 44, right: 96, top: 12, bottom: 38 };
	const maxNodes = $derived(Math.max(1, ...points.map((p) => p.nodes)));
	const maxErr = $derived(
		Math.min(1, Math.max(0.1, ...points.map((p) => Math.max(p.training, p.test))) * 1.1)
	);
	const sx = $derived(scale(0, maxNodes, M.left, W - M.right));
	const sy = $derived(scale(0, maxErr, H - M.bottom, M.top));
	const xTicks = $derived(ticks(0, maxNodes, 5));
	const yTicks = $derived(ticks(0, maxErr, 4));
	const current = $derived(
		depth === null
			? points[points.length - 1]
			: (points.find((p) => p.maxDepth === depth) ?? points[points.length - 1])
	);
	const series = $derived([
		{ key: 'training' as const, name: 'Training error', tone: 0 },
		{ key: 'test' as const, name: 'Test error', tone: 3 }
	]);
	const pct = (x: number) => `${Math.round(x * 1000) / 10}%`;
	const last = $derived(points[points.length - 1]);
	const ends = $derived.by(() => {
		if (!last) return [];
		const a = sy(last.training);
		const b = sy(last.test);
		const gap = 14;
		if (Math.abs(a - b) >= gap) return [a, b];
		const mid = (a + b) / 2;
		return a <= b ? [mid - gap / 2, mid + gap / 2] : [mid + gap / 2, mid - gap / 2];
	});
</script>

<figure class="error-curve">
	<svg
		viewBox="0 0 {W} {H}"
		role="img"
		aria-label="Training and test error rate against the number of nodes, for depth limits 0 to {last?.maxDepth ??
			0}."
	>
		{#each yTicks as t (t)}
			<line class="grid" x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} />
			<text
				class="tick-label"
				x={M.left - 6}
				y={sy(t)}
				text-anchor="end"
				dominant-baseline="central">{pct(t)}</text
			>
		{/each}
		{#each xTicks as t (t)}
			<text class="tick-label" x={sx(t)} y={H - M.bottom + 15} text-anchor="middle">{t}</text>
		{/each}
		<line class="axis" x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} />
		<text class="axis-label" x={(M.left + W - M.right) / 2} y={H - 6} text-anchor="middle"
			>Number of nodes</text
		>
		{#each series as s (s.key)}
			<polyline
				class="series"
				style="--c: var(--tok-{s.tone})"
				points={polyline(
					points.map((p) => ({ x: p.nodes, y: p[s.key] })),
					sx,
					sy
				)}
			/>
			{#each points as p (p.maxDepth)}
				<circle
					class="dot"
					style="--c: var(--tok-{s.tone})"
					cx={sx(p.nodes)}
					cy={sy(p[s.key])}
					r="3.5"
				>
					<title>{s.name} {pct(p[s.key])} at depth limit {p.maxDepth} ({p.nodes} nodes)</title>
				</circle>
			{/each}
		{/each}
		{#if current}
			{#each series as s (s.key)}
				<circle class="ring" cx={sx(current.nodes)} cy={sy(current[s.key])} r="7" />
			{/each}
		{/if}
		{#if last}
			{#each series as s, i (s.key)}
				<text class="end-label" x={sx(last.nodes) + 8} y={ends[i]} dominant-baseline="central"
					>{s.name}</text
				>
			{/each}
		{/if}
	</svg>
	<Disclosure summary="Show the numbers" openSummary="Hide the numbers">
		<div class="table-scroll">
			<table>
				<thead>
					<tr>
						<th scope="col">Depth limit</th>
						<th scope="col">Nodes</th>
						<th scope="col">Leaves</th>
						<th scope="col">Training error</th>
						<th scope="col">Test error</th>
					</tr>
				</thead>
				<tbody>
					{#each points as p (p.maxDepth)}
						<tr class={{ current: p === current }}>
							<td>{p.maxDepth}</td>
							<td>{p.nodes}</td>
							<td>{p.leaves}</td>
							<td>{pct(p.training)}</td>
							<td>{pct(p.test)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</Disclosure>
</figure>

<style>
	.error-curve {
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
	.grid {
		stroke: var(--border);
	}
	.axis {
		stroke: var(--border-strong);
	}
	.tick-label,
	.axis-label,
	.end-label {
		fill: var(--text-2);
		font-family: var(--font-sans);
		font-size: 11px;
	}
	.axis-label {
		font-weight: 600;
		font-size: 12px;
	}
	.end-label {
		fill: var(--text);
		font-weight: 600;
	}
	.series {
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
	.ring {
		fill: none;
		stroke: var(--active);
		stroke-width: 2;
	}
	.table-scroll {
		overflow-x: auto;
	}
	table {
		border-collapse: collapse;
		font-size: var(--text-xs);
	}
	th,
	td {
		padding: 2px var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	th {
		color: var(--text-2);
	}
	tr.current td {
		background: var(--active-soft);
		font-weight: 600;
	}
</style>
