<!--
@component
The derivation of slides 4, 6 and 7, one line per step: lines after the
current step are hidden, the current line is marked. Fractions are stacked
as on the slides.
-->
<script lang="ts">
	import type { DerivationLine } from './view';

	interface Props {
		lines: readonly DerivationLine[];
		/** Lines up to this index are shown. */
		step: number;
	}

	let { lines, step }: Props = $props();
</script>

<ol class="derivation" aria-label="Derivation">
	{#each lines as line, i (i)}
		<li class="line" class:current={i === step} class:future={i > step} aria-hidden={i > step}>
			<span class="title">{line.title}</span>
			<span class="math">
				{#if line.lhs}<span class="lhs">{line.lhs}</span>{/if}
				<span class="eq">=</span>
				{#if line.value !== null}
					<span class="value">{line.value}</span>
				{:else}
					<span class="frac">
						<span class="num">{line.num}</span>
						<span class="den">{line.den}</span>
					</span>
				{/if}
			</span>
		</li>
	{/each}
</ol>

<style>
	.derivation {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.line {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2px;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid transparent;
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		transition: opacity var(--duration) var(--ease);
	}
	.line.current {
		border-left-color: var(--active);
		background: var(--active-soft);
	}
	.line.future {
		opacity: 0;
		visibility: hidden;
	}
	.title {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		letter-spacing: 0.03em;
	}
	.math {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
		min-width: 0;
		font-family: var(--font-serif);
		font-size: var(--text-lg);
		font-variant-numeric: tabular-nums;
	}
	.lhs,
	.eq {
		white-space: nowrap;
	}
	.frac {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		min-width: 0;
		max-width: 100%;
		text-align: center;
	}
	.num {
		padding: 0 var(--space-1) 2px;
	}
	.den {
		padding: 2px var(--space-1) 0;
		border-top: 1.5px solid currentColor;
	}
	.value {
		font-weight: 600;
	}
	@media (max-width: 560px) {
		.math {
			font-size: var(--text-base);
		}
	}
</style>
