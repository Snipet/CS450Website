<!--
@component
A cryptarithm written as a column addition (Constraint Satisfaction
Problems, slide 9): the carries X₁, X₂, … above, each letter with its digit,
and each column outlined in green when its constraint holds, red when it
fails.
-->
<script lang="ts">
	import type { Cryptarithm, Value } from '$lib/theory/csp';
	import { cryptColumns } from './grids';
	import { displayName } from './view';

	interface Props {
		puzzle: Cryptarithm;
		values: Readonly<Record<string, Value>>;
	}

	let { puzzle, values }: Props = $props();

	const columns = $derived(cryptColumns(puzzle, values));
	/** Columns from the left, plus a leading column for a longer sum. */
	const width = $derived(puzzle.words[2].length);
	const cols = $derived(
		Array.from({ length: width }, (_, k) => {
			const fromRight = width - 1 - k;
			return { k, column: columns[fromRight] ?? null, letter: puzzle.words[2][k] };
		})
	);
	const digit = (name: string | null | undefined) => {
		if (!name) return '';
		const v = values[name];
		return typeof v === 'number' ? String(v) : '·';
	};
	const statusWord = {
		satisfied: 'holds',
		violated: 'fails',
		unchecked: 'not checked yet'
	} as const;
</script>

<div
	class="crypt"
	role="group"
	aria-label="{puzzle.words[0]} + {puzzle.words[1]} = {puzzle.words[2]}"
>
	<div class="grid" style="grid-template-columns: 1.5rem repeat({width}, 3rem)">
		<span class="op"></span>
		{#each cols as c (c.k)}
			<span class="carry">
				{#if c.column?.carryIn}
					<span class="cname">{displayName(c.column.carryIn.name)}</span>
					<span class="cval">{digit(c.column.carryIn.name)}</span>
				{/if}
			</span>
		{/each}
		<span class="op"></span>
		{#each cols as c (c.k)}
			{@const t = c.column?.top}
			<span class={['cell', c.column?.status]}>
				{#if t}<span class="letter">{t.name}</span><span class="val">{digit(t.name)}</span>{/if}
			</span>
		{/each}
		<span class="op">+</span>
		{#each cols as c (c.k)}
			{@const b = c.column?.bottom}
			<span class={['cell', c.column?.status]}>
				{#if b}<span class="letter">{b.name}</span><span class="val">{digit(b.name)}</span>{/if}
			</span>
		{/each}
		<span class="rule" style="grid-column: 1 / span {width + 1}"></span>
		<span class="op"></span>
		{#each cols as c (c.k)}
			<span class={['cell', 'sum', c.column?.status ?? (c.letter ? 'carry-out' : '')]}>
				<span class="letter">{c.letter}</span><span class="val">{digit(c.letter)}</span>
			</span>
		{/each}
	</div>
	<ul class="columns">
		{#each columns as col, i (i)}
			{@const left = [col.top, col.bottom, col.carryIn]
				.filter((x) => x !== null)
				.map((x) => displayName(x!.name))}
			<li class={col.status}>
				<span class="eq"
					>{left.join(' + ')} = {col.sum.name}{col.carryOut
						? ` + 10 · ${displayName(col.carryOut.name)}`
						: ''}</span
				>
				<span class="st">{statusWord[col.status]}</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.crypt {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: var(--space-4) var(--space-6);
	}
	.grid {
		display: grid;
		gap: 4px;
		align-items: center;
	}
	.op {
		color: var(--text-2);
		font-size: var(--text-xl);
		text-align: center;
	}
	.carry {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-height: 2.2rem;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.cname {
		font-style: italic;
	}
	.cval {
		font-family: var(--font-mono);
	}
	.cell {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-height: 3.4rem;
		padding: 2px 0;
		border: 2px solid transparent;
		border-radius: var(--radius-sm);
	}
	.cell.satisfied {
		border-color: var(--accept);
		background: var(--accept-soft);
	}
	.cell.violated {
		border-color: var(--reject);
		background: var(--reject-soft);
	}
	.letter {
		font-family: var(--font-serif);
		font-size: var(--text-xl);
		font-weight: 600;
	}
	.val {
		color: var(--accent);
		font-family: var(--font-mono);
		font-size: var(--text-base);
		font-weight: 600;
	}
	.rule {
		height: 2px;
		background: var(--node-stroke);
	}
	.columns {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	.columns li {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--space-2);
		padding: 2px 8px;
		border-left: 3px solid var(--border-strong);
	}
	.columns li.satisfied {
		border-color: var(--accept);
	}
	.columns li.violated {
		border-color: var(--reject);
	}
	.eq {
		font-family: var(--font-mono);
	}
	.st {
		color: var(--text-3);
	}
	.violated .st {
		color: var(--reject);
	}
	.satisfied .st {
		color: var(--accept);
	}
</style>
