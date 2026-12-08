<!--
@component
Value iteration practice: the values after k sweeps, V_k, on a grid world (the 4×3 world
or another small layout) or on the corridor of slide 20. The answers are the expected value
of each action at one square, Σ P(s′|s,a)[R + γV_k(s′)], the greedy action, and V_k+1 at
that square (grid) or the whole next row of the sweep table (corridor). "Show answer" writes
out every backup as slide 22 does and links to the MDP tool.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import Select from '$lib/components/ui/Select.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import WorldGrid from '$lib/tools/mdp/WorldGrid.svelte';
	import { toolLink } from '$lib/tools/links';
	import { ARROWS, type GridAction } from '$lib/theory/rl';
	import { feedbackTone } from './answers';
	import {
		GRID_TOLERANCE,
		CORRIDOR_TOLERANCE,
		actionWork,
		bestAction,
		blankViAnswer,
		formatShort,
		gradeVi,
		gridLabel,
		outcomesText,
		slipText,
		valueIterationDrill,
		valueText,
		vName,
		viFeedback,
		type ViGrade,
		type ViKind
	} from './value-iteration-drill';

	const FIRST_SEED = 1;
	const first = blankViAnswer(valueIterationDrill(FIRST_SEED, 'grid'));

	let kind = $state<ViKind>('grid');
	let seed = $state(FIRST_SEED);
	let actionFields = $state<string[]>([...first.actions]);
	let value = $state('');
	let choice = $state('');
	let row = $state<string[]>([...first.row]);
	let grade = $state<ViGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(valueIterationDrill(seed, kind));
	const mdp = $derived(drill.mdp);
	const name = $derived(mdp.states[drill.state]);
	const k = $derived(drill.k);
	const best = $derived(bestAction(drill));
	const work = $derived(drill.backup.actions.map((a) => actionWork(drill, a)));
	const lines = $derived(grade ? viFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const gamma = $derived(formatShort(mdp.gamma, 4));
	const reward = $derived(formatShort(mdp.stepReward, 4));

	const kindOptions = [
		{ value: 'grid' as const, label: 'Grid world' },
		{ value: 'corridor' as const, label: 'Corridor' }
	];
	const actionLabel = (a: string) =>
		drill.kind === 'grid' ? `${ARROWS[a as GridAction]} ${a}` : a;
	const actionOptions = $derived(mdp.actions.map((a) => ({ value: a, label: actionLabel(a) })));

	const href = $derived(
		drill.kind === 'grid'
			? toolLink('mdp', {
					world: drill.text,
					stepReward: drill.settings.stepReward,
					gamma: drill.settings.gamma,
					forward: drill.settings.forward,
					algorithm: 'vi',
					step: drill.k + 1,
					square: name
				})
			: toolLink('mdp', {
					corridorSquares: drill.spec.squares,
					corridorGoal: drill.spec.goal,
					corridorGamma: drill.spec.gamma,
					corridorReward: drill.spec.stepReward,
					panel: 'corridor'
				})
	);

	const gridLabelText = $derived(drill.kind === 'grid' ? gridLabel(drill) : '');
	const slips = $derived(drill.kind === 'grid' ? slipText(drill.settings) : '');

	function reset() {
		const blank = blankViAnswer(drill);
		actionFields = [...blank.actions];
		value = '';
		choice = '';
		row = [...blank.row];
		grade = null;
		revealed = false;
	}

	function next() {
		seed++;
		reset();
	}

	function changed() {
		grade = null;
	}

	function submit() {
		const index = mdp.actions.indexOf(choice);
		grade = gradeVi(drill, {
			actions: actionFields,
			value,
			action: index < 0 ? null : index,
			row
		});
	}

	const wrongAction = (i: number) => (grade?.actions.wrong.includes(i) ? 'true' : undefined);
	const wrongRow = (i: number) => (grade?.row?.wrong.includes(i) ? 'true' : undefined);
	const tolerance = $derived(drill.kind === 'grid' ? GRID_TOLERANCE : CORRIDOR_TOLERANCE);
</script>

<div class="drill">
	<div class="controls">
		<Select
			label="World"
			options={kindOptions}
			bind:value={kind}
			size="sm"
			inline
			onchange={reset}
		/>
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	{#if drill.kind === 'grid'}
		<p class="prompt">
			Value iteration on this grid world: every move pays R(s, a, s′) = {reward}, γ = {gamma}, and
			each move goes {slips}. The squares show {#if k === 0}V<sub>0</sub>: every square starts at 0{:else}V<sub
					>{k}</sub
				>, the values after {k} sweep{k === 1 ? '' : 's'}{/if}; the exits keep +1 and −1. Back up
			<strong>{name}</strong>: the expected value of each action, V<sub>{k + 1}</sub>{name}, and the
			greedy action.
		</p>
		<p class="rules">
			Bumping into a wall or the edge: stay put. A move into an exit pays the step reward and then
			the exit’s value, R + γ·(+1). The answers are worked from the values shown (three decimals, as
			on slide 21); expected values within {tolerance} count. Ties would go to the first of Up, Down,
			Left, Right, but the greedy action here is unique.
		</p>
		<div class="world">
			<WorldGrid
				mdp={drill.mdp}
				values={drill.values}
				selected={drill.state}
				label={gridLabelText}
			/>
		</div>
	{:else}
		<p class="prompt">
			Value iteration on the corridor {drill.squares.map((s) => mdp.states[s]).join(', ')}, then a
			Goal worth {formatShort(drill.spec.goal)}: moves are certain, every move pays {reward}, and γ
			= {gamma}. Left from A bumps the end of the corridor and stays in A. The table gives the
			values after each sweep up to sweep {k}. Back up <strong>{name}</strong>: the value of Left
			and of Right, R + γV<sub>{k}</sub>(s′), and the greedy action; then fill in the row for sweep {k +
				1}.
		</p>
		<p class="rules">
			Each row is computed from the row above it; the Goal keeps its value. Values within {tolerance}
			count; decimals or fractions.
		</p>
		<div
			class="strip"
			role="img"
			aria-label="The corridor: {mdp.states.join(', ')} (worth {formatShort(drill.spec.goal)})"
		>
			{#each mdp.states as s, i (s)}
				<div class={['sq', { goal: mdp.exits[i] !== null, asked: i === drill.state }]}>
					{mdp.exits[i] !== null ? `Goal = ${formatShort(drill.spec.goal)}` : s}
				</div>
			{/each}
		</div>
		<div class="table-wrap">
			<table>
				<caption class="visually-hidden">Values after each sweep</caption>
				<thead>
					<tr>
						<th scope="col">Sweep</th>
						{#each drill.squares as s (s)}<th scope="col" class="n">V({mdp.states[s]})</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each drill.rows as r, i (i)}
						<tr>
							<th scope="row">{i}</th>
							{#each r as v, j (j)}<td class="n">{formatShort(v, 4)}</td>{/each}
						</tr>
					{/each}
					<tr class="ask">
						<th scope="row">{k + 1}</th>
						{#each drill.squares as s (s)}<td class="n muted">?</td>{/each}
					</tr>
				</tbody>
			</table>
		</div>
	{/if}

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<fieldset>
			<legend>1. Back up {name}</legend>
			<div class="pairs">
				{#each mdp.actions as a, i (a)}
					<span class="act">{actionLabel(a)}</span>
					<TextField
						label="Expected value of {a} at {name}"
						hideLabel
						size="sm"
						mono
						inputmode="decimal"
						bind:value={actionFields[i]}
						aria-invalid={wrongAction(i)}
						oninput={changed}
					/>
				{/each}
			</div>
			{#if drill.kind === 'grid'}
				<div class="num">
					<TextField
						label="{vName(k + 1, name)}, the new value"
						size="sm"
						mono
						inputmode="decimal"
						bind:value
						aria-invalid={grade?.value?.status === 'wrong' ? 'true' : undefined}
						oninput={changed}
					/>
				</div>
			{/if}
			<SegmentedControl
				label="Greedy action at {name}"
				showLabel
				options={actionOptions}
				bind:value={choice}
				size="sm"
				onchange={changed}
			/>
		</fieldset>

		{#if drill.kind === 'corridor'}
			<fieldset>
				<legend>2. Row for sweep {k + 1}</legend>
				<div class="row-fields">
					{#each drill.squares as s, i (s)}
						<div class="cell">
							<TextField
								label={vName(k + 1, mdp.states[s])}
								size="sm"
								mono
								inputmode="decimal"
								bind:value={row[i]}
								aria-invalid={wrongRow(i)}
								oninput={changed}
							/>
						</div>
					{/each}
				</div>
			</fieldset>
		{/if}

		<div class="buttons">
			<Button type="submit" variant="primary" size="sm">Check</Button>
			<Button size="sm" onclick={() => (revealed = !revealed)}>
				{revealed ? 'Hide answer' : 'Show answer'}
			</Button>
		</div>
	</form>

	<div aria-live="polite">
		{#if lines}
			<Callout {tone}>
				{#each lines as l, i (i)}<span class="line">{l.text}</span>{/each}
			</Callout>
		{/if}
	</div>

	{#if revealed}
		<div class="reveal">
			<h4>Back up {name}</h4>
			<p>
				Each action’s expected value is Σ P(s′|s,a) [R + γV<sub>{k}</sub>(s′)], the average over
				where it may land; {vName(k + 1, name)} is the largest of them.
				<CitationTag cite={{ deck: 'rl', slide: 18 }} />
				<CitationTag cite={{ deck: 'rl', slide: 19 }} />
			</p>
			<div class="table-wrap">
				<table>
					<caption class="visually-hidden">Every action at {name}</caption>
					<thead>
						<tr>
							<th scope="col">Action</th>
							<th scope="col">Outcomes</th>
							<th scope="col" class="n">Expected value</th>
						</tr>
					</thead>
					<tbody>
						{#each drill.backup.actions as b, i (b.action)}
							<tr class={{ best: b.action === best }}>
								<th scope="row">{actionLabel(mdp.actions[b.action])}</th>
								<td class="wrap">{outcomesText(drill, b)}</td>
								<td class="n">{work[i].total}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<ul class="work">
				{#each work as w (w.action)}
					<li>
						<strong>{mdp.actions[w.action]}:</strong>
						<span class="mono">{w.formula}{w.terms ? ` = ${w.terms}` : ''} = {w.total}</span>
					</li>
				{/each}
			</ul>
			<p>
				{vName(k + 1, name)} = <strong>{work[best].total}</strong>, from
				<strong>{mdp.actions[best]}</strong>, the greedy action at {name}.
				{#if drill.kind === 'grid'}
					{#if drill.slideSweep}
						The values are slide 21’s after {k} sweep{k === 1 ? '' : 's'}.
						<CitationTag cite={{ deck: 'rl', slide: 21 }} />
					{/if}
					{#if Math.abs(drill.exact - drill.backup.value) >= 0.0005}
						The MDP tool keeps the unrounded values and shows {valueText(drill, drill.exact)}.
					{/if}
					<CitationTag cite={{ deck: 'rl', slide: 22 }} />
				{/if}
			</p>

			{#if drill.kind === 'corridor'}
				<h4>Row for sweep {k + 1}</h4>
				<ul class="work">
					{#each drill.next as b, i (b.state)}
						{@const ws = b.actions.map((a) => actionWork(drill, a))}
						<li class="mono">
							{vName(k + 1, mdp.states[drill.squares[i]])} = max({ws
								.map((w) => `${w.formula} = ${w.total}`)
								.join(', ')}) = {formatShort(b.value, 4)}
						</li>
					{/each}
				</ul>
				<div class="table-wrap">
					<table>
						<caption class="visually-hidden">Values after each sweep, with sweep {k + 1}</caption>
						<thead>
							<tr>
								<th scope="col">Sweep</th>
								{#each drill.squares as s (s)}<th scope="col" class="n">V({mdp.states[s]})</th
									>{/each}
							</tr>
						</thead>
						<tbody>
							{#each drill.rows as r, i (i)}
								<tr>
									<th scope="row">{i}</th>
									{#each r as v, j (j)}<td class="n">{formatShort(v, 4)}</td>{/each}
								</tr>
							{/each}
							<tr class="best">
								<th scope="row">{k + 1}</th>
								{#each drill.next as b (b.state)}<td class="n">{formatShort(b.value, 4)}</td>{/each}
							</tr>
						</tbody>
					</table>
				</div>
				<p>
					Value flows backward from the Goal, one square per sweep.
					<CitationTag cite={{ deck: 'rl', slide: 20 }} />
				</p>
			{/if}

			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" {href}>
					{#if drill.kind === 'grid'}
						Open sweep {k + 1} at {name} in the MDP
					{:else}
						Open this corridor (Value iteration by hand) in the MDP
					{/if}
					<span class="last">tool <Icon name="arrow-right" size={15} /></span>
				</a>
			{/if}
		</div>
	{/if}
</div>

<style>
	.drill {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
	}
	.prompt,
	.rules {
		margin: 0;
	}
	.rules {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.world {
		width: 100%;
		max-width: 26rem;
	}
	.strip {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.sq {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 3.25rem;
		padding: 8px 10px;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		font-weight: 600;
	}
	.sq.goal {
		border-color: transparent;
		background: var(--info);
		color: var(--accent-contrast);
	}
	.sq.asked {
		border-color: var(--accent);
		box-shadow: inset 0 0 0 1px var(--accent);
	}
	.answers {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	fieldset {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
		margin: 0;
		padding: var(--space-2) var(--space-3) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	legend {
		padding: 0 var(--space-1);
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.pairs {
		display: grid;
		grid-template-columns: auto 7rem;
		align-items: center;
		gap: 4px var(--space-3);
	}
	.act {
		font-size: var(--text-sm);
		white-space: nowrap;
	}
	.num {
		width: 11rem;
	}
	.row-fields {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-3);
	}
	.row-fields .cell {
		width: 6.5rem;
	}
	.buttons {
		display: flex;
		gap: var(--space-2);
	}
	.line {
		display: block;
	}
	.reveal {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
		padding: var(--space-3) var(--space-4);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.reveal p {
		margin: 0;
	}
	.reveal h4 {
		margin: var(--space-1) 0 0;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.work {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding-left: var(--space-5);
	}
	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-variant-ligatures: none;
		overflow-wrap: anywhere;
	}
	.table-wrap {
		max-width: 100%;
		overflow-x: auto;
	}
	table {
		border-collapse: collapse;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 4px 10px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	td.wrap {
		white-space: normal;
	}
	@media (max-width: 480px) {
		th,
		td {
			padding: 4px 6px;
		}
	}
	thead th.n {
		white-space: normal;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	tbody th {
		font-weight: 500;
	}
	th.n,
	td.n {
		text-align: right;
	}
	tr.best th,
	tr.best td {
		background: var(--accept-soft);
		font-weight: 600;
	}
	tr.ask td {
		color: var(--text-3);
	}
	.muted {
		color: var(--text-3);
	}
	.tool-link {
		display: inline;
		font-weight: 500;
	}
	.tool-link .last {
		white-space: nowrap;
	}
	.tool-link :global(svg) {
		vertical-align: -2px;
	}
</style>
