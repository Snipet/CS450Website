<!--
@component
The three boxes of slide 6, Predict → Compare → Nudge, with the current
perceptron step's numbers under each formula.
-->
<script lang="ts">
	import type { PerceptronStep } from '$lib/theory/neural';
	import { compareText, nudgeText, predictSum, predictText } from './describe';

	interface Props {
		step: PerceptronStep | null;
		alpha: number;
	}

	let { step, alpha }: Props = $props();

	const nudge = $derived(step ? nudgeText(step, alpha) : null);
</script>

<ol class="boxes" aria-label="Predict, compare, nudge">
	<li class="box predict">
		<span class="title">Predict</span>
		<span class="formula">y′ = sgn(w·x + b)</span>
		{#if step}
			<span class="value">w·x + b = {predictSum(step)}</span>
			<span class="value strong">{predictText(step)}</span>
		{/if}
	</li>
	<li class={['box', 'compare', step && (step.error === 0 ? 'right' : 'wrong')]}>
		<span class="title">Compare</span>
		<span class="formula">y′ vs. true label y</span>
		{#if step}
			<span class="value strong">{compareText(step)}</span>
		{/if}
	</li>
	<li class="box nudge">
		<span class="title">Nudge</span>
		<span class="formula">w ← w + α(y − y′)x</span>
		{#if step}
			{#if nudge}
				<span class="value">{nudge.w}</span>
				<span class="value">{nudge.b}</span>
			{:else}
				<span class="value">y − y′ = 0: no change</span>
			{/if}
		{/if}
	</li>
</ol>

<style>
	.boxes {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
		counter-reset: box;
	}
	@media (min-width: 760px) {
		.boxes {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.box + .box::before {
			content: '→';
			position: absolute;
			left: calc(-1 * var(--space-2) - 0.1rem);
			top: 0.55rem;
			transform: translateX(-50%);
			color: var(--text-3);
		}
	}
	.box {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--border);
		border-top: 3px solid var(--info);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.box.nudge {
		border-top-color: var(--accent);
	}
	.box.compare.right {
		border-top-color: var(--accept);
		background: var(--accept-soft);
	}
	.box.compare.wrong {
		border-top-color: var(--reject);
		background: var(--reject-soft);
	}
	.title {
		font-weight: 700;
		font-size: var(--text-sm);
	}
	.formula {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		color: var(--text-2);
	}
	.value {
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		overflow-wrap: anywhere;
		color: var(--text-2);
	}
	.value.strong {
		color: var(--text);
		font-weight: 600;
	}
</style>
