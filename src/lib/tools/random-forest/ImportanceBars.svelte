<!--
@component
Feature importance (Ensemble Methods, slide 44): the forest's scores
(averaged over its trees, summing to 1) beside a single tree's.
-->
<script lang="ts">
	import { num } from '$lib/tools/ensembles/format';

	interface Props {
		forest: readonly { attribute: string; score: number }[];
		single: readonly { attribute: string; score: number }[];
	}

	let { forest, single }: Props = $props();
	const max = $derived(
		Math.max(1e-9, ...forest.map((f) => f.score), ...single.map((f) => f.score))
	);
</script>

<div class="bars" role="list" aria-label="Feature importance of the forest and of one tree">
	{#each forest as f, i (f.attribute)}
		{@const s = single[i]?.score ?? 0}
		<div class="row" role="listitem">
			<span class="name">{f.attribute}</span>
			<span class="pair">
				<span class="bar forest" style:width="{(f.score / max) * 100}%"></span>
				<span class="value">{num(f.score, 3)}</span>
				<span class="bar single" style:width="{(s / max) * 100}%"></span>
				<span class="value">{num(s, 3)}</span>
			</span>
			<span class="visually-hidden">forest {num(f.score, 3)}, one tree {num(s, 3)}</span>
		</div>
	{/each}
	<p class="key">
		<span class="swatch forest"></span> forest (mean over its trees)
		<span class="swatch single"></span> one tree on all the records
	</p>
</div>

<style>
	.bars {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}
	.row {
		display: grid;
		grid-template-columns: minmax(5rem, 9rem) minmax(0, 1fr);
		gap: var(--space-2);
		align-items: center;
		font-size: var(--text-sm);
	}
	.name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 3.2rem;
		gap: 2px var(--space-2);
		align-items: center;
	}
	.bar {
		display: block;
		height: 10px;
		min-width: 1px;
		border-radius: 2px;
	}
	.bar.forest {
		background: var(--tok-0);
	}
	.bar.single {
		background: var(--tok-5);
	}
	.value {
		color: var(--text-2);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
	}
	.key {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-2);
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.swatch {
		display: inline-block;
		width: 12px;
		height: 10px;
		border-radius: 2px;
	}
	.swatch.forest {
		background: var(--tok-0);
	}
	.swatch.single {
		background: var(--tok-5);
		margin-left: var(--space-2);
	}
</style>
