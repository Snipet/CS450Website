<!--
@component
The sorted-values table of a numeric attribute at a node, laid out as
Decision Trees slide 41 (Figure 4.16): the classes and sorted values, the
split positions between them, the class counts at or below (<=) and above
(>) each position, and the weighted impurity. Class-change positions are
marked; the best is highlighted.
-->
<script lang="ts">
	import { classTone, numberText } from '$lib/theory/trees';
	import type { ThresholdTable } from './build';

	interface Props {
		table: ThresholdTable;
		classes: readonly string[];
		/** Measure name for the last row ("Gini", "Entropy", …). */
		measure: string;
		unit: string;
		decimals: number;
		/** Choose a position by hand. */
		onchoose?: (position: number) => void;
		/** The position chosen at the node, if any. */
		chosen?: number | null;
	}

	let { table, classes, measure, unit, decimals, onchoose, chosen = null }: Props = $props();

	const MAX_COLUMNS = 40;
	const shown = $derived.by(() => {
		const n = table.values.length;
		if (n <= MAX_COLUMNS) return { from: 0, to: n };
		const best = Math.max(0, table.columns.findIndex((c) => c.best) - 1);
		const from = Math.max(0, Math.min(n - MAX_COLUMNS, best - Math.floor(MAX_COLUMNS / 2)));
		return { from, to: from + MAX_COLUMNS };
	});
	const values = $derived(table.values.slice(shown.from, shown.to));
	const columns = $derived(table.columns.slice(shown.from, shown.to + 1));

	const valueClasses = (counts: readonly number[]) =>
		counts.map((c, k) => (c > 0 ? k : -1)).filter((k) => k >= 0);
	const near = (a: number | null, b: number | null) =>
		a !== null && b !== null && Math.abs(a - b) < 1e-9;
</script>

<div class="wrap">
	{#if table.values.length > MAX_COLUMNS}
		<p class="note">
			Showing {MAX_COLUMNS} of {table.values.length} values, around the best position.
		</p>
	{/if}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="scroll" role="region" tabindex="0" aria-label="Split positions (scrolls)">
		<table>
			<tbody>
				<tr class="classes">
					<th scope="row">Class</th>
					{#each values as v, i (i)}
						<td class="gap"></td>
						<td class="value">
							{#each valueClasses(v.counts) as k (k)}
								<span class="cls" style="--c: var(--tok-{classTone(k)})">{classes[k]}</span>
							{/each}
						</td>
					{/each}
					<td class="gap"></td>
				</tr>
				<tr class="values">
					<th scope="row">Sorted values</th>
					{#each values as v, i (i)}
						<td class="gap"></td>
						<td class="value num">{numberText(v.value)}{unit}</td>
					{/each}
					<td class="gap"></td>
				</tr>
				<tr class="positions">
					<th scope="row">Split positions</th>
					{#each columns as c, i (i)}
						<td class={['pos num', { best: c.best, change: c.change }]}>
							{#if c.position === null}
								{i === 0 ? 'below' : 'above'}
							{:else if onchoose}
								<button
									type="button"
									class={['choose', { chosen: near(c.position, chosen) }]}
									aria-label={`Split at ${numberText(c.position)}${unit}${near(c.position, chosen) ? ' (chosen)' : ''}`}
									onclick={() => onchoose(c.position!)}>{numberText(c.position)}</button
								>
							{:else}
								{numberText(c.position)}
							{/if}
						</td>
						{#if i < columns.length - 1}<td class="gap"></td>{/if}
					{/each}
				</tr>
				{#each classes as cls, k (cls)}
					<tr class="counts">
						<th scope="row">{cls} (&lt;=, &gt;)</th>
						{#each columns as c, i (i)}
							<td class={['pos num', { best: c.best }]}
								>{numberText(c.below[k], 3)}, {numberText(c.above[k], 3)}</td
							>
							{#if i < columns.length - 1}<td class="gap"></td>{/if}
						{/each}
					</tr>
				{/each}
				<tr class="measure">
					<th scope="row">{measure}</th>
					{#each columns as c, i (i)}
						<td class={['pos num', { best: c.best }]}>{c.weighted.toFixed(decimals)}</td>
						{#if i < columns.length - 1}<td class="gap"></td>{/if}
					{/each}
				</tr>
			</tbody>
		</table>
	</div>
	<p class="legend">
		<span class="key change"></span> the class changes between the neighbouring values
		<span class="key best"></span> best position
	</p>
</div>

<style>
	.wrap {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	.note,
	.legend {
		margin: 0;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-2);
	}
	.key {
		display: inline-block;
		width: 14px;
		height: 10px;
		border-radius: 2px;
	}
	.key.change {
		border-bottom: 3px solid var(--info);
	}
	.key.best {
		background: var(--accept-soft);
		outline: 1.5px solid var(--accept);
	}
	.scroll:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.scroll {
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
	}
	table {
		border-collapse: collapse;
		font-size: var(--text-xs);
	}
	th {
		position: sticky;
		left: 0;
		z-index: 1;
		padding: 3px var(--space-2);
		background: var(--surface-2);
		color: var(--text-2);
		font-weight: 600;
		text-align: left;
		white-space: nowrap;
	}
	td {
		padding: 3px 2px;
		text-align: center;
		white-space: nowrap;
	}
	td.gap {
		width: 4px;
		padding: 0;
	}
	.num {
		font-variant-numeric: tabular-nums;
	}
	.value {
		min-width: 2.5rem;
	}
	.values td.value {
		font-weight: 600;
		background: var(--surface-2);
	}
	.cls {
		display: block;
		color: var(--c);
		font-weight: 600;
	}
	.pos {
		min-width: 2.6rem;
		border-left: 1px solid var(--border);
		border-right: 1px solid var(--border);
	}
	.positions .pos.change {
		box-shadow: inset 0 -3px 0 var(--info);
	}
	.pos.best {
		background: var(--accept-soft);
		font-weight: 700;
	}
	.measure .pos.best {
		text-decoration: underline;
	}
	tr + tr td,
	tr + tr th {
		border-top: 1px solid var(--border);
	}
	.choose {
		padding: 1px 4px;
		border: 1px solid transparent;
		border-radius: var(--radius-sm);
		background: none;
		color: var(--accent);
		font: inherit;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
	}
	.choose:hover {
		border-color: var(--accent);
	}
	.choose:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 1px;
	}
	.choose.chosen {
		background: var(--active-soft);
		border-color: var(--active);
		color: var(--text);
	}
</style>
