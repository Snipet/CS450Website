<!--
@component
The transformer block of slide 25, top to bottom: Input vectors → Attention
→ Add & normalize → Feed-forward network → Add & normalize, with the two
shortcut (residual) arrows on the right. Each part is a button that selects
it.
-->
<script lang="ts">
	import { BLOCK_PARTS } from './content';
	import type { BlockPart } from './state';

	interface Props {
		selected: BlockPart;
		onselect: (part: BlockPart) => void;
	}

	let { selected, onselect }: Props = $props();

	const BOX = 44;
	const GAP = 22;
	const pitch = BOX + GAP;
	const height = BLOCK_PARTS.length * BOX + (BLOCK_PARTS.length - 1) * GAP;
	const mid = (i: number) => i * pitch + BOX / 2;
	const kind = (id: BlockPart) =>
		id === 'input' ? 'input' : id === 'attention' || id === 'feed-forward' ? 'layer' : 'norm';

	// Shortcut 1: input → first Add & normalize; shortcut 2: its output → second Add & normalize.
	const arrows = [
		{ from: mid(0), to: mid(2) - 6 },
		{ from: mid(2) + 6, to: mid(4) }
	];
	const path = (a: { from: number; to: number }) => `M0,${a.from} H34 V${a.to} H6`;
</script>

<div class="block" style="--box: {BOX}px; --gap: {GAP}px;">
	<ol class="parts" aria-label="Transformer block, top to bottom">
		{#each BLOCK_PARTS as part, i (i)}
			<li>
				<button
					type="button"
					class="part {kind(part.id)}"
					aria-pressed={selected === part.id}
					onclick={() => onselect(part.id)}>{part.label}</button
				>
			</li>
		{/each}
	</ol>
	<svg width="96" {height} viewBox="0 0 96 {height}" aria-hidden="true">
		<defs>
			<marker
				id="shortcut-head"
				viewBox="0 0 10 10"
				refX="8"
				refY="5"
				markerWidth="7"
				markerHeight="7"
				orient="auto-start-reverse"
			>
				<path d="M0,0 L10,5 L0,10 z" class="head" />
			</marker>
		</defs>
		{#each arrows as a, i (i)}
			<path d={path(a)} class="shortcut" marker-end="url(#shortcut-head)" />
			<text x="40" y={(a.from + a.to) / 2} dominant-baseline="middle" class="label">shortcut</text>
		{/each}
	</svg>
</div>

<style>
	.block {
		display: flex;
		align-items: flex-start;
	}
	.parts {
		display: flex;
		flex-direction: column;
		gap: var(--gap);
		width: min(15rem, 100%);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.parts li {
		position: relative;
	}
	.parts li + li::before {
		content: '';
		position: absolute;
		bottom: calc(100% + 2px);
		left: 50%;
		width: 2px;
		height: calc(var(--gap) - 4px);
		background: var(--edge);
	}
	.part {
		display: block;
		width: 100%;
		height: var(--box);
		padding: 0 var(--space-3);
		border: 2px solid transparent;
		border-radius: var(--radius);
		color: var(--text);
		font-weight: 600;
		cursor: pointer;
	}
	.part.input {
		border-color: var(--border-strong);
		background: var(--surface-3);
	}
	.part.layer {
		border-color: var(--info);
		background: var(--info-soft);
	}
	.part.norm {
		border-color: var(--explored);
		background: var(--explored-soft);
	}
	.part[aria-pressed='true'] {
		border-color: var(--active);
		box-shadow: 0 0 0 2px var(--active-soft);
		outline-offset: 3px;
	}
	svg {
		flex: none;
		overflow: visible;
	}
	.shortcut {
		fill: none;
		stroke: var(--tok-2);
		stroke-width: 2;
	}
	.head {
		fill: var(--tok-2);
	}
	.label {
		fill: var(--tok-2);
		font-size: 12px;
		font-style: italic;
	}
</style>
