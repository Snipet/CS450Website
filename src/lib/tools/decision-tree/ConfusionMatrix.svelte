<!--
@component
A confusion matrix (Decision Trees, slide 63): rows are the actual class,
columns the predicted class; correct predictions on the diagonal. With two
classes the cells carry the slide's names f11, f10, f01, f00 (the first
class is class 1).
-->
<script lang="ts">
	import { classTone } from '$lib/theory/trees';

	interface Props {
		classes: readonly string[];
		matrix: readonly (readonly number[])[];
		caption: string;
	}

	let { classes, matrix, caption }: Props = $props();

	const names = (a: number, p: number) =>
		classes.length === 2 ? `f${a === 0 ? 1 : 0}${p === 0 ? 1 : 0}` : null;
</script>

<div class="scroll">
	<table>
		<caption>{caption}</caption>
		<thead>
			<tr>
				<td></td>
				<th scope="colgroup" colspan={classes.length}>Predicted class</th>
			</tr>
			<tr>
				<th scope="col">Actual class</th>
				{#each classes as c, k (c)}
					<th scope="col" style="--c: var(--tok-{classTone(k)})"><span class="cls">{c}</span></th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each matrix as row, a (a)}
				<tr>
					<th scope="row" style="--c: var(--tok-{classTone(a)})"
						><span class="cls">{classes[a]}</span></th
					>
					{#each row as n, p (p)}
						<td class={{ diag: a === p }}>
							{#if names(a, p)}<span class="f">{names(a, p)}</span>{/if}
							<span class="n">{n}</span>
						</td>
					{/each}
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
		border-collapse: collapse;
		font-size: var(--text-sm);
	}
	caption {
		margin-bottom: var(--space-1);
		color: var(--text-2);
		font-size: var(--text-xs);
		font-weight: 600;
		text-align: left;
	}
	th,
	td {
		padding: 4px var(--space-3);
		border: 1px solid var(--border);
		text-align: center;
	}
	thead th {
		color: var(--text-2);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	thead tr:first-child td {
		border: 0;
	}
	tbody th {
		font-size: var(--text-xs);
	}
	.cls {
		color: var(--c);
		font-weight: 700;
	}
	td.diag {
		background: var(--accept-soft);
	}
	.f {
		display: block;
		color: var(--text-3);
		font-size: 10px;
	}
	.n {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
</style>
