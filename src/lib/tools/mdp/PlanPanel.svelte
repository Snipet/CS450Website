<!--
@component
Why a fixed plan isn't enough (slide 8): the chance that a fixed sequence of moves from the
start square ends in each exit, against the chance that every move goes as intended.
-->
<script lang="ts">
	import TextField from '$lib/components/ui/TextField.svelte';
	import { allIntended, isExit, placeName, planDistribution, type GridMdp } from '$lib/theory/rl';
	import { parsePlan, PLAN_TEXT } from './plan';
	import { formatNumber } from './format';

	interface Props {
		mdp: GridMdp;
		forward: number;
	}

	let { mdp, forward }: Props = $props();

	let text = $state(PLAN_TEXT);
	const plan = $derived(parsePlan(text));
	const dist = $derived(plan.actions ? planDistribution(mdp, mdp.start, plan.actions) : null);
	const exits = $derived(mdp.states.flatMap((_, s) => (isExit(mdp, s) ? [s] : [])));
	const stillIn = $derived(dist ? dist.reduce((a, p, s) => (isExit(mdp, s) ? a : a + p), 0) : 0);
</script>

<div class="plan">
	<TextField
		label="Plan from Start {mdp.states[mdp.start]}"
		description="Moves separated by spaces or commas: Up, Down, Left, Right (or U, D, L, R)."
		bind:value={text}
		error={plan.error ?? undefined}
		size="sm"
	/>
	{#if dist && plan.actions}
		<ul class="outcomes">
			{#each exits as s (s)}
				<li>Ends in {placeName(mdp, s)}: <strong>{formatNumber(dist[s], 5)}</strong></li>
			{/each}
			<li>Still in the grid after the plan: {formatNumber(stillIn, 5)}</li>
		</ul>
		<p class="note">
			Every move as intended: {formatNumber(forward, 4)}<sup>{plan.actions.length}</sup> = {formatNumber(
				allIntended(forward, plan.actions.length),
				5
			)}. After one slip, the rest of the plan is wrong; a policy says what to do in every square
			instead.
		</p>
	{/if}
</div>

<style>
	.plan {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		font-size: var(--text-sm);
	}
	.outcomes {
		margin: 0;
		padding-left: 1.1rem;
		line-height: 1.6;
	}
	.note {
		margin: 0;
		color: var(--text-2);
	}
</style>
