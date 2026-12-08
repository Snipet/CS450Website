<!--
@component
The model's parameters. Trained: the training counts per class (documents,
words, prior) and, per vocabulary word, its count and P(word | class).
Given (slide 26): a prior box and one box per class with the listed words.
Words of the message are marked.
-->
<script lang="ts">
	import { likelihood, type NaiveBayesModel } from '$lib/theory/probability';
	import { fmt } from './view';

	interface Props {
		model: NaiveBayesModel;
		/** Words of the message (marked in the table). */
		marked: ReadonlySet<string>;
	}

	let { model, marked }: Props = $props();
</script>

{#if model.kind === 'trained'}
	<div class="scroll">
		<table class="counts">
			<thead>
				<tr>
					<th scope="col">Word</th>
					{#each model.classes as c (c.name)}
						<th scope="col" class="num">count in {c.name}</th>
						<th scope="col" class="num">P(word | {c.name})</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				<tr class="meta">
					<th scope="row">documents</th>
					{#each model.classes as c (c.name)}
						<td class="num">{c.documents}</td>
						<td class="num">P({c.name}) = {fmt(c.prior)}</td>
					{/each}
				</tr>
				<tr class="meta">
					<th scope="row">total words</th>
					{#each model.classes as c (c.name)}
						<td class="num">{c.words}</td>
						<td class="num"></td>
					{/each}
				</tr>
				{#each model.vocabulary as w (w)}
					<tr class:marked={marked.has(w)}>
						<th scope="row" class="word">{w}</th>
						{#each model.classes as c, i (c.name)}
							<td class="num">{c.counts.get(w) ?? 0}</td>
							<td class="num">{fmt(likelihood(model, i, w)?.value ?? NaN)}</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{:else}
	<div class="boxes">
		<div class="box">
			<p class="box-title">prior</p>
			<table>
				<tbody>
					{#each model.classes as c (c.name)}
						<tr>
							<th scope="row">{c.name}:</th>
							<td class="num">{c.prior.toFixed(2)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#each model.classes as c (c.name)}
			<div class="box">
				<p class="box-title">P(word | {c.name})</p>
				<table>
					<tbody>
						{#each [...c.likelihoods] as [w, p] (w)}
							<tr class:marked={marked.has(w)}>
								<th scope="row">{w}:</th>
								<td class="num">{p.toFixed(4)}</td>
							</tr>
						{/each}
						<tr><td colspan="2" class="more">...</td></tr>
					</tbody>
				</table>
			</div>
		{/each}
	</div>
{/if}

<style>
	.scroll {
		max-width: 100%;
		max-height: 24rem;
		overflow: auto;
	}
	table {
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	.counts {
		width: 100%;
	}
	.counts thead th {
		position: sticky;
		top: 0;
		z-index: 1;
		background: var(--surface);
	}
	th,
	td {
		padding: 2px var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	thead th {
		border-bottom-color: var(--border-strong);
		font-weight: 600;
	}
	tbody th {
		font-weight: 500;
	}
	.num {
		text-align: right;
	}
	.meta th,
	.meta td {
		background: var(--surface-2);
		color: var(--text-2);
	}
	.word {
		font-family: var(--font-mono);
		font-size: 0.95em;
	}
	tr.marked th,
	tr.marked td {
		background: var(--active-soft);
	}
	.boxes {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
		align-items: flex-start;
	}
	.box {
		min-width: 0;
	}
	.box-title {
		margin: 0 0 var(--space-1);
		color: var(--accent);
		font-size: var(--text-sm);
		text-align: center;
	}
	.box table {
		border: 1px solid var(--border-strong);
		font-family: var(--font-mono);
	}
	.box th,
	.box td {
		border-bottom: none;
	}
	.more {
		color: var(--text-3);
	}
</style>
