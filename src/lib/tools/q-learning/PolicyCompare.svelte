<!--
@component
The learned greedy policy (from Q at this step) next to the optimal policy from value
iteration, which knows P and R. Squares where they differ are marked.
-->
<script lang="ts">
	import { ARROWS, isExit, type GridAction, type GridMdp, type Mdp } from '$lib/theory/rl';
	import { formatSigned } from './format';
	import { policyWords } from './view';

	interface Props {
		mdp: Mdp;
		grid: GridMdp | null;
		learned: readonly (number | null)[];
		optimal: readonly (number | null)[];
		differs: readonly number[];
	}

	let { mdp, grid, learned, optimal, differs }: Props = $props();

	const differsSet = $derived(new Set(differs));
	const total = $derived(mdp.states.filter((_, s) => !isExit(mdp, s)).length);
	const undecided = $derived(
		mdp.states.filter((_, s) => !isExit(mdp, s) && learned[s] === null).length
	);
	const arrow = (a: number | null) =>
		a === null ? '' : (ARROWS[mdp.actions[a] as GridAction] ?? mdp.actions[a]);
</script>

{#snippet board(policy: readonly (number | null)[], title: string, marks: boolean)}
	<figure class="board">
		<figcaption>{title}</figcaption>
		{#if grid}
			<div
				class="mini"
				style="--cols: {grid.world.columns}"
				role="img"
				aria-label="{title}: {policyWords(mdp, grid, policy)}"
			>
				{#each grid.stateOf as s, i (i)}
					{#if s === null}
						<span class="sq wall"></span>
					{:else if mdp.exits[s] !== null}
						<span class={['sq', 'exit', mdp.exits[s]! > 0 ? 'good' : 'bad']}
							>{formatSigned(mdp.exits[s]!)}</span
						>
					{:else}
						<span class={['sq', { off: marks && differsSet.has(s) }]}>{arrow(policy[s])}</span>
					{/if}
				{/each}
			</div>
		{:else}
			<div class="strip" role="img" aria-label="{title}: {policyWords(mdp, grid, policy)}">
				{#each mdp.states as name, s (name)}
					{#if mdp.exits[s] !== null}
						<span class="sq exit good wide">{name}</span>
					{:else}
						<span class={['sq', 'labelled', { off: marks && differsSet.has(s) }]}
							><small>{name}</small>{policy[s] === null ? '·' : mdp.actions[policy[s]!]}</span
						>
					{/if}
				{/each}
			</div>
		{/if}
	</figure>
{/snippet}

<div class="compare">
	<div class="boards">
		{@render board(learned, 'Learned: greedy on Q', true)}
		{@render board(optimal, 'Value iteration (knows P and R)', false)}
	</div>
	<p class="summary" role="status">
		{#if differs.length}
			The learned policy differs from value iteration’s at {differs
				.map((s) => mdp.states[s])
				.join(', ')}{undecided ? '' : '.'}
		{:else if !undecided}
			The learned policy matches value iteration’s in every square.
		{:else if undecided === total}
			No square has a preference yet: all Q values are equal.
		{:else}
			Where the learned policy has an arrow, it matches value iteration’s.
		{/if}
		{#if undecided && undecided < total}
			{differs.length ? ';' : ''}
			{undecided} of {total} squares have no preference yet (all their Q values are equal).
		{/if}
	</p>
</div>

<style>
	.compare {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.boards {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-4);
	}
	.board {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		min-width: 0;
		flex: 1 1 10rem;
		max-width: 16rem;
	}
	figcaption {
		color: var(--text-2);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.mini {
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		gap: 2px;
	}
	.strip {
		display: flex;
		gap: 2px;
	}
	.sq {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		aspect-ratio: 1;
		min-width: 0;
		border: 1px solid var(--border);
		border-radius: 3px;
		background: var(--surface-2);
		font-size: clamp(0.8rem, 3vw, 1rem);
		font-weight: 600;
	}
	.strip .sq {
		flex: 1 1 0;
		aspect-ratio: auto;
		padding: 4px 2px;
		font-size: var(--text-xs);
	}
	.sq small {
		color: var(--text-3);
		font-weight: 500;
	}
	.sq.wide {
		flex: 1.3 1 0;
	}
	.wall {
		border-color: transparent;
		background: var(--wall);
	}
	.exit {
		border-color: transparent;
		color: var(--accent-contrast);
		font-size: var(--text-xs);
	}
	.good {
		background: var(--info);
	}
	.bad {
		background: var(--reject);
	}
	.off {
		border-color: var(--reject);
		background: var(--reject-soft);
		color: var(--reject);
	}
	.summary {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
</style>
