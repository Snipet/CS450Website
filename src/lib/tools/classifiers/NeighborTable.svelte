<!--
@component
The training examples ranked by distance to the query at a k-NN step: the k
nearest (taken or still to take), a few beyond k, the vote so far, and the
prediction at the last step.
-->
<script lang="ts">
	import { formatNumber } from '$lib/theory/learning';
	import { classColor, classShape, markerPath } from './plot';
	import type { KnnRun, NeighborRow } from './view';

	interface Props {
		run: KnnRun;
		rows: NeighborRow[];
		step: number;
	}

	let { run, rows, step }: Props = $props();

	const current = $derived(run.steps[Math.max(0, Math.min(step, run.steps.length - 1))]);
	const done = $derived(current?.kind === 'vote');
	const most = $derived(Math.max(1, ...(current?.votes.map((v) => v.count) ?? [1])));
	const classIndex = (label: string) => run.set.classes.indexOf(label);
</script>

<div class="neighbors">
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="table-wrap" tabindex="0" role="region" aria-label="Ranked neighbors">
		<table>
			<caption class="visually-hidden">Training examples ranked by distance to the query</caption>
			<thead>
				<tr>
					<th scope="col">Rank</th>
					<th scope="col">Example</th>
					<th scope="col">Class</th>
					<th scope="col" class="num">Distance</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as r (r.index)}
					<tr class={r.status}>
						<td class="num">{r.rank}</td>
						<td>{r.name}</td>
						<td>
							<span class="cls">
								<svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
									<path
										d={markerPath(classShape(classIndex(r.label)), 7, 7, 10)}
										fill={classColor(r.label, classIndex(r.label))}
									/>
								</svg>
								{r.label}
							</span>
						</td>
						<td class="num">{formatNumber(r.distance, 3)}</td>
					</tr>
					{#if r.rank === run.result.k && rows.length > run.result.k}
						<tr class="cut" aria-hidden="true"><td colspan="4">k = {run.result.k}</td></tr>
					{/if}
				{/each}
			</tbody>
		</table>
	</div>
	<div class="votes">
		<h3>Votes {done ? '' : 'so far'}</h3>
		<ul>
			{#each current?.votes ?? [] as v, i (v.label)}
				<li>
					<span class="vote-label">{v.label}</span>
					<span class="bar-track" aria-hidden="true">
						<span
							class="bar"
							style="width: {(v.count / most) * 100}%; background: {classColor(v.label, i)}"
						></span>
					</span>
					<span class="count">{v.count}</span>
				</li>
			{/each}
		</ul>
		{#if done}
			<p class="result">
				{#if run.result.winner !== null}
					f(x) = <strong>{run.result.winner}</strong>
				{:else}
					Tie: no class
				{/if}
			</p>
		{/if}
	</div>
</div>

<style>
	.neighbors {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.table-wrap {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-sm);
	}
	th {
		text-align: left;
		font-weight: 600;
		color: var(--text-2);
		border-bottom: 1px solid var(--border-strong);
		padding: var(--space-1) var(--space-2);
	}
	td {
		padding: var(--space-1) var(--space-2);
		border-bottom: 1px solid var(--border);
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	tr.taken td {
		background: var(--active-soft);
	}
	tr.pending td {
		color: var(--text-2);
	}
	tr.outside td {
		color: var(--text-3);
	}
	tr.cut td {
		padding: 2px var(--space-2);
		border-bottom: 2px dashed var(--border-strong);
		color: var(--text-3);
		font-size: var(--text-xs);
		text-align: right;
	}
	.cls {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
	.cls svg {
		flex: none;
	}
	@media (max-width: 480px) {
		table {
			font-size: var(--text-xs);
		}
		th,
		td {
			padding: var(--space-1);
		}
	}
	.votes h3 {
		margin: 0 0 var(--space-2);
		font-size: var(--text-base);
	}
	.votes ul {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.votes li {
		display: grid;
		grid-template-columns: minmax(5rem, auto) minmax(0, 1fr) 2rem;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
	}
	.vote-label {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.bar-track {
		height: 10px;
		border-radius: 4px;
		background: var(--surface-3);
		overflow: hidden;
	}
	.bar {
		display: block;
		height: 100%;
		border-radius: 4px;
		transition: width var(--duration) var(--ease);
	}
	.count {
		text-align: right;
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}
	.result {
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
		font-size: var(--text-sm);
	}
</style>
