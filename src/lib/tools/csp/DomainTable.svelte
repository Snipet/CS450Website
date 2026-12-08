<!--
@component
A table of domains, one column per variable and one row per stage, as in the
forward-checking figure of Constraint Satisfaction Problems (slides 29–33):
an assigned variable shows its value as one wide bar, an unassigned one its
remaining values, an empty domain a ∅. Values removed in a row can be shown
struck out.
-->
<script lang="ts">
	import type { Csp } from '$lib/theory/csp';
	import ValueChip from './ValueChip.svelte';
	import { allColors, displayName, valueTone, type DomainRow } from './view';

	interface Props {
		csp: Csp;
		rows: readonly DomainRow[];
		caption: string;
		/** Highlight these variables' columns (e.g. the variable being assigned). */
		focus?: readonly number[];
	}

	let { csp, rows, caption, focus = [] }: Props = $props();

	const compact = $derived(rows.length > 0 && allColors(rows[0].domains));
</script>

<div class="wrap">
	<table>
		<caption class="visually-hidden">{caption}</caption>
		<thead>
			<tr>
				<th scope="col"><span class="visually-hidden">Stage</span></th>
				{#each csp.variables as v, i (v.name)}
					<th scope="col" class:focus={focus.includes(i)}>{displayName(v.name)}</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each rows as row, r (r)}
				<tr class:current={row.current}>
					<th scope="row">{row.label}</th>
					{#each csp.variables as v, i (v.name)}
						{@const a = row.assigned?.[i]}
						{@const gone = row.removed?.[i] ?? []}
						<td class:focus={focus.includes(i)}>
							{#if a !== undefined}
								{@const tone = valueTone(a)}
								<span
									class="bar"
									class:color={tone !== null}
									style={tone !== null ? `--sw: var(--tok-${tone})` : undefined}
								>
									<span class:visually-hidden={tone !== null}>{a}</span>
									{#if tone !== null}<span class="visually-hidden">(assigned)</span>{/if}
								</span>
							{:else}
								<span class="values">
									{#each [...row.domains[i], ...gone.filter((x) => !row.domains[i].includes(x))] as x (x)}
										<ValueChip value={x} {compact} removed={gone.includes(x)} />
									{/each}
									{#if row.domains[i].length === 0}
										<span class="empty" title="Empty domain"
											>∅<span class="visually-hidden"> (empty domain)</span></span
										>
									{/if}
								</span>
							{/if}
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	/* width 0 + min-width 100%: the table scrolls inside instead of widening the page. */
	.wrap {
		position: relative;
		width: 0;
		min-width: 100%;
		overflow-x: auto;
	}
	table {
		width: 100%;
		font-size: var(--text-sm);
	}
	th,
	td {
		padding: 4px 6px;
		border: 1px solid var(--border);
		vertical-align: middle;
	}
	thead th {
		background: var(--surface-2);
		font-weight: 600;
		text-align: center;
		white-space: nowrap;
	}
	tbody th {
		color: var(--text-2);
		font-weight: 500;
		text-align: left;
		white-space: nowrap;
	}
	tr.current th,
	tr.current td {
		background: var(--active-soft);
	}
	.focus {
		box-shadow: inset 0 0 0 2px var(--active);
	}
	.values {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 3px;
	}
	.bar {
		display: block;
		min-width: 2rem;
		padding: 0 6px;
		border: 1px solid var(--text-2);
		border-radius: var(--radius-sm);
		background: var(--surface-3);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		font-weight: 600;
		line-height: 1.5rem;
		text-align: center;
	}
	.bar.color {
		border-color: var(--sw);
		background: var(--sw);
		min-height: 1.5rem;
	}
	.empty {
		color: var(--reject);
		font-weight: 700;
	}
</style>
