<!--
@component
A small table for a review item: the first column holds row headers. When
the table's box is narrow each row becomes a block and every other cell is
prefixed with its column name. A citation every row shares is shown once,
under the table.
-->
<script lang="ts">
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import RichText from '$lib/components/ui/RichText.svelte';
	import type { DeckId } from '$lib/lectures';
	import { sharedCitation } from './citations';
	import type { TableRow } from './types';

	interface Props {
		columns: readonly string[];
		rows: readonly TableRow[];
		/** Accessible caption (visually hidden). */
		caption?: string;
		/** Monospace cells (code, formulas). */
		mono?: boolean;
		/** The card's main deck: citations to it show only the slides. */
		mainDeck?: DeckId | null;
	}

	let { columns, rows, caption, mono = false, mainDeck = null }: Props = $props();

	/** One citation for the whole table when every row cites the same slides. */
	const shared = $derived(sharedCitation(rows.map((r) => r.cite)));
</script>

<div class="table-wrap">
	<table class={{ mono }}>
		{#if caption}<caption class="visually-hidden">{caption}</caption>{/if}
		<thead>
			<tr>
				{#each columns as c (c)}<th scope="col"><RichText text={c} /></th>{/each}
			</tr>
		</thead>
		<tbody>
			{#each rows as row, r (r)}
				<tr>
					<th scope="row"><RichText text={row.cells[0]} /></th>
					{#each row.cells.slice(1) as cell, i (i)}
						<td>
							<span class="cell-label"><RichText text={columns[i + 1]} />:</span><RichText
								text={cell}
							/>
							{#if row.cite && !shared && i === row.cells.length - 2}<CitationTag
									cite={row.cite}
									quiet
									slideOnly={row.cite.deck === mainDeck}
								/>{/if}
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
</div>
{#if shared}
	<p class="table-cite">
		<CitationTag cite={shared} quiet slideOnly={shared.deck === mainDeck} />
	</p>
{/if}

<style>
	.table-wrap {
		/* Holds the citations' visually hidden text, which would otherwise widen the page. */
		position: relative;
		max-width: 100%;
		overflow-x: auto;
		container: review-table / inline-size;
	}
	.table-cite {
		margin: var(--space-2) 0 0;
		color: var(--text-3);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	th,
	td {
		padding: var(--space-2) var(--space-3);
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		letter-spacing: 0.02em;
		text-transform: uppercase;
	}
	tbody th {
		font-weight: 600;
		white-space: nowrap;
	}
	.mono td,
	.mono tbody th {
		font-family: var(--font-mono);
		font-variant-ligatures: none;
	}
	.cell-label {
		display: none;
	}
	/* Rows become blocks whenever the table's box is narrow, not only on narrow screens. */
	@container review-table (max-width: 720px) {
		thead {
			display: none;
		}
		table,
		tbody,
		tr,
		th,
		td {
			display: block;
		}
		tr {
			padding: var(--space-2) 0;
			border-bottom: 1px solid var(--border);
		}
		th,
		td {
			padding: 2px 0;
			border: 0;
		}
		tbody th {
			white-space: normal;
		}
		.cell-label {
			display: inline;
			margin-right: 0.35em;
			color: var(--text-3);
			font-weight: 500;
		}
	}
</style>
