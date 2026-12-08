<!--
@component
A two-variable joint table as a grid with the sums in the margins: each row
sum is a marginal of the first variable, each column sum one of the second
(marginalization, slide 18). The entry being summed is marked.
-->
<script lang="ts">
	import { marginal, type JointDistribution } from '$lib/theory/probability';
	import { fmt } from './view';

	interface Props {
		joint: JointDistribution;
		texts: readonly string[];
		/** Atomic events being summed. */
		activeRows?: readonly number[];
		/** The marginal entry being computed: a row sum or a column sum. */
		activeSum?: { axis: 'row' | 'col'; index: number } | null;
	}

	let { joint, texts, activeRows = [], activeSum = null }: Props = $props();

	const v1 = $derived(joint.variables[0]);
	const v2 = $derived(joint.variables[1]);
	const rowSums = $derived(marginal(joint, [v1.name]).entries);
	const colSums = $derived(marginal(joint, [v2.name]).entries);
	const active = $derived(new Set(activeRows));
	const cell = (i: number, j: number) => i * v2.values.length + j;
</script>

<div class="scroll">
	<table>
		<thead>
			<tr>
				<th scope="col" class="corner">{v1.name} \ {v2.name}</th>
				{#each v2.values as y (y)}
					<th scope="col">{y}</th>
				{/each}
				<th scope="col" class="margin">P({v1.name})</th>
			</tr>
		</thead>
		<tbody>
			{#each v1.values as x, i (x)}
				<tr>
					<th scope="row">{x}</th>
					{#each v2.values as y, j (y)}
						<td class:active={active.has(cell(i, j))}>{texts[cell(i, j)]}</td>
					{/each}
					<td class="margin" class:current={activeSum?.axis === 'row' && activeSum.index === i}
						>{fmt(rowSums[i].value)}</td
					>
				</tr>
			{/each}
			<tr class="sums">
				<th scope="row">P({v2.name})</th>
				{#each v2.values as y, j (y)}
					<td class="margin" class:current={activeSum?.axis === 'col' && activeSum.index === j}
						>{fmt(colSums[j].value)}</td
					>
				{/each}
				<td class="margin total">1</td>
			</tr>
		</tbody>
	</table>
</div>

<style>
	.scroll {
		max-width: 100%;
		overflow-x: auto;
	}
	table {
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 3px var(--space-2);
		border: 1px solid var(--border);
		text-align: right;
		white-space: nowrap;
	}
	th {
		background: var(--surface-2);
		font-weight: 600;
	}
	.corner {
		color: var(--text-2);
		font-weight: 500;
		text-align: left;
	}
	.margin {
		background: var(--surface-2);
		color: var(--text-2);
	}
	td.active {
		background: var(--active-soft);
		font-weight: 600;
	}
	td.current {
		background: var(--active);
		color: var(--accent-contrast);
		font-weight: 700;
	}
	.total {
		color: var(--text-3);
	}
</style>
