<!--
@component
The neuron's numbers: one row per input (xᵢ, wᵢ, and the product wᵢ × xᵢ),
the bias, the total w·x + b, and the output. Inputs can be added and removed.
-->
<script lang="ts">
	import { Button, Icon, NumberField } from '$lib/components/ui';
	import {
		MAX_INPUTS,
		NEURON_VALUE_LIMIT,
		formatNumber,
		type NeuronResult
	} from '$lib/theory/neural';
	import { totalText } from './describe';
	import { sub } from './view';

	interface Props {
		x: number[];
		w: number[];
		b: number;
		result: NeuronResult;
		outputText: string;
		/** Called after an input, weight, or the bias changes. */
		onchange?: () => void;
	}

	let {
		x = $bindable(),
		w = $bindable(),
		b = $bindable(),
		result,
		outputText,
		onchange
	}: Props = $props();

	const limit = NEURON_VALUE_LIMIT;

	function addInput() {
		if (w.length >= MAX_INPUTS) return;
		x.push(0);
		w.push(0);
		onchange?.();
	}

	function removeInput() {
		if (w.length <= 1) return;
		x.pop();
		w.pop();
		onchange?.();
	}
</script>

<div class="table" role="group" aria-label="Inputs, weights, and products">
	<div class="head" aria-hidden="true">
		<span></span><span>input xᵢ</span><span>weight wᵢ</span><span>wᵢ × xᵢ</span>
	</div>
	{#each w.map((_, i) => i) as i (i)}
		<div class="row">
			<span class="name">x{sub(i + 1)}</span>
			<NumberField
				label="Input x{sub(i + 1)}"
				hideLabel
				size="sm"
				bind:value={x[i]}
				min={-limit}
				max={limit}
				step={0.1}
				{onchange}
			/>
			<NumberField
				label="Weight w{sub(i + 1)}"
				hideLabel
				size="sm"
				bind:value={w[i]}
				min={-limit}
				max={limit}
				step={0.1}
				{onchange}
			/>
			<span class="product mono" aria-label="Product w{i + 1} times x{i + 1}"
				>{formatNumber(result.products[i] ?? 0, 4)}</span
			>
		</div>
	{/each}
	<div class="row bias">
		<span class="name">b</span>
		<span class="const mono" title="The constant input that carries the bias">1</span>
		<NumberField
			label="Bias b"
			hideLabel
			size="sm"
			bind:value={b}
			min={-limit}
			max={limit}
			step={0.1}
			{onchange}
		/>
		<span class="product mono" aria-label="Bias term">{formatNumber(b, 4)}</span>
	</div>
	<div class="sum">
		<span>w·x + b</span>
		<span class="mono" aria-label="Total">{totalText(result.total)}</span>
	</div>
	<div class="sum out">
		<span>output</span>
		<span class="mono" aria-label="Output">{outputText}</span>
	</div>
	<div class="buttons">
		<Button size="sm" variant="ghost" disabled={w.length >= MAX_INPUTS} onclick={addInput}>
			{#snippet icon()}<Icon name="plus" />{/snippet}
			Add input
		</Button>
		<Button size="sm" variant="ghost" disabled={w.length <= 1} onclick={removeInput}>
			{#snippet icon()}<Icon name="minus" />{/snippet}
			Remove x{sub(w.length)}
		</Button>
	</div>
	<p class="exact">
		Unrounded: w·x = <span class="mono">{formatNumber(result.dot, 6)}</span>, w·x + b =
		<span class="mono">{formatNumber(result.total, 6)}</span>.
	</p>
</div>

<style>
	.table {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		container-type: inline-size;
	}
	.head,
	.row {
		display: grid;
		grid-template-columns: 2rem 6.25rem 6.25rem minmax(3.5rem, 1fr);
		align-items: center;
		gap: var(--space-2);
	}
	.head span {
		text-align: center;
	}
	.head span:last-child {
		text-align: right;
	}
	.head {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.name {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-weight: 600;
		color: var(--text-2);
	}
	.const {
		justify-self: center;
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.product {
		justify-self: end;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	.bias {
		padding-top: var(--space-2);
		border-top: 1px dashed var(--border);
	}
	.sum {
		display: flex;
		justify-content: space-between;
		padding: var(--space-1) 0;
		border-top: 1px solid var(--border);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.sum.out {
		color: var(--accent);
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
	.exact {
		margin: 0;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	@container (max-width: 330px) {
		.head,
		.row {
			grid-template-columns: 1.6rem 6.25rem 6.25rem;
		}
		.head span:last-child {
			display: none;
		}
		.product {
			grid-column: 2 / -1;
			justify-self: start;
		}
		.product::before {
			content: '= ';
			color: var(--text-3);
		}
	}
</style>
