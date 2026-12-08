<!--
@component
A row of toggle buttons for marking items: values to delete from a domain
(struck out when pressed), or arcs and variables to choose (filled when
pressed). With `answer` the expected items get a green bar along
the bottom; `invalid` outlines the whole row in red.
-->
<script lang="ts">
	export interface MarkItem {
		key: string;
		label: string;
		/** Palette index (`--tok-N`) for a color value's swatch. */
		swatch?: number | null;
		/** Accessible name (default: the label). */
		name?: string;
	}

	interface Props {
		items: readonly MarkItem[];
		marked: ReadonlySet<string>;
		ontoggle: (key: string) => void;
		/** `strike`: pressed items are deleted; `select`: pressed items are chosen. */
		variant?: 'strike' | 'select';
		/** Accessible name of the group. */
		label: string;
		/** Expected items, shown after "Show answer". */
		answer?: ReadonlySet<string> | null;
		invalid?: boolean;
		mono?: boolean;
	}

	let {
		items,
		marked,
		ontoggle,
		variant = 'select',
		label,
		answer = null,
		invalid = false,
		mono = false
	}: Props = $props();
</script>

<div class={['chips', variant, { invalid }]} role="group" aria-label={label}>
	{#each items as item (item.key)}
		<button
			type="button"
			class={['chip', { on: marked.has(item.key), answer: answer?.has(item.key), mono }]}
			aria-pressed={marked.has(item.key)}
			aria-label={item.name ?? item.label}
			style={item.swatch !== null && item.swatch !== undefined
				? `--sw: var(--tok-${item.swatch})`
				: undefined}
			onclick={() => ontoggle(item.key)}
		>
			{#if item.swatch !== null && item.swatch !== undefined}
				<span class="swatch" aria-hidden="true"></span>
			{/if}
			<span class="text">{item.label}</span>
		</button>
	{/each}
</div>

<style>
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		min-width: 0;
		padding: 2px;
		border: 1px solid transparent;
		border-radius: var(--radius);
	}
	.chips.invalid {
		border-color: var(--reject);
		box-shadow: 0 0 0 1px var(--reject);
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		min-height: 2rem;
		padding: 2px 9px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
		font: inherit;
		font-size: var(--text-sm);
		line-height: 1.2;
		cursor: pointer;
	}
	.chip.mono {
		font-family: var(--font-mono);
		font-variant-ligatures: none;
	}
	.chip:hover {
		border-color: var(--text-3);
	}
	.swatch {
		width: 0.8rem;
		height: 0.8rem;
		border-radius: 2px;
		background: var(--sw);
	}
	.strike .chip.on {
		border-color: var(--reject);
		background: var(--reject-soft);
		color: var(--reject);
	}
	.strike .chip.on .text {
		text-decoration: line-through;
		text-decoration-thickness: 2px;
	}
	.strike .chip.on .swatch {
		opacity: 0.45;
	}
	.select .chip.on {
		border-color: var(--accent);
		background: var(--accent-soft);
		font-weight: 600;
	}
	/* An expected item: a green bar along the bottom (inside, so neighbors never touch). */
	.chip.answer {
		box-shadow: inset 0 -4px 0 var(--accept);
	}
</style>
