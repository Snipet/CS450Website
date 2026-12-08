<!--
@component
How the forest is grown: the number of trees (n_estimators), the
randomization (m features per split, max_features, or one of the top k
splits), bootstrap samples, the seed, the impurity measure, the algorithm.
-->
<script lang="ts">
	import { IconButton, NumberField, SegmentedControl, Toggle } from '$lib/components/ui';
	import { subsetSize } from '$lib/theory/trees';
	import {
		MAX_BUILD_TREES,
		MAX_M,
		MAX_SEED,
		MAX_TOP_K,
		type Randomize,
		type SubsetChoice
	} from './state';
	import type { ForestSettingsValue } from './view';

	interface Props {
		value: ForestSettingsValue;
		/** Number of features d. */
		d: number;
		onchange: (patch: Partial<ForestSettingsValue>) => void;
	}

	let { value, d, onchange }: Props = $props();

	const subsetOptions = $derived([
		{
			value: 'sqrt',
			label: `√d → ${subsetSize(d, 'sqrt')}`,
			title: '⌊√d⌋: scikit-learn’s default'
		},
		{
			value: 'log2',
			label: `log₂d+1 → ${subsetSize(d, 'log2')}`,
			title: '⌊log₂d + 1⌋: commonly used'
		},
		{ value: 'all', label: `d = ${d}`, title: 'every feature: bagged trees' },
		{ value: 'custom', label: 'Other' }
	]);
</script>

<div class="settings">
	<div class="row">
		<NumberField
			label="Trees (n_estimators)"
			size="sm"
			value={value.trees}
			min={1}
			max={MAX_BUILD_TREES}
			onchange={(v) => onchange({ trees: v })}
		/>
		<NumberField
			label="Seed"
			size="sm"
			value={value.seed}
			min={0}
			max={MAX_SEED}
			onchange={(v) => onchange({ seed: v })}
		/>
		<IconButton
			label="New seed"
			icon="dice"
			variant="secondary"
			size="sm"
			onclick={() => onchange({ seed: (value.seed * 7919 + 17) % (MAX_SEED + 1) })}
		/>
	</div>
	<SegmentedControl
		label="Randomization"
		showLabel
		size="sm"
		options={[
			{ value: 'features', label: 'm features per split' },
			{ value: 'top-k', label: 'One of the top k splits' }
		]}
		value={value.randomize}
		onchange={(v) => onchange({ randomize: v as Randomize })}
	/>
	{#if value.randomize === 'features'}
		<p class="note">
			m = {value.subset === 'custom' ? Math.min(value.m, d) : subsetSize(d, value.subset)} of d = {d}
			features at each split{value.subset === 'all' || (value.subset === 'custom' && value.m >= d)
				? ': every feature, so the forest is bagging with decision trees'
				: ''}.
		</p>
		<div class="row">
			<SegmentedControl
				label="m (max_features)"
				showLabel
				size="sm"
				options={subsetOptions}
				value={value.subset}
				onchange={(v) => onchange({ subset: v as SubsetChoice })}
			/>
			{#if value.subset === 'custom'}
				<NumberField
					label="m"
					size="sm"
					value={Math.min(value.m, d)}
					min={1}
					max={Math.min(MAX_M, d)}
					onchange={(v) => onchange({ m: v })}
				/>
			{/if}
		</div>
	{:else}
		<NumberField
			label="k"
			size="sm"
			value={value.topK}
			min={2}
			max={MAX_TOP_K}
			onchange={(v) => onchange({ topK: v })}
		/>
	{/if}
	<Toggle
		label="Bootstrap samples (bootstrap)"
		description="Each tree learns from n records drawn with replacement; off: every tree sees all records."
		checked={value.bootstrap}
		onchange={(v) => onchange({ bootstrap: v })}
	/>
	<div class="row">
		<SegmentedControl
			label="Impurity"
			showLabel
			size="sm"
			options={[
				{ value: 'entropy', label: 'Entropy' },
				{ value: 'gini', label: 'Gini' }
			]}
			value={value.measure}
			onchange={(v) => onchange({ measure: v as 'entropy' | 'gini' })}
		/>
		<SegmentedControl
			label="Trees grown with"
			showLabel
			size="sm"
			options={[
				{ value: 'id3', label: 'ID3' },
				{ value: 'hunt', label: 'Hunt’s algorithm' }
			]}
			value={value.algorithm}
			onchange={(v) => onchange({ algorithm: v as 'id3' | 'hunt' })}
		/>
	</div>
</div>

<style>
	.settings {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.note {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
	}
</style>
