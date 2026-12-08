<!--
@component
The Bellman backup of one square (Reinforcement Learning slides 18 and 22): every action's
outcomes with their probabilities, its expected value Σ P(s′|s,a)[R + γV(s′)], the best
action, and the arithmetic in the slides' form. Under policy iteration it lists Qπ(s, a)
and marks the policy's action.
-->
<script lang="ts">
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Disclosure from '$lib/components/ui/Disclosure.svelte';
	import BellmanTree from './BellmanTree.svelte';
	import { ARROWS, placeName, type GridAction, type StateBackup } from '$lib/theory/rl';
	import { backupArithmetic, nameList, outcomesText, valueOf } from './describe';
	import { formatSigned, formatValue } from './format';
	import type { MdpRun, StepView } from './view';

	interface Props {
		run: MdpRun;
		view: StepView;
		state: number;
		b: StateBackup;
		/** The backup of the values on screen (for the "Bellman holds" check). */
		check: StateBackup;
	}

	let { run, view, state, b, check }: Props = $props();

	const mdp = $derived(run.mdp);
	const name = $derived(mdp.states[state]);
	const exit = $derived(mdp.exits[state]);
	const policyAction = $derived(run.pi ? view.policy[state] : null);
	const evaluated = $derived(run.pi ? (view.kind === 'improve' ? null : view.policy[state]) : null);
	const shown = $derived(view.values[state]);
	const holds = $derived(Math.abs(check.value - shown) < 0.0005);
	const best = $derived(b.actions[b.best[0]]);
	const tied = $derived(b.best.map((a) => mdp.actions[a]));
	const arrow = (a: number) => ARROWS[mdp.actions[a] as GridAction];

	const heading = $derived.by(() => {
		if (run.pi)
			return `Qπ(s, a) = Σ P(s′|s,a)[R + γVπ(s′)] at s = ${name} for each action, round ${view.index}`;
		if (view.kind === 'start') return `What sweep 1 computes from these values`;
		return `How sweep ${view.index} computed ${valueOf(name)} from the values after sweep ${view.index - 1}`;
	});
</script>

