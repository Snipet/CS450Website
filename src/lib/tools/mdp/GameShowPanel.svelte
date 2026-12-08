<!--
@component
The game show of slides 15–16: questions with prizes and chances of answering correctly; a
wrong answer loses everything. The table works backward from the last question: the value
of a question is the better of quitting or going on.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import NumberField from '$lib/components/ui/NumberField.svelte';
	import { MAX_PRIZE, MAX_QUESTIONS, solveGameShow } from '$lib/theory/rl';
	import { formatChance, formatMoney, formatNumber } from './format';

	interface Props {
		prizes: number[];
		chances: number[];
	}

	let { prizes = $bindable(), chances = $bindable() }: Props = $props();

	const questions = $derived(prizes.map((prize, i) => ({ prize, p: chances[i] ?? 0 })));
	const solution = $derived(solveGameShow(questions));
	const before = $derived(prizes.map((_, i) => prizes.slice(0, i).reduce((a, b) => a + b, 0)));
	const decisionOf = $derived(new Map(solution.rows.map((r) => [r.index, r])));

	function add() {
		if (prizes.length >= MAX_QUESTIONS) return;
		prizes = [...prizes, prizes[prizes.length - 1] ?? 100];
		chances = [...chances, 0.5];
	}
	function remove() {
		if (prizes.length <= 1) return;
		prizes = prizes.slice(0, -1);
		chances = chances.slice(0, -1);
	}
	function setPrize(i: number, v: number) {
		prizes = prizes.map((x, j) => (j === i ? v : x));
	}
	function setChance(i: number, v: number) {
		chances = chances.map((x, j) => (j === i ? v : x));
	}
</script>

<div class="show">
	<ol class="flow" aria-label="The questions in order">
		{#each prizes as prize, i (i)}
			{@const row = decisionOf.get(i)}
			<li class="q">
				<div class="box">
					<span class="qname">Q{i + 1}</span>
					<span>{formatMoney(prize)} question</span>
				</div>
				<div class="sub">Quit now: {formatMoney(before[i])}<br />Wrong: $0</div>
				{#if row}<span class={['decision', row.decision]}
						>{row.decision === 'go' ? 'go on' : 'quit'}</span
					>{/if}
			</li>
			<li class="arrow" aria-label="chance correct {formatChance(chances[i] ?? 0)}">
				<span>{formatChance(chances[i] ?? 0)}</span>
				<Icon name="arrow-right" size={18} />
			</li>
		{/each}
		<li class="q">
			<div class="box all">
				<span class="qname">All right</span>
				<span>{formatMoney(solution.total)}</span>
			</div>
		</li>
	</ol>
	<p class="caption">
		Fractions on the arrows: chance of answering correctly. A wrong answer loses everything.
	</p>

	<div class="table-wrap">
		<table>
			<thead>
				<tr>
					<th scope="col">Question</th>
					<th scope="col" class="num">Quit now</th>
					<th scope="col" class="num">Go on (expected)</th>
					<th scope="col" class="num">Value V</th>
				</tr>
			</thead>
			<tbody>
				{#each solution.rows as row (row.index)}
					<tr>
						<th scope="row">Q{row.index + 1}</th>
						<td class="num">{formatMoney(row.quit)}</td>
						<td class="num"
							>{formatNumber(row.p, 4)} × {formatMoney(row.next)} = {formatMoney(row.goOn)}</td
						>
						<td class={['num', 'value', row.decision]}>
							{formatMoney(row.value)} ({row.decision === 'go' ? 'go' : 'quit'})
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="caption">
		Value of a question = the better of quitting or going on; going on uses the value of the next
		question. Ties count as quitting. Playing this way is worth {formatMoney(solution.value)} at the start.
	</p>

	{#each solution.diagnostics as d, i (i)}
		<Callout tone={d.severity === 'error' ? 'error' : 'warn'}>{d.message}</Callout>
	{/each}

	<details class="edit">
		<summary>Edit the questions</summary>
		<div class="edit-body">
			{#each prizes as prize, i (i)}
				<div class="edit-row">
					<span class="qname">Q{i + 1}</span>
					<NumberField
						label="Prize ($)"
						value={prize}
						min={0}
						max={MAX_PRIZE}
						step={100}
						size="sm"
						onchange={(v) => setPrize(i, v)}
					/>
					<NumberField
						label="Chance correct"
						value={chances[i]}
						min={0}
						max={1}
						step={0.05}
						size="sm"
						onchange={(v) => setChance(i, v)}
					/>
				</div>
			{/each}
			<div class="edit-actions">
				<Button size="sm" onclick={add} disabled={prizes.length >= MAX_QUESTIONS}>
					{#snippet icon()}<Icon name="plus" />{/snippet}
					Add a question
				</Button>
				<Button size="sm" onclick={remove} disabled={prizes.length <= 1}>
					{#snippet icon()}<Icon name="minus" />{/snippet}
					Remove the last
				</Button>
			</div>
		</div>
	</details>
</div>

<style>
	.show {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		font-size: var(--text-sm);
	}
	.flow {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: var(--space-2) 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.q {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		min-width: 6.5rem;
	}
	.box {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius);
		background: var(--info);
		color: var(--accent-contrast);
		line-height: 1.3;
		text-align: center;
	}
	.box.all {
		background: var(--explored);
	}
	.qname {
		font-weight: 700;
	}
	.sub {
		color: var(--text-2);
		font-size: var(--text-xs);
		line-height: 1.35;
		text-align: center;
	}
	.decision {
		padding: 0 8px;
		border-radius: 999px;
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.decision.go {
		background: var(--accept-soft);
		color: var(--accept);
	}
	.decision.quit {
		background: var(--reject-soft);
		color: var(--reject);
	}
	.arrow {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: 6px;
		color: var(--text-2);
		font-weight: 600;
		font-size: var(--text-xs);
	}
	.caption {
		margin: 0;
		color: var(--text-2);
		font-style: italic;
	}
	.table-wrap {
		overflow-x: auto;
	}
	table {
		min-width: 100%;
	}
	th,
	td {
		padding: 5px 10px;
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
	.value {
		font-weight: 600;
	}
	.value.go {
		color: var(--accept);
	}
	.value.quit {
		color: var(--reject);
	}
	.edit summary {
		color: var(--accent);
		font-weight: 500;
		cursor: pointer;
	}
	.edit-body {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		padding-top: var(--space-2);
	}
	.edit-row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
	}
	.edit-row :global(input) {
		width: 8ch;
	}
	.edit-row .qname {
		width: 2rem;
		padding-bottom: 6px;
	}
	.edit-actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
</style>
