<!--
@component
The proximity matrix at a step of agglomerative clustering (Clustering,
slides 34, 41): one row and column per current cluster, ordered by smallest
point. A merge step marks the smallest entry (and entries tied with it); an
update step marks the merged cluster's new row and column.
-->
<script lang="ts">
	import { fixed } from '$lib/tools/k-means/format';
	import { headerOf, matrixMarks, type HierRun } from './view';

	interface Props {
		run: HierRun;
		step: number;
		digits: number;
		/** Name of the scrolling region (pages with several matrices tell them apart). */
		label?: string;
	}

	let { run, step, digits, label = 'Proximity matrix' }: Props = $props();

	const s = $derived(run.result.steps[step]);
	const marks = $derived(matrixMarks(run, step));
	const isPick = (i: number, j: number) =>
		!!marks.pair &&
		((marks.pair[0] === i && marks.pair[1] === j) || (marks.pair[0] === j && marks.pair[1] === i));
	const isTie = (i: number, j: number) =>
		marks.ties.some(([a, b]) => (a === i && b === j) || (a === j && b === i));
	const isFresh = (i: number, j: number) =>
		marks.fresh !== null && i !== j && (i === marks.fresh || j === marks.fresh);
	const cellText = (i: number, j: number, v: number) => (i === j ? '0' : fixed(v, digits));
</script>

{#if s}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="matrix-wrap" tabindex="0" role="region" aria-label={label}>
		<table class="matrix">
			<caption class="visually-hidden">
				Proximity matrix with {s.active.length} cluster{s.active.length === 1 ? '' : 's'}
			</caption>
			<thead>
				<tr>
					<th scope="col"><span class="visually-hidden">Cluster</span></th>
					{#each s.active as id, j (id)}
						<th scope="col" class={{ fresh: marks.fresh === j, pick: marks.pair?.includes(j) }}
							>{headerOf(run, id)}</th
						>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each s.matrix as row, i (s.active[i])}
					<tr>
						<th scope="row" class={{ fresh: marks.fresh === i, pick: marks.pair?.includes(i) }}
							>{headerOf(run, s.active[i])}</th
						>
						{#each row as v, j (j)}
							<td
								class={{
									diag: i === j,
									pick: isPick(i, j),
									tie: isTie(i, j),
									fresh: isFresh(i, j),
									upper: j > i
								}}
							>
								{cellText(i, j, v)}{#if isPick(i, j)}<span class="visually-hidden">
										(smallest)</span
									>{:else if isTie(i, j)}<span class="visually-hidden"> (tied)</span>{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

<style>
	.matrix-wrap {
		/* Contains visually hidden text, which is absolutely positioned. */
		position: relative;
		max-width: 100%;
		overflow-x: auto;
	}
	.matrix {
		border-collapse: separate;
		border-spacing: 0;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 4px 8px;
		border-bottom: 1px solid var(--border);
		text-align: right;
		white-space: nowrap;
	}
	thead th {
		color: var(--text-2);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		font-weight: 600;
		text-align: right;
	}
	tbody th {
		color: var(--text-2);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		font-weight: 600;
		text-align: left;
	}
	@media (max-width: 480px) {
		th,
		td {
			padding: 3px 5px;
		}
	}
	td.diag {
		color: var(--text-3);
	}
	td.upper:not(.pick):not(.tie):not(.fresh) {
		color: var(--text-2);
	}
	td.pick {
		background: var(--active-soft);
		color: var(--text);
		font-weight: 700;
		box-shadow: inset 0 0 0 2px var(--active);
	}
	td.tie {
		box-shadow: inset 0 0 0 1.5px var(--active);
		border-style: dashed;
	}
	td.fresh {
		background: var(--accept-soft);
		font-weight: 600;
	}
	th.fresh {
		color: var(--accept);
	}
	th.pick {
		color: var(--text);
	}
</style>
