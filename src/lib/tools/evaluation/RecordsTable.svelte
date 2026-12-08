<!--
@component
Test records with the actual class y_i, the prediction ŷ_i, and the indicator
I(y_i ≠ ŷ_i) (Decision Trees, slide 62); records not yet tallied are dimmed
and the record of the current step is marked.
-->
<script lang="ts">
	import type { RecordSet } from '$lib/theory/learning';

	interface Props {
		data: RecordSet;
		/** Records tallied so far. */
		step: number;
	}

	let { data, step }: Props = $props();
	const named = $derived(data.records.some((r) => r.name !== undefined));
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="scroll" tabindex="0" role="region" aria-label="Test records">
	<table>
		<caption class="visually-hidden">Test records with actual and predicted classes</caption>
		<thead>
			<tr>
				<th scope="col" class="num">i</th>
				{#if named}<th scope="col">Name</th>{/if}
				<th scope="col">y<sub>i</sub> actual</th>
				<th scope="col">ŷ<sub>i</sub> predicted</th>
				<th scope="col" class="num">I(y<sub>i</sub> ≠ ŷ<sub>i</sub>)</th>
			</tr>
		</thead>
		<tbody>
			{#each data.records as r, i (i)}
				<tr
					class:pending={i >= step}
					class:current={i === step - 1}
					class:wrong={r.actual !== r.predicted}
				>
					<td class="num">{i + 1}</td>
					{#if named}<td>{r.name ?? ''}</td>{/if}
					<td>{r.actual}</td>
					<td>{r.predicted}</td>
					<td class="num ind">{r.actual === r.predicted ? 0 : 1}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.scroll {
		max-height: 24rem;
		overflow: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-sm);
	}
	thead th {
		position: sticky;
		top: 0;
		background: var(--surface);
		text-align: left;
		font-weight: 600;
		color: var(--text-2);
		border-bottom: 1px solid var(--border-strong);
		padding: var(--space-1) var(--space-2);
		white-space: nowrap;
	}
	td {
		padding: 2px var(--space-2);
		border-bottom: 1px solid var(--border);
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	tr.wrong .ind {
		color: var(--reject);
		font-weight: 700;
	}
	tr.pending td {
		color: var(--text-3);
	}
	tr.pending .ind {
		color: var(--text-3);
		font-weight: 400;
	}
	tr.current td {
		background: var(--active-soft);
	}
</style>
