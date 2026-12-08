<!--
@component
Where the samples D_i come from: the slide's samples (for the slide's
data), or drawn at random with a number of rounds and a seed.
-->
<script lang="ts">
	import { IconButton, NumberField, SegmentedControl } from '$lib/components/ui';
	import { MAX_ROUNDS } from '$lib/theory/trees';
	import { MAX_SEED, type SampleSource } from './state';

	interface Props {
		source: SampleSource;
		rounds: number;
		seed: number;
		/** The slide's samples (e.g. "slide 22"). */
		slideLabel: string;
		/** Whether the slide's samples can be used (the data is the slide's). */
		slideOk: boolean;
		onchange: (patch: { source?: SampleSource; rounds?: number; seed?: number }) => void;
	}

	let { source, rounds, seed, slideLabel, slideOk, onchange }: Props = $props();
	const random = $derived(source === 'random' || !slideOk);
</script>

<div class="sampling">
	<SegmentedControl
		label="Samples"
		showLabel
		size="sm"
		options={[
			{ value: 'slide', label: `As on ${slideLabel}`, disabled: !slideOk },
			{ value: 'random', label: 'Random' }
		]}
		value={random ? 'random' : 'slide'}
		onchange={(v) => onchange({ source: v as SampleSource })}
	/>
	{#if !slideOk}
		<p class="note">The slide’s samples need the slide’s data; samples are drawn at random.</p>
	{/if}
	{#if random}
		<div class="row">
			<NumberField
				label="Rounds"
				size="sm"
				value={rounds}
				min={1}
				max={MAX_ROUNDS}
				onchange={(v) => onchange({ rounds: v })}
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
		</div>
	{/if}
</div>

<style>
	.sampling {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
	}
	.note {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-xs);
	}
</style>