<div class="inspector">
	{#if exit !== null}
		<p class="exit-note">
			{name} is an exit worth {formatSigned(exit)}: the episode ends there, and its value is never
			updated.
		</p>
	{:else}
		<p class="heading">{heading}</p>
		<div class="table-wrap">
			<table>
				<thead>
					<tr>
						<th scope="col">Action</th>
						<th scope="col">Outcomes</th>
						<th scope="col" class="num">Expected value</th>
					</tr>
				</thead>
				<tbody>
					{#each b.actions as row (row.action)}
						{@const isBest = b.best.includes(row.action)}
						<tr class={{ best: isBest, policy: policyAction === row.action }}>
							<th scope="row">
								<span class="arrow" aria-hidden="true">{arrow(row.action)}</span>
								{mdp.actions[row.action]}
								{#if run.pi && policyAction === row.action}<span class="tag">π</span>{/if}
							</th>
							<td class="outcomes">{outcomesText(mdp, row)}</td>
							<td class="num"
								>{formatValue(row.value)}{#if isBest}<span class="visually-hidden">
										(best)</span
									>{/if}</td
							>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<p class="arith">
			<strong>{mdp.actions[best.action]}:</strong>
			<span class="mono">{backupArithmetic(mdp, best)}</span>
		</p>

		{#if tied.length > 1}
			<p class="note">
				{nameList(tied)} tie (within 10⁻⁶); the arrow shows the first in the order Up, Down, Left, Right.
			</p>
		{/if}

		{#if run.pi}
			{#if evaluated !== null && view.kind === 'evaluate'}
				<p class="result">
					{valueOf(name, 'Vπ')} = Qπ(s, {mdp.actions[evaluated]}) = {formatValue(
						view.values[state]
					)}: the policy’s action, solved together with the other squares.
				</p>
			{:else if view.kind === 'improve'}
				{@const change = run.pi.rounds[view.index - 1].changes.find((c) => c.state === state)}
				<p class={['result', { switch: change }]}>
					{#if change}
						Switch {mdp.actions[change.from]} → {mdp.actions[change.to]}: {formatValue(
							change.toValue
						)}
						> {formatValue(change.fromValue)}.
					{:else}
						Keep {policyAction !== null ? mdp.actions[policyAction] : ''}: no action is worth more.
					{/if}
				</p>
			{/if}
		{:else if view.kind === 'start'}
			<p class="result">
				Sweep 1 sets {valueOf(name)} to the max, {formatValue(b.value)} ({mdp.actions[
					best.action
				]}).
			</p>
		{:else}
			<p class="result">
				{valueOf(name)} after sweep {view.index} = max = {formatValue(b.value)} ({mdp.actions[
					best.action
				]}).
			</p>
			{#if holds}
				<p class="check">
					<span aria-hidden="true">✓</span> Bellman holds here: backing up {name} from the values on screen
					gives {formatValue(check.value)} again.
				</p>
			{:else}
				<p class="note">
					The next sweep changes it to {formatValue(check.value)}: the values have not settled yet.
				</p>
			{/if}
		{/if}

		<Disclosure summary="As a game tree" openSummary="Hide the game tree">
			<BellmanTree {mdp} {b} />
			<p class="legend">
				Max node: you pick the action. Chance node: the world picks the outcome; take the average.
				Same as expectimax, with the world as the “dice”. <CitationTag
					cite={{ deck: 'rl', slide: 17 }}
				/>
			</p>
		</Disclosure>

		<Disclosure summary="Every action as arithmetic" openSummary="Hide the arithmetic">
			<ul class="all">
				{#each b.actions as row (row.action)}
					<li>
						<strong>{mdp.actions[row.action]}:</strong>
						<span class="mono">{backupArithmetic(mdp, row)}</span>
					</li>
				{/each}
			</ul>
			<p class="legend">
				Each term is P(s′|s,a) × (R + γ·V(s′)); a move into a wall or the edge stays put, and an
				exit enters with its value ({nameList(
					mdp.exits.flatMap((e, s) => (e === null ? [] : [placeName(mdp, s)]))
				)}).
			</p>
		</Disclosure>
	{/if}
</div>

<style>
	.inspector {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		font-size: var(--text-sm);
	}
	.inspector p {
		margin: 0;
		line-height: 1.55;
	}
	.heading {
		color: var(--text-2);
	}
	.table-wrap {
		overflow-x: auto;
	}
	table {
		width: 100%;
		font-size: var(--text-sm);
	}
	th,
	td {
		padding: 6px 8px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		letter-spacing: 0.03em;
	}
	tbody th {
		font-weight: 600;
		white-space: nowrap;
	}
	thead .num {
		font-family: var(--font-sans);
	}
	.num {
		text-align: right;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.outcomes {
		color: var(--text-2);
	}
	tr.best th,
	tr.best td {
		background: var(--accept-soft);
	}
	tr.best .num {
		color: var(--accept);
		font-weight: 700;
	}
	.arrow {
		display: inline-block;
		width: 1.1em;
	}
	.tag {
		margin-left: 4px;
		padding: 0 5px;
		border-radius: 999px;
		background: var(--explored-soft);
		color: var(--explored);
		font-size: var(--text-xs);
	}
	.arith {
		overflow-wrap: anywhere;
	}
	.mono {
		font-family: var(--font-mono);
		font-size: 0.92em;
	}
	.result {
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--explored);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--surface-2);
	}
	.result.switch {
		border-left-color: var(--active);
		background: var(--active-soft);
	}
	.check {
		color: var(--accept);
		font-weight: 500;
	}
	.note,
	.legend,
	.exit-note {
		color: var(--text-2);
	}
	.all {
		margin: 0;
		padding-left: 1.1rem;
		overflow-wrap: anywhere;
	}
	.all li + li {
		margin-top: var(--space-1);
	}
	.legend {
		margin-top: var(--space-2) !important;
		font-size: var(--text-xs);
	}
</style>
