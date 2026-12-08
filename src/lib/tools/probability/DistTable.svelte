<!--
@component
A small distribution table with a heading, one row per value, as the slides
draw P(Cavity) or P(Toothache | Cavity = false).
-->
<script lang="ts">
	interface Props {
		title: string;
		rows: readonly { label: string; value: string; mark?: boolean }[];
		/** Extra row under the table, e.g. the sum. */
		footer?: { label: string; value: string } | null;
	}

	let { title, rows, footer = null }: Props = $props();
</script>

<table class="dist">
	<thead>
		<tr><th scope="col" colspan="2">{title}</th></tr>
	</thead>
	<tbody>
		{#each rows as r, i (i)}
			<tr class:mark={r.mark}>
				<td class="label">{r.label}</td>
				<td class="value">{r.value}</td>
			</tr>
		{/each}
		{#if footer}
			<tr class="footer">
				<td class="label">{footer.label}</td>
				<td class="value">{footer.value}</td>
			</tr>
		{/if}
	</tbody>
</table>

<style>
	.dist {
		min-width: 12rem;
		max-width: 100%;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th {
		padding: var(--space-1) var(--space-2);
		border-bottom: 1px solid var(--border-strong);
		font-weight: 600;
		text-align: left;
		overflow-wrap: anywhere;
	}
	td {
		padding: 3px var(--space-2);
		border-bottom: 1px solid var(--border);
	}
	.label {
		color: var(--accent);
		font-style: italic;
	}
	.value {
		text-align: right;
		white-space: nowrap;
	}
	tr.mark td {
		background: var(--active-soft);
		font-weight: 600;
	}
	tr.footer td {
		border-bottom: none;
		color: var(--text-2);
		font-style: normal;
	}
</style>
