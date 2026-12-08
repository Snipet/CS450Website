<!--
@component
An n-queens board for local search (Constraint Satisfaction Problems,
slides 49–50): one queen per column, each empty square showing how many
queens would attack its column's queen there, attacking pairs joined by red
lines, the last move marked. With `onpick`, the conflicted columns get a
button above them that moves that column's queen.
-->
<script lang="ts">
	import type { BoardView } from './view';

	interface Props {
		view: BoardView;
		/** Show the conflict count in every square. */
		counts: boolean;
		onpick?: (column: number) => void;
		label: string;
	}

	let { view, counts, onpick, label }: Props = $props();

	const n = $derived(view.rows.length);
	const S = 48;
	const attacked = $derived(new Set(view.pairs.flat()));
</script>

<div class="mc" style="--n: {n}">
	{#if onpick}
		<div class="picks" role="group" aria-label="Move a conflicted column">
			{#each view.rows.map((_, i) => i) as c (c)}
				<button
					type="button"
					disabled={!view.conflicted.includes(c)}
					aria-label="Move the queen of column {c + 1}"
					onclick={() => onpick?.(c)}>{c + 1}</button
				>
			{/each}
		</div>
	{/if}
	<svg viewBox="0 0 {n * S} {n * S}" role="img" aria-label={label}>
		{#each Array.from({ length: n * n }, (_, k) => k) as k (k)}
			{@const c = k % n}
			{@const r = Math.floor(k / n) + 1}
			{@const queen = view.rows[c] === r}
			{@const moved = view.moved !== null && view.moved.column === c}
			<rect
				class={['sq', { dark: (r + c) % 2 === 0, col: moved }]}
				x={c * S}
				y={(r - 1) * S}
				width={S}
				height={S}
			/>
			{#if moved && view.moved?.from === r && !queen}
				<text class="ghost" x={c * S + S / 2} y={(r - 1) * S + S / 2 + 9}>♛</text>
			{/if}
			{#if queen}
				<text
					class={['queen', { bad: attacked.has(c) }]}
					x={c * S + S / 2}
					y={(r - 1) * S + S / 2 + 10}>♛</text
				>
				{#if counts}
					<text
						class={['count', 'onq', { bad: attacked.has(c) }]}
						x={c * S + S - 5}
						y={(r - 1) * S + 12}>{view.counts[c][r - 1]}</text
					>
				{/if}
			{:else if counts && !(moved && view.moved?.from === r)}
				<text
					class={['count', { zero: view.counts[c][r - 1] === 0 }]}
					x={c * S + S / 2}
					y={(r - 1) * S + S / 2 + 5}>{view.counts[c][r - 1]}</text
				>
			{/if}
		{/each}
		{#each view.pairs as [a, b] (a + ',' + b)}
			<line
				class="attack"
				x1={a * S + S / 2}
				y1={(view.rows[a] - 1) * S + S / 2}
				x2={b * S + S / 2}
				y2={(view.rows[b] - 1) * S + S / 2}
			/>
		{/each}
	</svg>
</div>

<style>
	.mc {
		width: min(100%, calc(var(--n) * 3.4rem));
		margin: 0 auto;
	}
	.picks {
		display: grid;
		grid-template-columns: repeat(var(--n), minmax(0, 1fr));
		gap: 2px;
		margin-bottom: 4px;
	}
	.picks button {
		padding: 2px 0;
		border: 1px solid var(--accent);
		border-radius: var(--radius-sm);
		background: var(--accent-soft);
		color: var(--accent);
		font-size: var(--text-xs);
		font-weight: 600;
		cursor: pointer;
	}
	.picks button:disabled {
		border-color: var(--border);
		background: transparent;
		color: var(--text-3);
		cursor: default;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		border: 2px solid var(--node-stroke);
	}
	.sq {
		fill: var(--surface);
	}
	.sq.dark {
		fill: var(--surface-3);
	}
	.sq.col {
		fill: var(--active-soft);
	}
	.queen {
		fill: var(--text);
		font-size: 30px;
		text-anchor: middle;
	}
	.queen.bad {
		fill: var(--reject);
	}
	.ghost {
		fill: var(--text-3);
		opacity: 0.35;
		font-size: 26px;
		text-anchor: middle;
	}
	.count {
		fill: var(--heuristic);
		font-family: var(--font-mono);
		font-size: 14px;
		text-anchor: middle;
	}
	.count.zero {
		font-weight: 700;
	}
	.count.onq {
		font-size: 11px;
		text-anchor: end;
	}
	.count.bad {
		fill: var(--reject);
	}
	.attack {
		stroke: var(--reject);
		stroke-width: 2;
		stroke-dasharray: 5 3;
		opacity: 0.8;
	}
</style>
