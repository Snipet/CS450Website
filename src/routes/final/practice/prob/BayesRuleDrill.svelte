<!--
@component
Bayes' rule practice on a generated worded problem (a screening test, a rain
forecast, a spam filter, a drug test or an inspection): the evidence P(e) by
the law of total probability and the posterior P(h | e). "Show answer" works
both out with the numbers, gives the natural frequencies with a probability
tree, and links to the Bayes' rule tool.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import ProbabilityTree from '$lib/tools/bayes-rule/ProbabilityTree.svelte';
	import { treeScene } from '$lib/tools/bayes-rule/tree';
	import { toolLink } from '$lib/tools/links';
	import { feedbackTone } from './answers';
	import {
		bayesDrill,
		bayesFeedback,
		drillSymbols,
		gradeBayes,
		workedSolution,
		type BayesGrade
	} from './bayes-rule-drill';
	import Equation from './Equation.svelte';

	let seed = $state(1);
	let evidence = $state('');
	let posterior = $state('');
	let grade = $state<BayesGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(bayesDrill(seed));
	const sym = $derived(drillSymbols(drill));
	const worked = $derived(workedSolution(drill));
	const scene = $derived(treeScene(drill.analysis, 'counts', drill.cases));
	const href = $derived(
		toolLink('bayes-rule', {
			h: drill.scenario.h,
			e: drill.scenario.e,
			prior: drill.scenario.prior,
			likelihood: drill.scenario.likelihood,
			falseAlarm: drill.scenario.falseAlarm
		})
	);
	const lines = $derived(grade ? bayesFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');

	function next() {
		seed++;
		evidence = '';
		posterior = '';
		grade = null;
		revealed = false;
	}

	function submit() {
		grade = gradeBayes(drill, { evidence, posterior });
	}
</script>

<div class="drill">
	<div class="controls">
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">{drill.statement}</p>
	<p class="rules">
		Give the evidence {sym.evidence} by the law of total probability and the posterior {sym.posterior}
		by Bayes’ rule. Write decimals, fractions such as 25/322, or percentages; answers rounded to three
		significant digits count{drill.rounded
			? `, and so do answers computed with the rounded prior ${drill.rounded.prior}`
			: ''}.
	</p>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<div class={['field', { wrong: grade?.evidence.status === 'wrong' }]}>
			<TextField
				label={sym.evidence}
				bind:value={evidence}
				mono
				size="sm"
				inputmode="decimal"
				oninput={() => (grade = null)}
			/>
		</div>
		<div class={['field', { wrong: grade?.posterior.status === 'wrong' }]}>
			<TextField
				label={sym.posterior}
				bind:value={posterior}
				mono
				size="sm"
				inputmode="decimal"
				oninput={() => (grade = null)}
			/>
		</div>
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
				{#each lines as line, i (i)}<span class="line">{line.text}</span>{/each}
			</Callout>
		{/if}
	</div>

	{#if revealed}
		<div class="reveal">
			{#if worked.complements.length}
				<p class="head">The evidence is the opposite of the stated result</p>
				{#each worked.complements as c, i (i)}<Equation equation={c} />{/each}
			{/if}
			<p class="head">
				Law of total probability <CitationTag cite={{ deck: 'bayes-inference', slide: 5 }} />
			</p>
			<Equation equation={worked.notPrior} />
			<Equation equation={worked.evidence} result />
			<p class="head">
				Bayes’ rule <CitationTag cite={{ deck: 'bayes-inference', slide: [6, 7] }} />
			</p>
			<Equation equation={worked.posterior} result />
			{#if worked.rounded}
				<p class="head">With the rounded prior {sym.prior} = {worked.rounded.prior}</p>
				<Equation equation={worked.rounded.evidence} />
				<Equation equation={worked.rounded.posterior} />
				<p class="note">
					Slide 6 computes Marie’s wedding this way: 0.0126 / (0.0126 + 0.0986) is 0.113, while the
					exact prior 5/365 gives the 0.111 it prints. Answers from either prior count.
				</p>
			{/if}
			<p class="head">Natural frequencies</p>
			<p>{worked.frequencies}</p>
			{#if scene}
				<ProbabilityTree {scene} ariaLabel="Probability tree with counts: {worked.frequencies}" />
			{/if}
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" {href}>
					Open in the Bayes’ rule tool <Icon name="arrow-right" size={15} />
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
	.answers {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
	}
	.field {
		flex: 1 1 11rem;
		max-width: 16rem;
	}
	.field.wrong :global(input) {
		border-color: var(--reject);
		box-shadow: 0 0 0 1px var(--reject);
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
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-2);
		margin-top: var(--space-1) !important;
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.note {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.tool-link {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		align-self: flex-start;
		font-weight: 500;
	}
</style>
