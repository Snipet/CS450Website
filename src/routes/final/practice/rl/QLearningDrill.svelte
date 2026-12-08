<!--
@component
Q-learning practice: a Q table learned so far and three experiences (s, a, r, s′) in the
corridor of slide 32 or the 4×3 world. The answers are Q(s, a) after each update of slide
31, worked in order, then the greedy action in one state and the probabilities ε-greedy
gives its actions (slide 30). "Show answer" lays the updates out as slide 32 does and links
to the Q-learning tool.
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
	import ExperienceLog from '$lib/tools/q-learning/ExperienceLog.svelte';
	import { formatNumber } from '$lib/tools/q-learning/format';
	import {
		experienceText,
		newValueText,
		qName,
		updateText,
		type LogRow
	} from '$lib/tools/q-learning/view';
	import { toolLink } from '$lib/tools/links';
	import { ARROWS, FOUR_BY_THREE_TEXT, stateValue, type GridAction } from '$lib/theory/rl';
	import { feedbackTone } from './answers';
	import {
		GRID_FORWARD,
		PROBABILITY_TOLERANCE,
		blankQAnswer,
		epsilonWork,
		gradeQ,
		qFeedback,
		qLearningDrill,
		updateDetails,
		type QGrade,
		type QKind
	} from './q-learning-drill';

	const FIRST_SEED = 1;

	let kind = $state<QKind>('corridor');
	let seed = $state(FIRST_SEED);
	let values = $state<string[]>([...blankQAnswer(qLearningDrill(FIRST_SEED, 'corridor')).values]);
	let choice = $state('');
	let pGreedy = $state('');
	let pOther = $state('');
	let grade = $state<QGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(qLearningDrill(seed, kind));
	const mdp = $derived(drill.mdp);
	const ask = $derived(mdp.states[drill.ask]);
	const n = $derived(mdp.actions.length);
	const lines = $derived(grade ? qFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const f = (v: number) => formatNumber(v, 5);
	const eps = $derived(formatNumber(drill.epsilon));

	const kindOptions = [
		{ value: 'corridor' as const, label: 'Corridor' },
		{ value: 'grid' as const, label: '4×3 world' }
	];
	const actionLabel = (a: string) =>
		drill.kind === 'grid' ? `${ARROWS[a as GridAction]} ${a}` : a;
	const actionOptions = $derived(mdp.actions.map((a) => ({ value: a, label: actionLabel(a) })));

	/** Entries the experiences update: "state action". */
	const touched = $derived(new Set(drill.experiences.map((x) => `${x.state} ${x.action}`)));

	const logRows = $derived<LogRow[]>(
		drill.steps.map((st) => ({
			step: st,
			experience: experienceText(mdp, st),
			update: updateText(mdp, st),
			result: newValueText(mdp, st),
			unchanged: st.value === st.old,
			current: false
		}))
	);

	const details = $derived(updateDetails(drill));
	const epsWork = $derived(epsilonWork(drill));

	const href = $derived(
		drill.kind === 'grid'
			? toolLink('q-learning', {
					problem: 'grid',
					world: FOUR_BY_THREE_TEXT,
					stepReward: mdp.stepReward,
					gamma: mdp.gamma,
					forward: GRID_FORWARD,
					alpha: drill.alpha,
					epsilon: drill.epsilon,
					behavior: 'epsilon-greedy',
					episodes: 50
				})
			: toolLink('q-learning', {
					problem: 'corridor',
					corridorSquares: drill.corridor!.squares,
					corridorGoal: drill.corridor!.goal,
					corridorGamma: drill.corridor!.gamma,
					alpha: drill.alpha,
					epsilon: drill.epsilon,
					behavior: 'epsilon-greedy',
					episodes: 20
				})
	);

	function reset() {
		values = [...blankQAnswer(drill).values];
		choice = '';
		pGreedy = '';
		pOther = '';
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
		grade = gradeQ(drill, {
			values,
			greedy: index < 0 ? null : index,
			pGreedy,
			pOther
		});
	}

	const wrongValue = (i: number) => (grade?.values.wrong.includes(i) ? 'true' : undefined);
	const worldLabel =
		'4×3 world: Start (1,1) at the bottom left, wall (2,2), exits +1 at (4,3) and −1 at (4,2)';
</script>

{#snippet qtable(q: readonly (readonly number[])[], mark: boolean, caption: string)}
	<div class="table-wrap">
		<table>
			<caption class="visually-hidden">{caption}</caption>
			<thead>
				<tr>
					<th scope="col">s</th>
					{#each mdp.actions as a (a)}<th scope="col" class="n">{actionLabel(a)}</th>{/each}
				</tr>
			</thead>
			<tbody>
				{#each drill.rows as s (s)}
					<tr>
						<th scope="row">{mdp.states[s]}</th>
						{#each q[s] as v, a (a)}
							{@const updated = mark && touched.has(`${s} ${a}`)}
							<td class={['n', { updated, top: mark && s === drill.ask && a === drill.greedy }]}
								>{formatNumber(v)}{#if updated}<span class="visually-hidden">
										(updated)</span
									>{/if}</td
							>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/snippet}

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

	{#if drill.kind === 'corridor'}
		<p class="prompt">
			Q-learning with α = {formatNumber(drill.alpha)} and γ = {formatNumber(mdp.gamma)} in the corridor
			{mdp.states.slice(0, -1).join(', ')}, then a Goal worth {formatNumber(drill.corridor!.goal)}:
			moves are certain and r = 0 on every move (Left from A stays in A). The agent does not know
			these rules; its Q table so far is below. It then has these experiences, in order:
		</p>
		<div
			class="strip"
			role="img"
			aria-label="The corridor: {mdp.states.join(', ')} (worth {formatNumber(
				drill.corridor!.goal
			)})"
		>
			{#each mdp.states as s, i (s)}
				<div class={['sq', { goal: mdp.exits[i] !== null }]}>
					{mdp.exits[i] !== null ? `Goal = ${formatNumber(drill.corridor!.goal)}` : s}
				</div>
			{/each}
		</div>
	{:else}
		<p class="prompt">
			Q-learning with α = {formatNumber(drill.alpha)} and γ = {formatNumber(mdp.gamma)} in the 4×3 world:
			r = −0.04 on every move, and a move goes as intended with probability 0.8 or slips to either side
			(a slip into a wall or the edge stays put). The agent does not know these rules; the Q values of
			the squares it visits (shaded) are below. It then has these experiences, in order:
		</p>
	{/if}

	<ol class="experiences">
		{#each drill.steps as st (st.index)}
			<li>
				{experienceText(mdp, st)}
				{#if st.terminal}<span class="note"
						>(the episode ends; the next one starts at {mdp.states[mdp.start]})</span
					>{/if}
			</li>
		{/each}
	</ol>

	<div class="problem">
		{#if drill.grid}
			<div class="world">
				<WorldGrid
					mdp={drill.grid}
					size="md"
					shaded={drill.rows}
					label="{worldLabel}; the table’s squares, {drill.rows
						.map((s) => mdp.states[s])
						.join(', ')}, are shaded"
				/>
			</div>
		{/if}
		{@render qtable(drill.initial, false, 'Q(s, a) before the experiences')}
	</div>

	<p class="rules">
		After each experience: Q(s,a) ← Q(s,a) + α [r + γ maxₐ′ Q(s′,a′) − Q(s,a)], from the table as
		the earlier experiences left it. A move into {drill.kind === 'corridor'
			? 'the Goal'
			: 'an exit'}
		uses its value in place of the max, r + γ × {drill.kind === 'corridor'
			? formatNumber(drill.corridor!.goal)
			: '(±1)'}. ε-greedy takes a random action (any of the {n}, the greedy one included) with
		probability ε, otherwise the greedy one. Q values within {formatNumber(drill.tolerance)} count; probabilities
		within {formatNumber(PROBABILITY_TOLERANCE)} (decimals, fractions or percentages).
	</p>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<fieldset>
			<legend>1. The updates</legend>
			<div class="pairs">
				{#each drill.steps as st, i (st.index)}
					<span class="label">{i + 1}. New {qName(mdp, st.state, st.action)}</span>
					<TextField
						label="New {qName(mdp, st.state, st.action)} after experience {i + 1}"
						hideLabel
						size="sm"
						mono
						inputmode="decimal"
						bind:value={values[i]}
						aria-invalid={wrongValue(i)}
						oninput={changed}
					/>
				{/each}
			</div>
		</fieldset>

		<fieldset>
			<legend>2. In {ask} after the updates</legend>
			<SegmentedControl
				label="Greedy action in {ask}"
				showLabel
				options={actionOptions}
				bind:value={choice}
				size="sm"
				onchange={changed}
			/>
			<p class="sub">Acting ε-greedily with ε = {eps}, the probability of taking:</p>
			<div class="pairs">
				<span class="label">the greedy action</span>
				<TextField
					label="Probability of the greedy action in {ask}"
					hideLabel
					size="sm"
					mono
					inputmode="decimal"
					bind:value={pGreedy}
					aria-invalid={grade?.pGreedy.status === 'wrong' ? 'true' : undefined}
					oninput={changed}
				/>
				<span class="label">each other action</span>
				<TextField
					label="Probability of each other action in {ask}"
					hideLabel
					size="sm"
					mono
					inputmode="decimal"
					bind:value={pOther}
					aria-invalid={grade?.pOther.status === 'wrong' ? 'true' : undefined}
					oninput={changed}
				/>
			</div>
		</fieldset>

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
			<h4>1. The updates, in order</h4>
			<div class="log"><ExperienceLog rows={logRows} hidden={0} /></div>
			<ol class="work">
				{#each details as d, i (i)}
					<li class="mono">{d.max}; {d.target}; {d.td}; {d.result}.</li>
				{/each}
			</ol>
			<p>
				Each update reads the table as the earlier ones left it, the one next state that happened
				standing in for value iteration’s average over all of them.
				<CitationTag cite={{ deck: 'rl', slide: 31 }} />
				<CitationTag cite={{ deck: 'rl', slide: 32 }} />
			</p>
			{@render qtable(drill.final, true, 'Q(s, a) after the experiences')}
			<p class="note">Updated entries are outlined; the greedy action in {ask} is in bold.</p>

			<h4>2. In {ask}</h4>
			<p>
				After the updates {mdp.actions
					.map((a, i) => `Q(${ask}, ${a}) = ${f(drill.final[drill.ask][i])}`)
					.join(', ')}: the greedy action is
				<strong>{mdp.actions[drill.greedy]}</strong> (max {f(
					stateValue(mdp, drill.final, drill.ask)
				)}).
			</p>
			<p>
				ε-greedy with ε = {eps} and n = {n} actions: the greedy action gets 1 − ε + ε/n =
				<span class="mono">{epsWork.greedy}</span>, and each other action ε/n =
				<span class="mono">{epsWork.other}</span>.
				<CitationTag cite={{ deck: 'rl', slide: 30 }} />
			</p>
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" {href}>
					Run Q-learning on this {drill.kind === 'corridor' ? 'corridor' : 'world'} (same α, γ and ε,
					starting from Q = 0) in the Q-learning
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
	.rules,
	.sub {
		margin: 0;
	}
	.rules {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.sub {
		font-size: var(--text-sm);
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
	.experiences {
		margin: 0;
		padding-left: var(--space-5);
		font-family: var(--font-mono);
		font-size: var(--text-sm);
	}
	.note {
		color: var(--text-3);
		font-family: var(--font-sans);
		font-size: var(--text-sm);
	}
	.problem {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: var(--space-3) var(--space-5);
		min-width: 0;
	}
	.world {
		width: 100%;
		max-width: 18rem;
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
		max-width: 100%;
	}
	.label {
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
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
	.reveal > :global(*) {
		max-width: 100%;
	}
	.reveal p {
		margin: 0;
	}
	.reveal h4 {
		margin: var(--space-1) 0 0;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.log {
		width: 100%;
		min-width: 0;
	}
	/* The log scrolls sideways on narrow screens instead of breaking the updates up. */
	.log :global(td) {
		white-space: nowrap;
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
	tbody td.n {
		font-family: var(--font-mono);
	}
	@media (max-width: 480px) {
		th,
		td {
			padding: 4px 6px;
		}
	}
	td.updated {
		outline: 2px solid var(--active);
		outline-offset: -2px;
		background: var(--active-soft);
	}
	td.top {
		font-weight: 700;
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
