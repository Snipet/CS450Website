<!--
@component
The slide 18 table for one query, filled in step by step: Word | Key |
Score = q·key | (÷√d_k) | e^score | Softmax weight | Value | weight × value,
with the output as the weighted sum underneath. The cells of the current
step are highlighted.
-->
<script lang="ts">
	import {
		fixed,
		large,
		trim,
		vector,
		type AttentionInput,
		type AttentionProgress,
		type AttentionResult,
		type AttentionStep
	} from '$lib/theory/llm';

	interface Props {
		input: AttentionInput;
		result: AttentionResult;
		progress: AttentionProgress;
		current: AttentionStep | undefined;
	}

	let { input, result, progress, current }: Props = $props();

	const scoreCol = (i: number) => current?.kind === 'score' && current.word === i;
	const mixCol = (i: number) => current?.kind === 'mix' && current.word === i;
	const v3 = (v: readonly number[]) => vector(v, 3).replace(/\.000(?=[,\]])/g, '');
	const mixedTerms = $derived(
		input.words
			.slice(0, progress.mixed)
			.map((w, i) => `${fixed(result.weights[i], 3)}·${vector(w.value)}`)
			.join(' + ')
	);
</script>

<div class="wrap">
	<p class="query">
		q = <span class="mono">{vector(input.query)}</span>
		{#if result.scale}<span class="dk"
				>d<sub>k</sub> = {result.dk}, √d<sub>k</sub> = {fixed(result.divisor, 2)}</span
			>{/if}
	</p>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="scroll" role="region" aria-label="Attention for one query, step by step" tabindex="0">
		<table>
			<thead>
				<tr>
					<th scope="col">Word</th>
					<th scope="col">Key</th>
					<th scope="col" class="num">Score = q·key</th>
					{#if result.scale}<th scope="col" class="num">÷ √d<sub>k</sub></th>{/if}
					<th scope="col" class="num">e<sup>score</sup></th>
					<th scope="col" class="num">Softmax weight</th>
					<th scope="col">Value</th>
					<th scope="col">Weight × value</th>
				</tr>
			</thead>
			<tbody>
				{#each input.words as w, i (w.word)}
					<tr class={{ masked: w.masked && progress.masked }}>
						<th scope="row">
							{w.word}{#if w.masked}<span class="tag">masked</span>{/if}
						</th>
						<td class="mono">{vector(w.key)}</td>
						<td class={['num', { now: scoreCol(i) }]}>
							{#if progress.scored > i}{trim(result.dots[i], 2)}{/if}
						</td>
						{#if result.scale}
							<td class={['num', { now: current?.kind === 'scale' }]}>
								{#if progress.scaled}{w.masked && progress.masked
										? '−∞'
										: fixed(result.dots[i] / result.divisor, 2)}{/if}
							</td>
						{/if}
						<td
							class={[
								'num',
								{ now: current?.kind === 'exp' || (current?.kind === 'mask' && w.masked) }
							]}
						>
							{#if progress.exps}{large(result.exps[i])}{:else if progress.masked && w.masked}score
								−∞{/if}
						</td>
						<td class={['num', 'weight', { now: current?.kind === 'weights' }]}>
							{#if progress.weights}{fixed(result.weights[i], 3)}{/if}
						</td>
						<td class="mono">{vector(w.value)}</td>
						<td class={['mono', { now: mixCol(i) }]}>
							{#if progress.mixed > i}{v3(result.contributions[i])}{/if}
						</td>
					</tr>
				{/each}
			</tbody>
			{#if progress.exps}
				<tfoot>
					<tr>
						<th scope="row">Total</th>
						<td></td>
						<td></td>
						{#if result.scale}<td></td>{/if}
						<td class="num">{large(result.total)}</td>
						<td class="num">{progress.weights ? '1.000' : ''}</td>
						<td></td>
						<td class="mono">{progress.mixed ? v3(progress.partial) : ''}</td>
					</tr>
				</tfoot>
			{/if}
		</table>
	</div>
	<p class={['output', { done: progress.done }]}>
		Output =
		{#if progress.mixed > 0}
			<span class="mono">{mixedTerms}</span>
			{#if progress.done}
				= <strong class="mono">{vector(result.output, 2)}</strong>
			{:else}
				+ …
			{/if}
		{:else}
			<span class="muted">Σ weight × value (filled in at the Mix steps)</span>
		{/if}
	</p>
</div>

<style>
	.wrap {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	.query {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
		align-items: baseline;
		margin: 0;
		font-size: var(--text-lg);
	}
	.dk {
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.scroll {
		position: relative;
		max-width: 100%;
		overflow-x: auto;
	}
	table {
		width: 100%;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 5px 8px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	tbody th {
		font-weight: 600;
	}
	tfoot th,
	tfoot td {
		border-bottom: 0;
		color: var(--text-2);
	}
	.num {
		text-align: right;
	}
	.mono {
		font-family: var(--font-mono);
		font-variant-ligatures: none;
	}
	.weight {
		font-weight: 600;
	}
	.now {
		background: var(--active-soft);
		box-shadow: inset 0 -2px 0 var(--active);
	}
	tr.masked th,
	tr.masked td:not(.now) {
		color: var(--text-3);
	}
	.tag {
		margin-left: 6px;
		padding: 0 6px;
		border: 1px dashed var(--reject);
		border-radius: 999px;
		color: var(--reject);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.output {
		margin: 0;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-size: var(--text-sm);
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	.output.done {
		border-left: 3px solid var(--accept);
		background: var(--accept-soft);
	}
	.muted {
		color: var(--text-3);
	}
</style>
