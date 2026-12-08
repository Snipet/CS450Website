<!--
@component
The Q table: one row per state, one column per action, with the visits N(s, a), the
largest Q (V = maxₐ Q), the greedy action, and value iteration's V* and action next to it.
The entry updated at this step is outlined; a row's button selects its state.
-->
<script lang="ts">
	import type { Mdp } from '$lib/theory/rl';
	import { formatNumber } from './format';
	import { ordinary } from './view';

	interface Props {
		mdp: Mdp;
		q: readonly (readonly number[])[];
		visits: readonly (readonly number[])[];
		policy: readonly (number | null)[];
		optimal: { values: readonly number[]; policy: readonly (number | null)[] };
		current: { state: number; action: number } | null;
		selected: number;
		onselect: (state: number) => void;
	}

	let { mdp, q, visits, policy, optimal, current, selected, onselect }: Props = $props();

	const states = $derived(ordinary(mdp));
</script>

<div class="table-wrap">
	<table>
		<caption class="visually-hidden">Q(s, a) for each state and action</caption>
		<thead>
			<tr>
				<th scope="col">s</th>
				{#each mdp.actions as a (a)}<th scope="col" class="num">{a}</th>{/each}
				<th scope="col" class="num">max Q</th>
				<th scope="col">Greedy</th>
				<th scope="col" class="num ref">V*</th>
				<th scope="col" class="ref">π*</th>
			</tr>
		</thead>
		<tbody>
			{#each states as s (s)}
				{@const greedy = policy[s]}
				{@const best = optimal.policy[s]}
				<tr class={{ selected: s === selected }}>
					<th scope="row">
						<button type="button" aria-pressed={s === selected} onclick={() => onselect(s)}
							>{mdp.states[s]}</button
						>
					</th>
					{#each mdp.actions as action, a (a)}
						<td
							title="Q({mdp.states[s]}, {action})"
							class={[
								'num',
								{ now: current?.state === s && current.action === a, top: greedy === a }
							]}
						>
							{formatNumber(q[s][a])}
							<span class="n" title="Times taken">n={visits[s][a]}</span>
						</td>
					{/each}
					<td class="num">{formatNumber(Math.max(...q[s]))}</td>
					<td class={{ off: greedy !== null && greedy !== best }}
						>{greedy === null ? '—' : mdp.actions[greedy]}</td
					>
					<td class="num ref">{formatNumber(optimal.values[s], 3)}</td>
					<td class="ref">{best === null ? '—' : mdp.actions[best]}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.table-wrap {
		overflow-x: auto;
	}
	table {
		min-width: 100%;
		font-size: var(--text-sm);
	}
	th,
	td {
		padding: 4px 8px;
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
		font-variant-numeric: tabular-nums;
	}
	tbody .num {
		font-family: var(--font-mono);
	}
	.n {
		display: block;
		color: var(--text-3);
		font-family: var(--font-sans);
		font-size: 0.7rem;
	}
	td.top {
		font-weight: 700;
	}
	td.now {
		outline: 2px solid var(--active);
		outline-offset: -2px;
		background: var(--active-soft);
	}
	td.off {
		color: var(--reject);
		font-weight: 600;
	}
	.ref {
		color: var(--text-3);
	}
	tbody th button {
		padding: 2px 6px;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--accent);
		font: inherit;
		cursor: pointer;
	}
	tr.selected th,
	tr.selected td {
		background: var(--accent-soft);
	}
	tr.selected td.now {
		background: var(--active-soft);
	}
</style>
