<!--
@component
Table 5.5 of the textbook (Ensemble Methods, slide 45): accuracy of a
decision tree and three ensemble methods on 24 data sets, the best of each
row marked, with column means and counts computed from the table.
-->
<script lang="ts">
	import Disclosure from '$lib/components/ui/Disclosure.svelte';
	import {
		ACCURACY_METHODS,
		TABLE_5_5,
		type AccuracyMethod,
		summarizeAccuracy
	} from '$lib/theory/trees';

	const NAMES: Record<AccuracyMethod, string> = {
		tree: 'Decision Tree (%)',
		bagging: 'Bagging (%)',
		boosting: 'Boosting (%)',
		forest: 'RF (%)'
	};
	const summary = summarizeAccuracy();
	const top = (r: (typeof TABLE_5_5)[number]) => Math.max(...ACCURACY_METHODS.map((m) => r[m]));
</script>

<div class="table55">
	<p class="facts">
		Column means: decision tree {summary.means.tree.toFixed(2)}%, bagging {summary.means.bagging.toFixed(
			2
		)}%, boosting {summary.means.boosting.toFixed(2)}%, random forest {summary.means.forest.toFixed(
			2
		)}%. Best (ties counted for each): boosting on {summary.best.boosting} data sets, random forest on
		{summary.best.forest}, bagging on {summary.best.bagging}, the single tree on {summary.best
			.tree}. Each ensemble beats the tree on {summary.above.forest} (RF), {summary.above.bagging} (bagging),
		and {summary.above.boosting} (boosting) of the 24. (Computed from the table; not on the slide.)
	</p>
	<Disclosure summary="Show Table 5.5" openSummary="Hide Table 5.5">
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="table-scroll" tabindex="0" role="region" aria-label="Table 5.5">
			<table class="data-table">
				<caption class="visually-hidden"
					>Comparing the accuracy of a decision tree classifier against three ensemble methods</caption
				>
				<thead>
					<tr>
						<th scope="col">Data Set</th>
						<th scope="col" class="num">(Attributes, Classes, Records)</th>
						{#each ACCURACY_METHODS as m (m)}<th scope="col" class="num">{NAMES[m]}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each TABLE_5_5 as r (r.name)}
						<tr>
							<th scope="row">{r.name}</th>
							<td class="num">({r.attributes}, {r.classes}, {r.records})</td>
							{#each ACCURACY_METHODS as m (m)}
								<td class={['num', { best: r[m] === top(r) }]}>{r[m].toFixed(2)}</td>
							{/each}
						</tr>
					{/each}
				</tbody>
				<tfoot>
					<tr>
						<th scope="row" colspan="2">Mean</th>
						{#each ACCURACY_METHODS as m (m)}
							<td class="num">{summary.means[m].toFixed(2)}</td>
						{/each}
					</tr>
				</tfoot>
			</table>
		</div>
		<p class="facts small">The best accuracy of each row is highlighted.</p>
	</Disclosure>
</div>

<style>
	.table55 {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	.facts {
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.facts.small {
		margin-top: var(--space-2);
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.best {
		background: var(--accept-soft);
		font-weight: 700;
	}
	tfoot th,
	tfoot td {
		border-top: 2px solid var(--border-strong);
		font-weight: 600;
	}
</style>
