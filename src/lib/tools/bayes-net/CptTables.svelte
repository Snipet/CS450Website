<!--
@component
The conditional probability tables as on slide 19: one table per node with
a row per combination of parent values (T before F, first parent slowest)
and P(X = true | row). Rows a computation uses are marked; the value used
(P or its complement) is shown next to the mark.
-->
<script lang="ts">
	import {
		cptEntryText,
		cptHeading,
		cptNumber,
		nodeOf,
		rowParentValues,
		variableText,
		type BayesNet
	} from '$lib/theory/probability';

	interface Props {
		net: BayesNet;
		/** Per node, the row used and the node's value (false: 1 − P is used). */
		used?: ReadonlyMap<string, { row: number; value: boolean }>;
	}

	let { net, used }: Props = $props();
</script>

<div class="cpts">
	{#each net.nodes as node (node.name)}
		{#if node.cpt}
			{@const u = used?.get(node.name)}
			<table class="cpt">
				<caption>{node.name}</caption>
				<thead>
					<tr>
						{#each node.parents as p (p)}
							<th scope="col">{variableText(nodeOf(net, p)!)}</th>
						{/each}
						<th scope="col" class="p">{cptHeading(net, node)}</th>
					</tr>
				</thead>
				<tbody>
					{#each node.cpt as p, r (r)}
						<tr class:used={u?.row === r}>
							{#each rowParentValues(r, node.parents.length) as v, i (i)}
								<td class="tf">{v ? 'T' : 'F'}</td>
							{/each}
							<td class="p">
								{cptEntryText(node, r)}
								{#if u?.row === r && !u.value}<span class="complement">→ {cptNumber(1 - p)}</span
									>{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	{/each}
</div>

<style>
	.cpts {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
		align-items: flex-start;
	}
	.cpt {
		border: 1px solid var(--border-strong);
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	caption {
		padding-bottom: 2px;
		color: var(--text-2);
		font-size: var(--text-xs);
		font-weight: 600;
		text-align: left;
	}
	th,
	td {
		padding: 2px var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: center;
		white-space: nowrap;
	}
	th {
		background: var(--surface-2);
		font-weight: 600;
	}
	.p {
		text-align: right;
	}
	tr.used td {
		background: var(--active-soft);
		font-weight: 600;
	}
	.complement {
		margin-left: var(--space-1);
		color: var(--text-2);
		font-weight: 500;
	}
</style>
