<!--
@component
The experiences of the current and previous episode, laid out as on slide 32: Episode,
Experience, Update, New value. Rows whose update changes nothing are gray; the step just
taken is highlighted.
-->
<script lang="ts">
	import type { LogRow } from './view';

	interface Props {
		rows: readonly LogRow[];
		hidden: number;
	}

	let { rows, hidden }: Props = $props();

	let wrap = $state<HTMLElement>();
	// Keep the latest row in view (the log grows at the bottom).
	$effect(() => {
		if (wrap && rows.length) wrap.scrollTop = wrap.scrollHeight;
	});
</script>

{#if !rows.length}
	<p class="empty">No experience yet: step forward to take the first action.</p>
{:else}
	{#if hidden}
		<p class="hidden-note">
			{hidden} earlier step{hidden === 1 ? '' : 's'} of these episodes not shown.
		</p>
	{/if}
	<div class="table-wrap" bind:this={wrap}>
		<table>
			<thead>
				<tr>
					<th scope="col">Episode</th>
					<th scope="col">Experience</th>
					<th scope="col">Update</th>
					<th scope="col">New value</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as row (row.step.index)}
					<tr class={{ unchanged: row.unchanged, current: row.current }}>
						<td class="ep">{row.step.episode}</td>
						<td>{row.experience}</td>
						<td class="mono">{row.update}</td>
						<td>{row.result}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

<style>
	.empty,
	.hidden-note {
		margin: 0 0 var(--space-2);
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.table-wrap {
		overflow-x: auto;
		max-height: 420px;
		overflow-y: auto;
	}
	table {
		min-width: 100%;
		font-size: var(--text-sm);
	}
	th,
	td {
		padding: 4px 8px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}
	.ep,
	thead th {
		white-space: nowrap;
	}
	thead th {
		position: sticky;
		top: 0;
		background: var(--surface);
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.ep {
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	.mono {
		font-family: var(--font-mono);
		font-size: 0.92em;
	}
	tr.unchanged td {
		color: var(--text-3);
	}
	tr:not(.unchanged) td:last-child {
		font-weight: 600;
	}
	tr.current td {
		background: var(--active-soft);
	}
</style>
