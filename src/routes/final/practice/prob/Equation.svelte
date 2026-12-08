<!--
@component
An equation of a worked solution: the left-hand side, then each step
("= 0.008 + 0.09504"); steps wrap onto their own lines where space runs out.
-->
<script lang="ts">
	import type { Equation } from './bayes-rule-drill';

	interface Props {
		equation: Equation;
		/** Emphasize the last step (the result). */
		result?: boolean;
	}

	let { equation, result = false }: Props = $props();
</script>

<p class="equation">
	<span class="lhs">{equation.lhs}</span>
	{#each equation.steps as step, i (i)}
		<span class="step" class:result={result && i === equation.steps.length - 1}
			>{step.rel} {step.text}</span
		>
	{/each}
</p>

<style>
	.equation {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 2px var(--space-2);
		margin: 0;
		font-family: var(--font-serif);
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
	}
	.step {
		white-space: nowrap;
	}
	.result {
		font-weight: 700;
	}
	@media (max-width: 520px) {
		.step {
			white-space: normal;
		}
	}
</style>
