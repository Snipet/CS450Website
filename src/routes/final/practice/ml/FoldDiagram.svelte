<!--
@component
The k-fold cross-validation diagram of Decision Trees slide 91, sized for a
narrow column: one row per round, one column per fold; round r holds out
fold r (scored) and trains on the others. Each round's held-out score is
written at the end of its row, and one round can be outlined.
-->
<script lang="ts">
	interface Props {
		k: number;
		/** Score of each round on its held-out fold, already formatted. */
		scores: readonly string[];
		/** The round to outline (1-based). */
		round?: number;
	}

	let { k, scores, round }: Props = $props();
	const folds = $derived([...Array(k).keys()]);
</script>

<div class="diagram">
	<table style="--k: {k}">
		<caption class="visually-hidden">
			Rounds of {k}-fold cross-validation: the fold each round holds out and its score
		</caption>
		<colgroup>
			<col class="c-round" />
			<col span={k} />
			<col class="c-score" />
		</colgroup>
		<thead>
			<tr>
				<td></td>
				<th scope="colgroup" colspan={k} class="group">Fold</th>
				<td></td>
			</tr>
			<tr>
				<th scope="col" class="round">Round</th>
				{#each folds as j (j)}<th scope="col" class="fold">{j + 1}</th>{/each}
				<th scope="col" class="score">Score</th>
			</tr>
		</thead>
		<tbody>
			{#each folds as r (r)}
				<tr class={{ asked: round === r + 1 }}>
					<th scope="row" class="round">{r + 1}</th>
					{#each folds as j (j)}
						<td class={j === r ? 'held' : 'train'}>
							<span class="visually-hidden">{j === r ? 'held out' : 'train'}</span>
						</td>
					{/each}
					<td class="score">{scores[r]}</td>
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
	.diagram {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		width: 100%;
	}
	table {
		width: 100%;
		max-width: calc(6rem + var(--k) * 2.6rem);
		border-collapse: separate;
		border-spacing: 2px;
		table-layout: fixed;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th {
		color: var(--text-2);
		font-weight: 500;
	}
	.group,
	.fold {
		font-size: var(--text-xs);
		text-align: center;
	}
	.c-round {
		width: 3rem;
	}
	.c-score {
		width: 2.7rem;
	}
	.round {
		text-align: left;
		white-space: nowrap;
	}
	thead .round,
	thead .score {
		font-size: var(--text-xs);
	}
	.score {
		text-align: right;
		font-family: var(--font-mono);
	}
	thead .score {
		font-family: inherit;
	}
	td.train,
	td.held {
		height: 1.2rem;
		border-radius: 3px;
	}
	td.train {
		background: var(--info);
	}
	td.held {
		background: var(--tok-2);
	}
	tr.asked td.train,
	tr.asked td.held {
		outline: 2px solid var(--active);
		outline-offset: 1px;
	}
	tr.asked .round,
	tr.asked .score {
		font-weight: 700;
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
