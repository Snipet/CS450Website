<!--
@component
Multi-class linear scores (Machine Learning, slide 21): the weight matrix W
(one row per class), the image column x_i, the bias b, and the scores
W x_i + b with each sum written out. Every number is editable.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import { SLIDE_21, formatNumber } from '$lib/theory/learning';
	import { SCORE_LIMIT } from './state';
	import { scoreRows } from './view';

	interface Props {
		W: number[][];
		x: number[];
		bias: number[];
		onchange: (next: { W: number[][]; x: number[]; bias: number[] }) => void;
	}

	let { W, x, bias, onchange }: Props = $props();

	const classes = SLIDE_21.classes;
	const table = $derived(scoreRows(classes, W, x, bias));
	const isSlide = $derived(
		W.every((row, c) => row.every((v, d) => v === SLIDE_21.W[c][d])) &&
			x.every((v, d) => v === SLIDE_21.x[d]) &&
			bias.every((v, c) => v === SLIDE_21.b[c])
	);

	function read(event: Event & { currentTarget: HTMLInputElement }): number | null {
		const v = event.currentTarget.valueAsNumber;
		return Number.isFinite(v) && Math.abs(v) <= SCORE_LIMIT ? v : null;
	}

	function setW(c: number, d: number, v: number | null) {
		if (v === null || v === W[c][d]) return;
		onchange({
			W: W.map((row, i) => (i === c ? row.map((u, j) => (j === d ? v : u)) : [...row])),
			x: [...x],
			bias: [...bias]
		});
	}
	function setX(d: number, v: number | null) {
		if (v === null || v === x[d]) return;
		onchange({ W: W.map((r) => [...r]), x: x.map((u, j) => (j === d ? v : u)), bias: [...bias] });
	}
	function setB(c: number, v: number | null) {
		if (v === null || v === bias[c]) return;
		onchange({ W: W.map((r) => [...r]), x: [...x], bias: bias.map((u, i) => (i === c ? v : u)) });
	}
	function reset() {
		onchange({ W: SLIDE_21.W.map((r) => [...r]), x: [...SLIDE_21.x], bias: [...SLIDE_21.b] });
	}
	/** Puts the shown value back when a field is left empty or out of range. */
	function restore(event: Event & { currentTarget: HTMLInputElement }, v: number) {
		if (event.currentTarget.valueAsNumber !== v) event.currentTarget.value = String(v);
	}
</script>

<div class="scores">
	<div class="equation" role="group" aria-label="W times x plus b">
		<div class="block">
			<span class="cap">W</span>
			<div class="matrix w">
				{#each W as row, c (c)}
					{#each row as v, d (d)}
						<input
							type="number"
							step="0.05"
							value={v}
							aria-label="W, {classes[c]} row, pixel {d + 1}"
							class="cell tone-{c}"
							oninput={(e) => setW(c, d, read(e))}
							onblur={(e) => restore(e, W[c][d])}
						/>
					{/each}
				{/each}
			</div>
		</div>
		<span class="op" aria-hidden="true">·</span>
		<div class="block">
			<span class="cap">x<sub>i</sub></span>
			<div class="matrix col">
				{#each x as v, d (d)}
					<input
						type="number"
						step="1"
						value={v}
						aria-label="x_i, pixel {d + 1}"
						class="cell"
						oninput={(e) => setX(d, read(e))}
						onblur={(e) => restore(e, x[d])}
					/>
				{/each}
			</div>
		</div>
		<span class="op" aria-hidden="true">+</span>
		<div class="block">
			<span class="cap">b</span>
			<div class="matrix col">
				{#each bias as v, c (c)}
					<input
						type="number"
						step="0.1"
						value={v}
						aria-label="b, {classes[c]}"
						class="cell tone-{c}"
						oninput={(e) => setB(c, read(e))}
						onblur={(e) => restore(e, bias[c])}
					/>
				{/each}
			</div>
		</div>
		<span class="op" aria-hidden="true">=</span>
		<div class="block">
			<span class="cap">f(x<sub>i</sub>; W, b)</span>
			<div class="matrix col out">
				{#each table.rows as r, c (r.cls)}
					<output class="cell tone-{c}" class:best={r.best}>{formatNumber(r.score, 4)}</output>
				{/each}
			</div>
		</div>
		<div class="block names" aria-hidden="true">
			<span class="cap">&nbsp;</span>
			<div class="matrix col">
				{#each classes as cls (cls)}
					<span class="name">{cls} score</span>
				{/each}
			</div>
		</div>
	</div>

	<ul class="sums" aria-live="polite">
		{#each table.rows as r (r.cls)}
			<li class:best={r.best}>
				<span class="who">{r.cls} score</span> = {r.sum} =
				<strong>{formatNumber(r.score, 4)}</strong>
			</li>
		{/each}
	</ul>
	<p class="pick">
		The highest score is <strong>{table.rows[table.scores.best].cls}</strong>
		({formatNumber(table.scores.scores[table.scores.best], 4)}): that is the predicted class.
	</p>
	{#if isSlide}
		<Callout tone="warn" title="The slide’s ship score">
			Slide 21 prints 61.95 for the ship score. That is W x for ship without its bias: 61.95 +
			(−1.2) = 60.75. The cat and dog scores on the slide include their biases.
		</Callout>
	{:else}
		<Button size="sm" variant="ghost" onclick={reset}>
			{#snippet icon()}<Icon name="reset" />{/snippet}
			Slide 21 numbers
		</Button>
	{/if}
</div>

<style>
	.scores {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.equation {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
		max-width: 100%;
	}
	.block {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
	.cap {
		color: var(--text-2);
		font-family: var(--font-serif);
		font-style: italic;
		font-size: var(--text-sm);
		text-align: center;
	}
	.matrix {
		display: grid;
		gap: 3px;
	}
	.matrix.w {
		grid-template-columns: repeat(4, 4.2rem);
	}
	.matrix.col {
		grid-template-columns: 4.6rem;
	}
	.names .matrix.col {
		grid-template-columns: auto;
	}
	.op {
		align-self: center;
		padding-top: var(--space-4);
		color: var(--text-2);
		font-size: var(--text-lg);
	}
	.cell {
		box-sizing: border-box;
		width: 100%;
		height: 2rem;
		padding: 0 var(--space-1);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--text);
		font: inherit;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
		text-align: right;
		-moz-appearance: textfield;
		appearance: textfield;
	}
	.cell::-webkit-inner-spin-button,
	.cell::-webkit-outer-spin-button {
		-webkit-appearance: none;
		margin: 0;
	}
	.cell:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 1px;
		border-color: var(--accent);
	}
	.tone-0 {
		background: var(--tok-4-soft);
	}
	.tone-1 {
		background: var(--tok-1-soft);
	}
	.tone-2 {
		background: var(--tok-0-soft);
	}
	output.cell {
		display: flex;
		align-items: center;
		justify-content: flex-end;
	}
	output.best {
		border: 2px solid var(--accept);
		font-weight: 700;
	}
	.name {
		display: flex;
		align-items: center;
		height: 2rem;
		color: var(--text-2);
		font-size: var(--text-sm);
		white-space: nowrap;
	}
	.sums {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		margin: 0;
		padding: 0;
		list-style: none;
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		overflow-wrap: anywhere;
	}
	.sums li.best strong {
		color: var(--accept);
	}
	.who {
		font-family: var(--font-sans);
		font-weight: 600;
	}
	.pick {
		margin: 0;
		font-size: var(--text-sm);
	}
</style>
