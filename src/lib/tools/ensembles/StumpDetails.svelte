<!--
@component
A learned stump as the slides write it ("If x <= k then y = …"), and in a
disclosure every candidate split point of the sample with its class counts
and weighted entropy (the lowest wins; ties go to the smallest split point).
-->
<script lang="ts">
	import Disclosure from '$lib/components/ui/Disclosure.svelte';
	import { type Stump, numberText, stumpText } from '$lib/theory/trees';
	import { num } from './format';

	interface Props {
		stump: Stump;
	}

	let { stump }: Props = $props();

	const lines = $derived(stumpText(stump));
</script>

<div class="stump">
	<p class="rule">
		<span>{lines[0]}</span>
		<span>{lines[1]}</span>
	</p>
	{#if stump.constant}
		<p class="note">
			The sample has one class, so both sides predict {stump.left}; the slides write such a stump
			with split point {numberText(stump.threshold)}, below every x.
		</p>
	{/if}
	{#if stump.candidates.length}
		<Disclosure summary="Show the candidate split points" openSummary="Hide the split points">
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-scroll" tabindex="0" role="region" aria-label="Candidate split points">
				<table class="data-table">
					<thead>
						<tr>
							<th scope="col">Split point k</th>
							<th scope="col" class="num">x ≤ k: 1 / -1</th>
							<th scope="col" class="num">x &gt; k: 1 / -1</th>
							<th scope="col" class="num">Weighted entropy</th>
						</tr>
					</thead>
					<tbody>
						{#each stump.candidates as c, i (c.threshold)}
							{@const chosen = !stump.constant && c.threshold === stump.threshold}
							<tr class={{ on: chosen, tie: stump.ties.includes(i) }}>
								<th scope="row">
									{numberText(c.threshold)}{chosen
										? ' (chosen)'
										: stump.ties.includes(i)
											? ' (tie)'
											: ''}
								</th>
								<td class="num">{c.left[0]} / {c.left[1]}</td>
								<td class="num">{c.right[0]} / {c.right[1]}</td>
								<td class="num">{num(c.weighted)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="note">
				Split points are midpoints between adjacent x values of the sample; the stump takes the one
				with the lowest weighted entropy, and a tie goes to the smallest.
			</p>
		</Disclosure>
	{/if}
</div>

<style>
	.stump {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	.rule {
		display: flex;
		flex-direction: column;
		margin: 0;
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.note {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-xs);
		line-height: 1.5;
	}
	tr.tie > * {
		background: var(--active-soft);
	}
</style>
