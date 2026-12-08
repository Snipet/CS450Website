<!--
@component
One domain value: a colored square with the color's name for map colors, the
value in monospace otherwise. `removed` strikes it out (a value deleted by
this step), `chosen` marks an assigned value.
-->
<script lang="ts">
	import { formatValue, type Value } from '$lib/theory/csp';
	import { valueTone } from './view';

	interface Props {
		value: Value;
		removed?: boolean;
		chosen?: boolean;
		/** Only the swatch for colors (the name stays as the accessible text). */
		compact?: boolean;
	}

	let { value, removed = false, chosen = false, compact = false }: Props = $props();

	const tone = $derived(valueTone(value));
	const text = $derived(formatValue(value));
</script>

<span
	class={['chip', { removed, chosen, color: tone !== null, compact }]}
	style={tone !== null ? `--sw: var(--tok-${tone})` : undefined}
	title={compact ? text : undefined}
>
	{#if tone !== null}<span class="swatch" aria-hidden="true"></span>{/if}
	<span class={['text', { 'visually-hidden': compact && tone !== null }]}>{text}</span>
	{#if removed}<span class="visually-hidden">(removed)</span>{/if}
</span>

<style>
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 0 6px;
		min-height: 1.5rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		line-height: 1.4;
		white-space: nowrap;
	}
	.chip.color {
		font-family: var(--font-sans);
	}
	.chip.compact {
		padding: 0 3px;
	}
	.swatch {
		width: 0.8rem;
		height: 0.8rem;
		border-radius: 2px;
		background: var(--sw);
	}
	.chip.chosen {
		border-color: var(--text-2);
		background: var(--surface-3);
		font-weight: 600;
	}
	.chip.chosen.color {
		border-color: var(--sw);
	}
	.chip.removed {
		border-color: var(--reject);
		background: var(--reject-soft);
		color: var(--reject);
	}
	.chip.removed .text {
		text-decoration: line-through;
		text-decoration-thickness: 2px;
	}
	.chip.removed .swatch {
		opacity: 0.45;
		background:
			linear-gradient(
				to top right,
				transparent calc(50% - 1px),
				var(--reject) calc(50% - 1px),
				var(--reject) calc(50% + 1px),
				transparent calc(50% + 1px)
			),
			var(--sw);
	}
</style>
