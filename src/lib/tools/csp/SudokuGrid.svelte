<!--
@component
A 9 × 9 Sudoku grid (Constraint Satisfaction Problems, slides 1, 10): givens
in bold, the other squares are inputs (digits 1–9; arrow keys move). Values
repeated in a unit are outlined in red; with `candidates` each empty square
shows the values its row, column and box still allow.
-->
<script lang="ts">
	import type { SudokuCell } from './grids';

	interface Props {
		cells: readonly SudokuCell[];
		conflicts: ReadonlySet<number>;
		candidates: readonly (readonly number[])[] | null;
		onchange: (name: string, value: number | null) => void;
	}

	let { cells, conflicts, candidates, onchange }: Props = $props();

	let inputs: (HTMLInputElement | undefined)[] = $state([]);

	function input(e: Event & { currentTarget: HTMLInputElement }, cell: SudokuCell) {
		const raw = e.currentTarget.value.replace(/[^1-9]/g, '');
		const ch = raw.slice(-1);
		e.currentTarget.value = ch;
		onchange(cell.name, ch ? Number(ch) : null);
	}

	function keydown(e: KeyboardEvent, i: number) {
		const moves: Record<string, number> = {
			ArrowLeft: -1,
			ArrowRight: 1,
			ArrowUp: -9,
			ArrowDown: 9
		};
		const d = moves[e.key];
		if (d === undefined) return;
		let j = i + d;
		while (j >= 0 && j < 81 && cells[j].given !== null) j += d;
		if (j >= 0 && j < 81 && inputs[j]) {
			e.preventDefault();
			inputs[j]!.focus();
		}
	}
</script>

<div class="sudoku" role="group" aria-label="Sudoku grid">
	{#each cells as cell, i (cell.name)}
		{@const cls = [
			'cell',
			{
				given: cell.given !== null,
				bad: conflicts.has(i),
				right: cell.col % 3 === 0 && cell.col < 9,
				bottom: cell.row % 3 === 0 && cell.row < 9
			}
		]}
		<div class={cls}>
			{#if cell.given !== null}
				<span class="digit" aria-label="X{cell.row}{cell.col} = {cell.given} (given)"
					>{cell.given}</span
				>
			{:else}
				{#if candidates && cell.value === null}
					<span class="marks" aria-hidden="true">
						{#each [1, 2, 3, 4, 5, 6, 7, 8, 9] as d (d)}
							<span>{candidates[i].includes(d) ? d : ''}</span>
						{/each}
					</span>
				{/if}
				<input
					bind:this={inputs[i]}
					type="text"
					inputmode="numeric"
					autocomplete="off"
					maxlength="2"
					aria-label="X{cell.row}{cell.col}{candidates && cell.value === null
						? `, candidates ${candidates[i].join(' ') || 'none'}`
						: ''}{conflicts.has(i) ? ', repeated in its unit' : ''}"
					value={cell.value ?? ''}
					oninput={(e) => input(e, cell)}
					onkeydown={(e) => keydown(e, i)}
				/>
			{/if}
		</div>
	{/each}
</div>

<style>
	.sudoku {
		display: grid;
		grid-template-columns: repeat(9, minmax(0, 1fr));
		width: min(100%, 30rem);
		margin: 0 auto;
		border: 2px solid var(--node-stroke);
		background: var(--surface);
	}
	.cell {
		position: relative;
		aspect-ratio: 1;
		min-width: 0;
		border-right: 1px solid var(--border-strong);
		border-bottom: 1px solid var(--border-strong);
	}
	.cell:nth-child(9n) {
		border-right: 0;
	}
	.cell.right {
		border-right: 2px solid var(--node-stroke);
	}
	.cell.bottom {
		border-bottom: 2px solid var(--node-stroke);
	}
	.cell:nth-last-child(-n + 9) {
		border-bottom: 0;
	}
	.cell.given {
		background: var(--surface-2);
	}
	.digit,
	input {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		font-size: clamp(0.9rem, 4vw, 1.35rem);
		text-align: center;
	}
	.digit {
		font-weight: 700;
	}
	input {
		position: relative;
		z-index: 1;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--accent);
		font-weight: 600;
		caret-color: var(--accent);
	}
	input:focus-visible {
		outline: 3px solid var(--focus);
		outline-offset: -3px;
	}
	.cell.bad {
		background: var(--reject-soft);
		box-shadow: inset 0 0 0 2px var(--reject);
	}
	.cell.bad input,
	.cell.bad .digit {
		color: var(--reject);
	}
	.marks {
		position: absolute;
		inset: 2px;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		color: var(--heuristic);
		font-family: var(--font-mono);
		font-size: clamp(0.45rem, 1.6vw, 0.62rem);
		line-height: 1;
		text-align: center;
		pointer-events: none;
	}
	.marks span {
		display: grid;
		place-items: center;
	}
</style>
