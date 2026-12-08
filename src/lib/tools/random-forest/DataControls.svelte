<!--
@component
Generated points (Decision Trees slides 93–94 boundaries): the boundary,
the number of training points (the test set has as many), the share of
labels flipped, the seed, and optional extra fields (noise features, trees,
m) passed as a snippet.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { IconButton, NumberField, SegmentedControl } from '$lib/components/ui';
	import type { BoundaryRule } from '$lib/theory/trees';
	import { MAX_NOISE, MAX_SEED, MIN_POINTS } from './state';

	interface Props {
		source: BoundaryRule;
		n: number;
		maxN: number;
		noise: number;
		seed: number;
		onchange: (patch: { source?: BoundaryRule; n?: number; noise?: number; seed?: number }) => void;
		children?: Snippet;
	}

	let { source, n, maxN, noise, seed, onchange, children }: Props = $props();
</script>

<div class="controls">
	<SegmentedControl
		label="True boundary"
		showLabel
		size="sm"
		options={[
			{ value: 'box', label: 'Box (slide 94)' },
			{ value: 'linear', label: 'Straight (slide 93)' }
		]}
		value={source}
		onchange={(v) => onchange({ source: v as BoundaryRule })}
	/>
	<div class="row">
		<NumberField
			label="Training points"
			size="sm"
			value={n}
			min={MIN_POINTS}
			max={maxN}
			step={10}
			onchange={(v) => onchange({ n: v })}
		/>
		<NumberField
			label="Labels flipped"
			size="sm"
			value={noise}
			min={0}
			max={MAX_NOISE}
			step={0.05}
			onchange={(v) => onchange({ noise: v })}
		/>
		<NumberField
			label="Seed"
			size="sm"
			value={seed}
			min={0}
			max={MAX_SEED}
			onchange={(v) => onchange({ seed: v })}
		/>
		<IconButton
			label="New seed"
			icon="dice"
			variant="secondary"
			size="sm"
			onclick={() => onchange({ seed: (seed * 7919 + 17) % (MAX_SEED + 1) })}
		/>
		{@render children?.()}
	</div>
</div>

<style>
	.controls {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
	}
</style>
