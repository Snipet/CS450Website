<!--
@component
The Impurity view: entropy, Gini, and misclassification error of class
counts, written out as Decision Trees slide 35 writes them, the curves of
slide 36, and the entropy of equally likely outcomes (slide 29).
-->
<script lang="ts">
	import { Button, CitationTag, Icon, NumberField, Panel } from '$lib/components/ui';
	import {
		IMPURITY_MEASURES,
		MEASURE_NAMES,
		entropy,
		formatMeasure,
		numberText
	} from '$lib/theory/trees';
	import { impurityFormula } from './formulas';
	import ImpurityCurves from './ImpurityCurves.svelte';
	import {
		MAX_CLASS_COUNT,
		MAX_CLASSES_IMPURITY,
		MAX_UNIFORM,
		MIN_CLASSES,
		wholeIn
	} from './state';

	interface Props {
		counts: readonly number[];
		oncounts: (counts: number[]) => void;
		uniform: number;
		onuniform: (c: number) => void;
	}

	let { counts, oncounts, uniform, onuniform }: Props = $props();

	const total = $derived(counts.reduce((s, c) => s + c, 0));
	const p = $derived(counts.length === 2 && total > 0 ? counts[0] / total : null);
	const rounded = $derived(Number((1 / uniform).toFixed(3)));
	const roundedEntropy = $derived(rounded > 0 ? -uniform * rounded * Math.log2(rounded) : 0);

	function set(k: number, v: number) {
		const next = [...counts];
		next[k] = wholeIn(v, 0, MAX_CLASS_COUNT);
		oncounts(next);
	}
</script>

<div class="impurity">
	<div class="grid">
		<Panel title="Class counts at a node" subtitle="{total} records">
			<div class="counts">
				{#each counts as c, k (k)}
					<NumberField
						label="Class {k}"
						size="sm"
						min={0}
						max={MAX_CLASS_COUNT}
						value={c}
						onchange={(v) => set(k, v)}
					/>
				{/each}
			</div>
			<div class="buttons">
				<Button
					size="sm"
					disabled={counts.length >= MAX_CLASSES_IMPURITY}
					onclick={() => oncounts([...counts, 0])}
				>
					{#snippet icon()}<Icon name="plus" />{/snippet}
					Add a class
				</Button>
				<Button
					size="sm"
					disabled={counts.length <= MIN_CLASSES}
					onclick={() => oncounts(counts.slice(0, -1))}
				>
					{#snippet icon()}<Icon name="minus" />{/snippet}
					Remove the last class
				</Button>
			</div>
			<table>
				<thead>
					<tr>
						<th scope="col">Measure</th>
						<th scope="col">Calculation</th>
					</tr>
				</thead>
				<tbody>
					{#each IMPURITY_MEASURES as m (m)}
						<tr>
							<th scope="row">{MEASURE_NAMES[m]}</th>
							<td class="formula">{impurityFormula(m, counts)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			<p class="hint">
				p<sub>i</sub> is the fraction of the records in class i; 0 log 0 = 0. Lower means purer.
				<CitationTag cite={{ deck: 'decision-trees', slide: [34, 35] }} />
			</p>
		</Panel>
		<Panel
			title="Two classes"
			subtitle={p !== null ? `p = ${formatMeasure(p)}` : 'needs exactly two classes'}
		>
			<ImpurityCurves {p} />
			<p class="hint">
				p is the fraction of the records in class 0. All three measures are largest at p = 0.5 and 0
				for a pure node. <CitationTag cite={{ deck: 'decision-trees', slide: [36, 37] }} />
			</p>
		</Panel>
	</div>
	<Panel title="Equally likely outcomes">
		<div class="uniform">
			<NumberField
				label="Outcomes"
				size="sm"
				min={1}
				max={MAX_UNIFORM}
				value={uniform}
				onchange={(v) => onuniform(wholeIn(v, 1, MAX_UNIFORM))}
			/>
			<p class="formula">
				Entropy(n) = −Σ<sub>i=1</sub><sup>{uniform}</sup> (1/{uniform}) log₂(1/{uniform}) = log₂ {uniform}
				= {formatMeasure(entropy(Array(uniform).fill(1)))}
			</p>
			{#if Math.abs(rounded - 1 / uniform) > 1e-12}
				<p class="hint">
					With 1/{uniform} rounded to {numberText(rounded, 3)}, as slide 29 does for 52 cards: −Σ {numberText(
						rounded,
						3
					)}
					log₂ {numberText(rounded, 3)} = {numberText(roundedEntropy, 2)}.
				</p>
			{/if}
			<p class="hint">
				52 cards: 5.70 (the slide prints 5.65); 4 suits: 2. The higher the impurity, the higher the
				entropy. <CitationTag cite={{ deck: 'decision-trees', slide: 29 }} />
			</p>
		</div>
	</Panel>
</div>

<style>
	.impurity {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.grid {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.counts {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
		gap: var(--space-2) var(--space-3);
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: var(--space-3) 0;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-sm);
	}
	th,
	td {
		padding: var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.formula {
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		overflow-wrap: anywhere;
	}
	p.formula {
		margin: 0;
		font-size: var(--text-sm);
	}
	.hint {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.uniform {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
	}
</style>
