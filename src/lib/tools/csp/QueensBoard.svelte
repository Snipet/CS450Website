<!--
@component
An n × n board for n-queens in the slide 8 formulation (Constraint
Satisfaction Problems): row i holds the queen Qᵢ, in column Qᵢ. Queens that
attack each other are outlined in red. With `domains`, the squares no longer
in an unassigned row's domain are crossed. With `onselect` the squares are
buttons that place (or remove) the row's queen.
-->
<script lang="ts">
	import type { Assignment, Domains } from '$lib/theory/csp';

	interface Props {
		n: number;
		/** Column of the queen in each row (1-based), by row index 0 … n − 1. */
		values: Assignment;
		/** Pairs of rows (0-based) whose queens attack each other. */
		violated?: readonly (readonly [number, number])[];
		/** Remaining columns per row (unassigned rows show the rest crossed). */
		domains?: Domains | null;
		/** Row being assigned. */
		current?: number | null;
		onselect?: (row: number, column: number) => void;
		label: string;
	}

	let {
		n,
		values,
		violated = [],
		domains = null,
		current = null,
		onselect,
		label
	}: Props = $props();

	const attacked = $derived(new Set(violated.flat()));
	const cells = $derived(
		Array.from({ length: n * n }, (_, k) => ({ row: Math.floor(k / n), col: (k % n) + 1 }))
	);

	function cellText(row: number, col: number): string {
		const q = values[row] === col;
		const parts = [`Row ${row + 1}, column ${col}`];
		if (q) parts.push(`queen Q${row + 1}${attacked.has(row) ? ', attacked' : ''}`);
		else if (domains && values[row] === undefined && !domains[row].includes(col))
			parts.push('not in the domain');
		return parts.join(': ');
	}
</script>

<div class="board" role="group" aria-label={label} style="--n: {n}">
	{#each cells as c (c.row * n + c.col)}
		{@const q = values[c.row] === c.col}
		{@const out = !!domains && values[c.row] === undefined && !domains[c.row].includes(c.col)}
		{@const cls = [
			'cell',
			{
				dark: (c.row + c.col) % 2 === 0,
				queen: q,
				attacked: q && attacked.has(c.row),
				out,
				currentRow: current === c.row
			}
		]}
		{#if onselect}
			<button
				type="button"
				class={cls}
				aria-label={cellText(c.row, c.col)}
				aria-pressed={q}
				onclick={() => onselect?.(c.row, c.col)}
			>
				{#if q}<span class="glyph" aria-hidden="true">♛</span>{/if}
			</button>
		{:else}
			<div class={cls} role="img" aria-label={cellText(c.row, c.col)}>
				{#if q}<span class="glyph" aria-hidden="true">♛</span>{:else if out}<span
						class="x"
						aria-hidden="true">×</span
					>{/if}
			</div>
		{/if}
	{/each}
</div>

<style>
	.board {
		display: grid;
		grid-template-columns: repeat(var(--n), minmax(0, 1fr));
		width: min(100%, calc(var(--n) * 3.25rem));
		margin: 0 auto;
		border: 2px solid var(--node-stroke);
	}
	.cell {
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		min-width: 0;
		padding: 0;
		border: 0;
		background: var(--surface);
		color: var(--text);
		font-size: clamp(1rem, 4vw, 1.6rem);
		line-height: 1;
	}
	.cell.dark {
		background: var(--surface-3);
	}
	button.cell {
		cursor: pointer;
	}
	button.cell:hover {
		box-shadow: inset 0 0 0 2px var(--border-strong);
	}
	button.cell:focus-visible {
		position: relative;
		z-index: 1;
		outline: 3px solid var(--focus);
		outline-offset: -3px;
	}
	.cell.currentRow {
		box-shadow: inset 0 0 0 2px var(--active);
	}
	.cell.attacked {
		background: var(--reject-soft);
		box-shadow: inset 0 0 0 3px var(--reject);
		color: var(--reject);
	}
	.x {
		color: var(--text-3);
		font-size: 0.8em;
	}
</style>
