<!--
@component
The crossword grid of CSPs and Arc Consistency, slide 17, with the letters
of the assigned words. A square where two assigned words disagree shows both
letters in red.
-->
<script lang="ts">
	import { CROSSWORD_BLACK, CROSSWORD_COLUMNS, CROSSWORD_ROWS, type Value } from '$lib/theory/csp';
	import { crosswordGrid } from './grids';

	interface Props {
		values: Readonly<Record<string, Value>>;
	}

	let { values }: Props = $props();

	const cells = $derived(crosswordGrid(values));
	const at = (r: number, c: number) => cells.find((x) => x.row === r && x.col === c);
	const black = (r: number, c: number) => CROSSWORD_BLACK.some(([a, b]) => a === r && b === c);
	const slots = Array.from({ length: CROSSWORD_ROWS * CROSSWORD_COLUMNS }, (_, k) => ({
		r: Math.floor(k / CROSSWORD_COLUMNS),
		c: k % CROSSWORD_COLUMNS
	}));
</script>

<div
	class="xword"
	role="img"
	aria-label="Crossword grid: {cells
		.filter((c) => c.clue !== null)
		.map((c) => `square ${c.clue}`)
		.join(', ')}; {cells.filter((c) => c.letter).length} of 15 squares filled{cells.some(
		(c) => c.clash.length
	)
		? `; crossing words disagree in ${cells.filter((c) => c.clash.length).length} squares`
		: ''}"
>
	{#each slots as s (s.r * 10 + s.c)}
		{@const cell = at(s.r, s.c)}
		{#if cell}
			<div class={['cell', { clash: cell.clash.length > 0 }]}>
				{#if cell.clue !== null}<span class="clue">{cell.clue}</span>{/if}
				{#if cell.letter}
					<span class="letter">{cell.letter}</span>
				{:else if cell.clash.length}
					<span class="letter small">{cell.clash.join('/')}</span>
				{/if}
			</div>
		{:else if black(s.r, s.c)}
			<div class="cell black"></div>
		{:else}
			<div class="none"></div>
		{/if}
	{/each}
</div>

<style>
	.xword {
		display: grid;
		grid-template-columns: repeat(5, 3rem);
		grid-auto-rows: 3rem;
		justify-content: center;
	}
	.cell {
		position: relative;
		display: grid;
		place-items: center;
		margin: -1px 0 0 -1px;
		border: 2px solid var(--node-stroke);
		background: var(--surface);
	}
	.cell.black {
		background: var(--node-stroke);
	}
	.cell.clash {
		background: var(--reject-soft);
		color: var(--reject);
	}
	.clue {
		position: absolute;
		top: 1px;
		left: 3px;
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.letter {
		font-family: var(--font-mono);
		font-size: var(--text-xl);
		font-weight: 600;
		text-transform: lowercase;
	}
	.letter.small {
		font-size: var(--text-sm);
	}
</style>
