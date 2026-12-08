<!--
@component
The mammal records (slide 75 training set or slide 76 test set) with M1's
and M2's predictions; mislabeled records and errors are marked, the current
record highlighted.
-->
<script lang="ts">
	import { M1, M2, classifyMammal, type MammalRecord } from '$lib/theory/learning';

	interface Props {
		records: readonly MammalRecord[];
		current: number;
		caption: string;
	}

	let { records, current, caption }: Props = $props();
	const rows = $derived(
		records.map((r) => ({ r, m1: classifyMammal(M1, r), m2: classifyMammal(M2, r) }))
	);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="scroll" tabindex="0" role="region" aria-label={caption}>
	<table>
		<caption class="visually-hidden">{caption}</caption>
		<thead>
			<tr>
				<th scope="col">Name</th>
				<th scope="col">Body Temp.</th>
				<th scope="col">Gives Birth</th>
				<th scope="col">4 legged</th>
				<th scope="col">Hibernates</th>
				<th scope="col">Class (Mammal?)</th>
				<th scope="col">M1</th>
				<th scope="col">M2</th>
			</tr>
		</thead>
		<tbody>
			{#each rows as { r, m1, m2 }, i (r.name)}
				<tr class:current={i === current}>
					<th scope="row">{r.name}</th>
					<td>{r.bodyTemp}</td>
					<td>{r.givesBirth}</td>
					<td>{r.fourLegged}</td>
					<td>{r.hibernates}</td>
					<td class:mislabeled={r.mislabeled}>
						{r.mammal}{#if r.mislabeled}<span class="flag"> (mislabeled)</span>{/if}
					</td>
					<td class:wrong={!m1.correct}>{m1.predicted}{m1.correct ? '' : ' ✗'}</td>
					<td class:wrong={!m2.correct}>{m2.predicted}{m2.correct ? '' : ' ✗'}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.scroll {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-sm);
	}
	thead th {
		text-align: left;
		font-weight: 600;
		color: var(--surface);
		background: var(--info);
		padding: var(--space-1) var(--space-2);
		white-space: nowrap;
	}
	tbody th {
		text-align: left;
		font-weight: 500;
		white-space: nowrap;
	}
	tbody th,
	td {
		padding: var(--space-1) var(--space-2);
		border-bottom: 1px solid var(--border);
	}
	tr.current th,
	tr.current td {
		background: var(--active-soft);
	}
	.mislabeled {
		color: var(--reject);
		font-weight: 600;
	}
	.flag {
		font-weight: 400;
		font-size: var(--text-xs);
	}
	.wrong {
		color: var(--reject);
		font-weight: 700;
	}
</style>
