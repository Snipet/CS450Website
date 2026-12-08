<!--
@component
Value iteration by hand on the corridor of slide 20: squares A, B, C, then a Goal worth 10;
moves are certain. One row per sweep, each from the previous row, with the backups of the
squares that changed.
-->
<script lang="ts">
	import Callout from '$lib/components/ui/Callout.svelte';
	import NumberField from '$lib/components/ui/NumberField.svelte';
	import {
		MAX_CORRIDOR,
		MIN_CORRIDOR,
		corridorMdp,
		valueIteration,
		type CorridorSpec
	} from '$lib/theory/rl';
	import { corridorLines } from './corridor-view';
	import { formatNumber } from './format';
	import { MAX_GOAL, MAX_STEP_REWARD } from './state';

	interface Props {
		squares: number;
		goal: number;
		gamma: number;
		reward: number;
	}

	let {
		squares = $bindable(),
		goal = $bindable(),
		gamma = $bindable(),
		reward = $bindable()
	}: Props = $props();

	const spec = $derived<CorridorSpec>({ squares, goal, gamma, stepReward: reward });
	const mdp = $derived(corridorMdp(spec));
	const run = $derived(valueIteration(mdp, { maxSweeps: 60 }));
	const names = $derived(mdp.states.slice(0, -1));
	const lines = $derived(corridorLines(mdp, run));
</script>

<div class="corridor">
	<div
		class="strip"
		role="img"
		aria-label="The corridor: {mdp.states.join(', ')} (worth {formatNumber(goal)})"
	>
		{#each mdp.states as name, i (name)}
			<div class={['sq', { goal: i === mdp.states.length - 1 }]}>
				{i === mdp.states.length - 1 ? `Goal = ${formatNumber(goal)}` : name}
			</div>
		{/each}
	</div>

	<div class="fields">
		<NumberField
			label="Squares before the Goal"
			bind:value={squares}
			min={MIN_CORRIDOR}
			max={MAX_CORRIDOR}
			size="sm"
		/>
		<NumberField
			label="Goal value"
			bind:value={goal}
			min={-MAX_GOAL}
			max={MAX_GOAL}
			step={1}
			size="sm"
		/>
		<NumberField label="γ" bind:value={gamma} min={0} max={1} step={0.05} size="sm" />
		<NumberField
			label="Step reward"
			bind:value={reward}
			min={-MAX_STEP_REWARD}
			max={MAX_STEP_REWARD}
			step={0.1}
			size="sm"
		/>
	</div>

	{#each run.diagnostics as d, i (i)}
		<Callout tone="warn">{d.message}</Callout>
	{/each}

	<div class="table-wrap">
		<table>
			<thead>
				<tr>
					<th scope="col">Sweep</th>
					{#each names as n (n)}<th scope="col" class="num">V({n})</th>{/each}
				</tr>
			</thead>
			<tbody>
				{#each run.sweeps as sweep (sweep.index)}
					<tr>
						<th scope="row">{sweep.index}</th>
						{#each names as n, s (n)}
							<td class="num"
								>{formatNumber(
									sweep.values[s],
									4
								)}{#if s === names.length - 1 && sweep.index === run.sweeps.length - 1 && run.converged}
									&nbsp;(done){/if}</td
							>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<ul class="lines">
		{#each lines as line, i (i)}
			<li>{line}</li>
		{/each}
	</ul>
</div>

<style>
	.corridor {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		font-size: var(--text-sm);
	}
	.strip {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.sq {
		flex: 1 1 3.5rem;
		max-width: 7rem;
		padding: var(--space-2) var(--space-1);
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		font-weight: 600;
		text-align: center;
		white-space: nowrap;
	}
	.sq.goal {
		flex-basis: 6rem;
		border-color: transparent;
		background: var(--info);
		color: var(--accent-contrast);
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
		gap: var(--space-2) var(--space-3);
	}
	.fields :global(input) {
		width: 6ch;
	}
	.table-wrap {
		overflow-x: auto;
	}
	table {
		min-width: 100%;
	}
	th,
	td {
		padding: 4px 10px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.num {
		text-align: right;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
	thead .num {
		font-family: var(--font-sans);
	}
	.lines {
		margin: 0;
		padding-left: 1.1rem;
		color: var(--text-2);
		line-height: 1.6;
	}
</style>
