<!--
@component
The k-fold cross-validation diagram (Decision Trees, slide 91): one row per
round, one column per fold; round r holds out fold r ("score") and trains on
the others ("train"). Rounds already run show their score; the current round
is outlined.
-->
<script lang="ts">
	import { formatNumber, type CrossValidation } from '$lib/theory/learning';

	interface Props {
		cv: CrossValidation;
		/** The step: 0 the split, r round r, k + 1 the average. */
		step: number;
	}

	let { cv, step }: Props = $props();
	const k = $derived(cv.folds.k);
	const compact = $derived(k > 6);
</script>

<div class="folds" class:compact style="--k: {k}">
	<table>
		<caption class="visually-hidden">
			Rounds of {k}-fold cross-validation: the held-out fold of each round and its score
		</caption>
		<thead>
			<tr>
				<td></td>
				{#each cv.folds.folds as f, j (j)}
					<th scope="col">
						<span class="fold-name">{compact ? `F${j + 1}` : `Fold ${j + 1}`}</span>
						<span class="size">{f.length}</span>
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each cv.rounds as r, i (i)}
				{@const done = step > i}
				<tr class:current={step === i + 1} class:pending={step <= i}>
					<th scope="row">{compact ? `R${i + 1}` : `Round ${i + 1}`}</th>
					{#each Array.from(cv.folds.folds.keys()) as j (j)}
						{#if j === i}
							<td class="held">
								{done ? formatNumber(r.accuracy, 2) : 'score'}
							</td>
						{:else}
							<td class="train">{compact ? '' : 'train'}</td>
						{/if}
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
	<ul class="legend" aria-label="Legend">
		<li><span class="swatch train"></span> train</li>
		<li><span class="swatch held"></span> held out (scored)</li>
	</ul>
</div>

<style>
	.folds {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	table {
		border-collapse: separate;
		border-spacing: 4px;
		width: 100%;
		max-width: calc(6rem + var(--k) * 5rem);
		table-layout: fixed;
		font-size: var(--text-sm);
	}
	thead td {
		width: 4.6rem;
	}
	.compact thead td {
		width: 2.2rem;
	}
	th {
		font-weight: 500;
		color: var(--text-2);
		white-space: nowrap;
	}
	thead th {
		text-align: center;
	}
	.fold-name,
	.size {
		display: block;
	}
	.size {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 400;
	}
	tbody th {
		text-align: left;
	}
	td.train,
	td.held {
		height: 2rem;
		border-radius: var(--radius-sm);
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	td.train {
		background: var(--info);
		color: var(--surface);
	}
	td.held {
		background: var(--tok-2);
		color: var(--surface);
		font-weight: 700;
	}
	.compact td.held {
		font-size: var(--text-xs);
	}
	tr.pending td {
		opacity: 0.45;
	}
	tr.current td {
		outline: 2px solid var(--active);
		outline-offset: 1px;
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
		align-items: center;
		gap: var(--space-1);
	}
	.swatch {
		display: inline-block;
		width: 14px;
		height: 14px;
		border-radius: 3px;
	}
	.swatch.train {
		background: var(--info);
	}
	.swatch.held {
		background: var(--tok-2);
	}
</style>
