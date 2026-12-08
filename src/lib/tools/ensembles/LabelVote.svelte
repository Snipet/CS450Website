<!--
@component
Manipulating the class labels (Ensemble Methods, slide 14): each base
classifier splits the classes into A₀ (class 0) and A₁ (class 1); on a test
instance it predicts one subset, every class in that subset gets a vote, and
the class with the highest count wins. Cells toggle a class between A₀ and A₁.
-->
<script lang="ts">
	import { Button, Icon, NumberField, SegmentedControl } from '$lib/components/ui';
	import { classLabelVote, randomPartition } from '$lib/theory/trees';
	import { listText } from './format';
	import { MAX_CODERS, MAX_LABEL_CLASSES, type LabelExample } from './state';

	interface Props {
		value: LabelExample;
		onchange: (value: LabelExample) => void;
	}

	let { value, onchange }: Props = $props();

	const NAMES = 'abcdefgh'.split('');
	const vote = $derived(classLabelVote(value.classes, value.coders));
	const top = $derived(Math.max(0, ...vote.votes));

	function setClassCount(k: number) {
		const classes = NAMES.slice(0, k);
		onchange({
			classes,
			coders: value.coders.map((c) => ({
				ones: c.ones.filter((x) => classes.includes(x)),
				prediction: c.prediction
			}))
		});
	}

	function toggle(row: number, name: string) {
		const coders = value.coders.map((c, i) =>
			i !== row
				? c
				: {
						...c,
						ones: c.ones.includes(name)
							? c.ones.filter((x) => x !== name)
							: value.classes.filter((x) => x === name || c.ones.includes(x))
					}
		);
		onchange({ ...value, coders });
	}

	function predict(row: number, p: 0 | 1) {
		onchange({
			...value,
			coders: value.coders.map((c, i) => (i === row ? { ...c, prediction: p } : c))
		});
	}

	function add() {
		onchange({
			...value,
			coders: [
				...value.coders,
				{ ones: randomPartition(value.classes, Math.random), prediction: 1 }
			]
		});
	}

	function remove() {
		onchange({ ...value, coders: value.coders.slice(0, -1) });
	}

	function shuffle() {
		onchange({
			...value,
			coders: value.coders.map(() => ({
				ones: randomPartition(value.classes, Math.random),
				prediction: Math.random() < 0.5 ? 0 : 1
			}))
		});
	}

	const subsetText = (ones: readonly string[], p: 0 | 1) => {
		const set = value.classes.filter((x) => ones.includes(x) === (p === 1));
		return set.length ? `{${set.join(', ')}}` : '{ }';
	};
</script>

<div class="label-vote">
	<div class="controls">
		<NumberField
			label="Classes"
			value={value.classes.length}
			min={2}
			max={MAX_LABEL_CLASSES}
			onchange={setClassCount}
		/>
		<Button size="sm" onclick={add} disabled={value.coders.length >= MAX_CODERS}>
			{#snippet icon()}<Icon name="plus" />{/snippet}
			Add a classifier
		</Button>
		<Button size="sm" variant="ghost" onclick={remove} disabled={value.coders.length === 0}>
			{#snippet icon()}<Icon name="minus" />{/snippet}
			Remove the last
		</Button>
		<Button size="sm" variant="ghost" onclick={shuffle} disabled={value.coders.length === 0}>
			{#snippet icon()}<Icon name="shuffle" />{/snippet}
			Random partitions
		</Button>
	</div>

	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="table-scroll" tabindex="0" role="region" aria-label="Class subsets and votes">
		<table class="data-table">
			<thead>
				<tr>
					<th scope="col">Base classifier</th>
					{#each value.classes as c (c)}
						<th scope="col" class="center">{c}</th>
					{/each}
					<th scope="col">Predicts</th>
					<th scope="col">Votes for</th>
				</tr>
			</thead>
			<tbody>
				{#each value.coders as coder, i (i)}
					<tr>
						<th scope="row">C{i + 1}</th>
						{#each value.classes as c (c)}
							{@const one = coder.ones.includes(c)}
							<td class="center">
								<button
									type="button"
									class={['cell', { one }]}
									aria-pressed={one}
									aria-label="C{i + 1}: class {c} in A{one ? '₁' : '₀'}; toggle"
									onclick={() => toggle(i, c)}>{one ? 1 : 0}</button
								>
							</td>
						{/each}
						<td>
							<SegmentedControl
								size="sm"
								label="C{i + 1} predicts"
								options={[
									{ value: 0, label: 'A₀' },
									{ value: 1, label: 'A₁' }
								]}
								value={coder.prediction}
								onchange={(p) => predict(i, p as 0 | 1)}
							/>
						</td>
						<td class="mono">{subsetText(coder.ones, coder.prediction)}</td>
					</tr>
				{/each}
			</tbody>
			<tfoot>
				<tr>
					<th scope="row">Votes</th>
					{#each value.classes as c, k (c)}
						<td class={['center', 'count', { win: vote.votes[k] === top && top > 0 }]}
							>{vote.votes[k]}</td
						>
					{/each}
					<td colspan="2"></td>
				</tr>
			</tfoot>
		</table>
	</div>
	<p class="result" aria-live="polite">
		{#if !value.coders.length}
			No base classifiers: no votes.
		{:else if vote.winners.length === 1}
			Class <strong>{vote.winners[0]}</strong> has the highest count ({top}) and wins.
		{:else}
			Classes {listText(vote.winners)} tie with {top} votes each.
		{/if}
	</p>
</div>

<style>
	.label-vote {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
	}
	.center {
		text-align: center;
	}
	.cell {
		min-width: 28px;
		padding: 2px 6px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--text-2);
		font-family: var(--font-mono);
		cursor: pointer;
	}
	.cell.one {
		border-color: var(--tok-3);
		background: var(--tok-3-soft);
		color: var(--text);
		font-weight: 700;
	}
	.cell:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 1px;
	}
	.mono {
		font-family: var(--font-mono);
	}
	.count {
		font-weight: 600;
	}
	.win {
		background: var(--accept-soft);
		color: var(--accept);
		font-weight: 700;
	}
	.result {
		margin: 0;
		font-size: var(--text-sm);
	}
</style>
