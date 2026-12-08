<!--
@component
Words as rows of token tiles. Letters naming shows the token's name (Z, Y, X)
with the text it stands for underneath; joined naming shows the text. The
token made at the current step is highlighted; "·" marks a leading space.
-->
<script lang="ts">
	import type { Naming } from '$lib/theory/llm';

	interface TileLike {
		id: number | null;
		name: string;
		text: string;
		isNew?: boolean;
		merged?: boolean;
		/** Not in the vocabulary. */
		unknown?: boolean;
	}

	interface Props {
		words: readonly (readonly TileLike[])[];
		naming: Naming;
		/** Accessible description of the whole sequence. */
		label: string;
		/** Show token ids under the tiles. */
		ids?: boolean;
	}

	let { words, naming, label, ids = false }: Props = $props();
</script>

<div class="tiles" role="img" aria-label={label}>
	{#each words as word, w (w)}
		<span class="word">
			{#each word as tile, i (i)}
				<span
					class={['tile', { new: tile.isNew, merged: tile.merged, unknown: tile.unknown }]}
					title={naming === 'letters' && tile.merged ? `${tile.name} = ${tile.text}` : undefined}
				>
					<span class="main">{naming === 'letters' ? tile.name : tile.text}</span>
					{#if naming === 'letters' && tile.merged}<span class="sub">{tile.text}</span>{/if}
					{#if ids}<span class="id">{tile.id ?? '?'}</span>{/if}
				</span>
			{/each}
		</span>
	{/each}
</div>

<style>
	.tiles {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-3);
		align-items: flex-start;
	}
	.word {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 3px;
	}
	.tile {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		min-width: 1.9rem;
		padding: 3px 6px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		font-family: var(--font-mono);
		font-variant-ligatures: none;
		line-height: 1.2;
	}
	.main {
		font-size: var(--text-base);
		white-space: pre;
	}
	.sub,
	.id {
		color: var(--text-3);
		font-size: 0.7rem;
	}
	.tile.merged {
		border-color: var(--explored);
		background: var(--explored-soft);
	}
	.tile.new {
		border-color: var(--active);
		background: var(--active-soft);
		box-shadow: 0 0 0 1px var(--active);
	}
	.tile.unknown {
		border-style: dashed;
		border-color: var(--reject);
		background: var(--reject-soft);
	}
</style>
