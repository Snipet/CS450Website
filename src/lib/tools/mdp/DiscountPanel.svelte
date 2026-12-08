<!--
@component
Return and discounting (slide 12): the slide's table for γ = 0.9 and 0.99 next to a chosen
γ, the worth of a reward k steps away, and the discounted return of a reward sequence.
-->
<script lang="ts">
	import CodeEditor from '$lib/components/ui/CodeEditor.svelte';
	import Disclosure from '$lib/components/ui/Disclosure.svelte';
	import NumberField from '$lib/components/ui/NumberField.svelte';
	import { discountWeight, discountedReturn, foreverTotal, parseRewards } from '$lib/theory/rl';
	import { returnFormula } from './discount-view';
	import { formatNumber } from './format';
	import { MAX_DISCOUNT_K } from './state';

	interface Props {
		gamma: number;
		k: number;
		rewards: string;
	}

	let { gamma = $bindable(), k = $bindable(), rewards = $bindable() }: Props = $props();

	const columns = $derived([0.9, 0.99, gamma].filter((g, i, all) => all.indexOf(g) === i));
	const parsed = $derived(parseRewards(rewards));
	const result = $derived(parsed.rewards ? discountedReturn(parsed.rewards, gamma) : null);
	const horizon = (g: number) =>
		g >= 1 ? 'no limit' : `~${formatNumber(Math.round(foreverTotal(g)), 0)} steps`;
	const forever = (g: number) => formatNumber(foreverTotal(g), 2);
</script>

<div class="discount">
	<p class="banner">Return: G = r₁ + γ r₂ + γ² r₃ + …</p>
	<div class="fields">
		<NumberField label="γ" bind:value={gamma} min={0} max={1} step={0.01} size="sm" />
		<NumberField label="Steps away k" bind:value={k} min={0} max={MAX_DISCOUNT_K} size="sm" />
	</div>

	<div class="table-wrap">
		<table>
			<thead>
				<tr>
					<th scope="col"></th>
					{#each columns as g (g)}<th scope="col" class="num">γ = {formatNumber(g, 4)}</th>{/each}
				</tr>
			</thead>
			<tbody>
				<tr>
					<th scope="row">Worth of a reward {k} step{k === 1 ? '' : 's'} away (γᵏ)</th>
					{#each columns as g (g)}<td class="num">{formatNumber(discountWeight(g, k), 4)}</td
						>{/each}
				</tr>
				<tr>
					<th scope="row">Total of +1 every step, forever: 1/(1 − γ)</th>
					{#each columns as g (g)}<td class="num">{forever(g)}</td>{/each}
				</tr>
				<tr>
					<th scope="row">Rough planning horizon</th>
					{#each columns as g (g)}<td class="num">{horizon(g)}</td>{/each}
				</tr>
			</tbody>
		</table>
	</div>
	<p class="note">
		The slide rounds 0.9¹⁰ = 0.3487 to 0.35 and 0.99¹⁰ = 0.9044 to 0.90. With γ = 0 only the next
		reward matters.
	</p>

	<div class="sequence">
		<CodeEditor
			label="Rewards r₁, r₂, r₃, …"
			value={rewards}
			diagnostics={parsed.diagnostics}
			minRows={1}
			maxRows={3}
			lineNumbers={false}
			tabInserts={false}
			oninput={(v) => (rewards = v)}
		/>
		{#if result}
			<p class="return">
				G = {returnFormula(result.terms, gamma)} = <strong>{formatNumber(result.total, 4)}</strong>
			</p>
		{/if}
	</div>

	<Disclosure summary="Why +1 forever totals 1/(1 − γ)" openSummary="Hide the derivation">
		<p>
			Call the sum S = 1 + γ + γ² + γ³ + … and multiply it by γ: γS = γ + γ² + γ³ + …. Subtract the
			second line from the first: every term cancels except the leading 1, so S − γS = 1, S(1 − γ) =
			1, and S = 1/(1 − γ).
		</p>
	</Disclosure>
</div>

<style>
	.discount {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		font-size: var(--text-sm);
	}
	.discount p {
		margin: 0;
	}
	.banner {
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-family: var(--font-serif);
		font-size: var(--text-base);
		font-weight: 600;
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
	}
	.table-wrap {
		overflow-x: auto;
	}
	table {
		min-width: 100%;
	}
	th,
	td {
		padding: 5px 10px;
		border-bottom: 1px solid var(--border);
		text-align: left;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		white-space: nowrap;
	}
	tbody th {
		font-weight: 500;
	}
	.num {
		text-align: right;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	thead .num {
		font-family: var(--font-sans);
	}
	.note {
		color: var(--text-2);
	}
	.sequence {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}
	.return {
		font-family: var(--font-mono);
		overflow-wrap: anywhere;
	}
</style>
