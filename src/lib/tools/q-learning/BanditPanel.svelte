<!--
@component
Exploration vs. exploitation with three slot machines (slide 30): the averages and plays so
far, the machine exploitation picks, ε-greedy's probabilities, and simulated plays with
ε = 0, the chosen ε, and ε = 1 from the same estimates and seed.
-->
<script lang="ts">
	import NumberField from '$lib/components/ui/NumberField.svelte';
	import { MAX_BANDIT_PLAYS } from '$lib/theory/rl';
	import { banditSummary } from './bandit-view';
	import { formatNumber, formatPercent } from './format';
	import { MAX_SEED, type QToolState } from './state';

	interface Props {
		state: QToolState;
		onchange: (patch: Partial<QToolState>) => void;
	}

	let { state, onchange }: Props = $props();

	const summary = $derived(banditSummary(state));
	const set = (key: 'averages' | 'plays' | 'chances', i: number, v: number) =>
		onchange({ [key]: state[key].map((x, j) => (j === i ? v : x)) });
</script>

<div class="bandit">
	<p class="lead">Three slot machines. You’ve tried each a few times. Which do you play next?</p>
	<div class="machines">
		{#each summary.machines as m, i (m.name)}
			<div class={['machine', { best: summary.best.includes(i) }]}>
				<p class="name">Machine {m.name}</p>
				<NumberField
					label="Average so far"
					value={m.average}
					min={0}
					max={1}
					step={0.05}
					size="sm"
					onchange={(v) => set('averages', i, v)}
				/>
				<NumberField
					label="Plays"
					value={m.plays}
					min={0}
					max={1000}
					size="sm"
					onchange={(v) => set('plays', i, v)}
				/>
				<p class="prob">
					ε-greedy plays it with probability <strong
						>{formatPercent(summary.probabilities[i])}</strong
					>
				</p>
				<div class="bar" aria-hidden="true">
					<span style="width: {summary.probabilities[i] * 100}%"></span>
				</div>
			</div>
		{/each}
	</div>
	<div class="row">
		<NumberField
			label="ε"
			value={state.banditEpsilon}
			min={0}
			max={1}
			step={0.05}
			size="sm"
			onchange={(v) => onchange({ banditEpsilon: v })}
		/>
		<p class="note">
			Exploit: play {summary.best.map((i) => summary.machines[i].name).join(' or ')} (best average so
			far). ε-greedy: with probability ε act randomly (each machine ε/3), otherwise act best.
		</p>
	</div>

	<h3 class="sub">Simulated plays</h3>
	<p class="note">
		Each play pays 1 with the machine’s true chance, else 0, and updates that machine’s average. The
		true chances are not on the slide; set them here.
	</p>
	<div class="row">
		{#each summary.machines as m, i (m.name)}
			<NumberField
				label="True chance {m.name}"
				value={state.chances[i]}
				min={0}
				max={1}
				step={0.05}
				size="sm"
				onchange={(v) => set('chances', i, v)}
			/>
		{/each}
		<NumberField
			label="Simulated plays"
			value={state.banditPlays}
			min={1}
			max={MAX_BANDIT_PLAYS}
			step={1}
			size="sm"
			onchange={(v) => onchange({ banditPlays: v })}
		/>
		<NumberField
			label="Seed"
			value={state.banditSeed}
			min={0}
			max={MAX_SEED}
			size="sm"
			onchange={(v) => onchange({ banditSeed: v })}
		/>
	</div>
	<div class="table-wrap">
		<table>
			<thead>
				<tr>
					<th scope="col">ε</th>
					{#each summary.machines as m (m.name)}<th scope="col" class="num">Plays of {m.name}</th
						>{/each}
					<th scope="col" class="num">Random plays</th>
					<th scope="col" class="num">Total payoff</th>
					<th scope="col" class="num">Per play</th>
				</tr>
			</thead>
			<tbody>
				{#each summary.runs as r (r.epsilon)}
					<tr class={{ chosen: r.epsilon === state.banditEpsilon }}>
						<th scope="row">
							{formatNumber(r.epsilon)}{r.epsilon === 0
								? ' (never explore)'
								: r.epsilon === 1
									? ' (always explore)'
									: ''}
						</th>
						{#each r.run.counts as c, i (i)}<td class="num">{c}</td>{/each}
						<td class="num">{r.explored}</td>
						<td class="num">{r.run.total}</td>
						<td class="num">{formatNumber(r.run.total / Math.max(1, r.run.plays.length), 3)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="note">Never exploring: stuck with a so-so choice. Always exploring: never cash in.</p>
</div>

<style>
	.bandit {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		font-size: var(--text-sm);
	}
	.bandit p {
		margin: 0;
	}
	.lead {
		font-weight: 500;
	}
	.machines {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
		gap: var(--space-3);
	}
	.machine {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.machine.best {
		border-color: var(--accept);
		box-shadow: inset 0 0 0 1px var(--accept);
	}
	.name {
		font-weight: 700;
	}
	.prob {
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.bar {
		height: 6px;
		border-radius: 3px;
		background: var(--surface-3);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		background: var(--accent);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-4);
	}
	.row .note {
		flex: 1 1 18rem;
	}
	.note {
		color: var(--text-2);
	}
	.sub {
		margin: var(--space-2) 0 0;
		font-size: var(--text-base);
	}
	.table-wrap {
		overflow-x: auto;
	}
	table {
		min-width: 100%;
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
	tbody th {
		font-weight: 500;
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	tr.chosen th,
	tr.chosen td {
		background: var(--accent-soft);
	}
</style>
