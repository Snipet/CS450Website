<!--
@component
Value iteration sweep by sweep (the table behind slide 21), or policy iteration round by
round: one row per sweep or round, one column per ordinary square. Long runs list the first
sweeps, a window around the current one, and the last. A row's button jumps to its step.
-->
<script lang="ts">
	import { isExit } from '$lib/theory/rl';
	import { formatChange } from './describe';
	import { formatValue } from './format';
	import { sweepWindow, type MdpRun } from './view';

	interface Props {
		run: MdpRun;
		step: number;
		onjump: (step: number) => void;
	}

	let { run, step, onjump }: Props = $props();

	const mdp = $derived(run.mdp);
	const columns = $derived(mdp.states.flatMap((name, s) => (isExit(mdp, s) ? [] : [{ s, name }])));
	const rows = $derived(
		run.pi
			? run.pi.rounds.map((_, i) => i)
			: sweepWindow(run.vi.sweeps.length, Math.min(step, run.vi.sweeps.length - 1))
	);
	const currentRow = $derived(run.pi ? Math.floor(step / 2) : step);
</script>

<div class="table-wrap">
	<table>
		<caption class="visually-hidden">
			{run.pi
				? 'Values Vπ per round of policy iteration'
				: 'Values after each sweep of value iteration'}
		</caption>
		<thead>
			<tr>
				<th scope="col">{run.pi ? 'Round' : 'Sweep'}</th>
				{#each columns as c (c.s)}<th scope="col" class="num">{c.name}</th>{/each}
				<th scope="col" class="last">{run.pi ? 'Switches' : 'Largest change'}</th>
			</tr>
		</thead>
		<tbody>
			{#each rows as k, i (k ?? `gap-${i}`)}
				{#if k === null}
					<tr class="gap"><td colspan={columns.length + 2}>⋮</td></tr>
				{:else if run.pi}
					{@const round = run.pi.rounds[k]}
					<tr class={{ current: k === currentRow }}>
						<th scope="row">
							<button type="button" onclick={() => onjump(k * 2)} aria-label="Go to round {k + 1}"
								>{k + 1}</button
							>
						</th>
						{#each columns as c (c.s)}
							{@const flips = round.changes.some((x) => x.state === c.s)}
							<td class={['num', { flip: flips }]}>{formatValue(round.values[c.s])}</td>
						{/each}
						<td class="last">
							{round.changes.length
								? round.changes
										.map(
											(x) => `${mdp.states[x.state]} ${mdp.actions[x.from]} → ${mdp.actions[x.to]}`
										)
										.join(', ')
								: 'none'}
						</td>
					</tr>
				{:else}
					{@const sweep = run.vi.sweeps[k]}
					<tr class={{ current: k === currentRow }}>
						<th scope="row">
							<button type="button" onclick={() => onjump(k)} aria-label="Go to sweep {k}"
								>{k}</button
							>
						</th>
						{#each columns as c (c.s)}
							<td class="num">{formatValue(sweep.values[c.s])}</td>
						{/each}
						<td class="last num">
							{k === 0
								? '—'
								: formatChange(
										sweep.change
									)}{#if k === run.vi.sweeps.length - 1 && run.vi.converged}
								&nbsp;(done){/if}
						</td>
					</tr>
				{/if}
			{/each}
		</tbody>
	</table>
</div>

<style>
	.table-wrap {
		overflow-x: auto;
		max-width: 100%;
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
		position: sticky;
		top: 0;
		background: var(--surface);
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
	.last {
		color: var(--text-2);
	}
	tbody th {
		width: 3.5rem;
	}
	tbody th button {
		min-width: 2.2rem;
		padding: 2px 6px;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--accent);
		font: inherit;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
	}
	tbody th button:hover {
		background: var(--accent-soft);
	}
	tr.current th,
	tr.current td {
		background: var(--active-soft);
	}
	tr.current th button {
		border-color: var(--active);
	}
	td.flip {
		color: var(--active);
		font-weight: 700;
	}
	tr.gap td {
		padding: 0 8px;
		color: var(--text-3);
		text-align: left;
	}
</style>
