<!--
@component
The three data sets of the experimentation cycle (Machine Learning, slide 24)
as boxes sized by their share: Training Data (learn parameters), Held-Out
Data (tune hyperparameters), Test Data (evaluate once). The sets in use at the
current step are marked.
-->
<script lang="ts">
	interface Props {
		sizes: { train: number; validation: number; test: number };
		/** Sets used at this step. */
		active: { train: boolean; validation: boolean; test: boolean };
	}

	let { sizes, active }: Props = $props();

	const total = $derived(Math.max(1, sizes.train + sizes.validation + sizes.test));
	const parts = $derived([
		{
			key: 'train' as const,
			name: 'Training Data',
			use: 'learn parameters',
			n: sizes.train
		},
		{
			key: 'validation' as const,
			name: 'Held-Out Data',
			use: 'tune hyperparameters (validation set)',
			n: sizes.validation
		},
		{ key: 'test' as const, name: 'Test Data', use: 'evaluate performance, once', n: sizes.test }
	]);
</script>

<ol class="boxes" aria-label="Data sets">
	{#each parts as p (p.key)}
		<li
			class="box {p.key}"
			class:active={active[p.key]}
			style="flex-grow: {Math.max(p.n, total * 0.12)}"
			aria-current={active[p.key] ? 'step' : undefined}
		>
			<span class="name">{p.name}</span>
			<span class="n">{p.n} example{p.n === 1 ? '' : 's'}</span>
			<span class="use">{p.use}</span>
		</li>
	{/each}
</ol>

<style>
	.boxes {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.box {
		flex-basis: 8rem;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		font-size: var(--text-sm);
		opacity: 0.55;
		transition: opacity var(--duration) var(--ease);
	}
	.box.active {
		opacity: 1;
		border-width: 2px;
	}
	.train {
		background: var(--info-soft);
		border-color: var(--info);
	}
	.validation {
		background: var(--accept-soft);
		border-color: var(--accept);
	}
	.test {
		background: var(--tok-4-soft);
		border-color: var(--tok-4);
	}
	.name {
		font-weight: 600;
	}
	.n {
		font-variant-numeric: tabular-nums;
	}
	.use {
		color: var(--text-2);
		font-size: var(--text-xs);
	}
</style>
