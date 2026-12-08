<!--
@component
The Bellman backup of a square drawn as a game tree (slide 17): a max node (you choose),
a chance node per action (the world picks; take the average), and the outcomes below with
their probabilities and V(s′).
-->
<script lang="ts">
	import type { GridMdp, StateBackup } from '$lib/theory/rl';
	import { ROW_Y, bellmanTree } from './bellman-tree';

	interface Props {
		mdp: GridMdp;
		b: StateBackup;
	}

	let { mdp, b }: Props = $props();

	const tree = $derived(bellmanTree(mdp, b));
	const label = $derived(
		`Max node V${tree.root.label} = ${tree.root.value}; ${tree.chances
			.map(
				(c) =>
					`${c.action} ${c.value}: ${c.leaves.map((l) => `${l.probability} to ${l.place} ${l.value}`).join(', ')}`
			)
			.join('; ')}.`
	);
</script>

<!-- A scrollable region must be focusable so keyboard users can scroll it. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	class="tree-wrap"
	tabindex="0"
	role="region"
	aria-label="Game tree (scrolls sideways when wide)"
>
	<svg
		viewBox="0 0 {tree.width} {tree.height}"
		style="width: {tree.width}px"
		role="img"
		aria-label={label}
	>
		{#each tree.chances as c (c.action)}
			<line
				x1={tree.root.x}
				y1={ROW_Y.root + 12}
				x2={c.x}
				y2={ROW_Y.chance - 17}
				class={['edge', { best: c.best }]}
			/>
			{#each c.leaves as l, i (i)}
				<line x1={c.x} y1={ROW_Y.chance + 17} x2={l.x} y2={ROW_Y.leaf - 14} class="edge thin" />
				<text
					x={(c.x + l.x) / 2 + (l.x < c.x ? -6 : l.x > c.x ? 6 : 8)}
					y={(ROW_Y.chance + ROW_Y.leaf) / 2}
					class="prob">{l.probability}</text
				>
				<rect x={l.x - 21} y={ROW_Y.leaf - 14} width="42" height="34" rx="5" class="leaf" />
				<text x={l.x} y={ROW_Y.leaf} class="place">{l.place}</text>
				<text x={l.x} y={ROW_Y.leaf + 13} class="leaf-value">{l.value}</text>
			{/each}
			<circle cx={c.x} cy={ROW_Y.chance} r="17" class={['chance', { best: c.best }]} />
			<text x={c.x - 22} y={ROW_Y.chance - 14} class="action">{c.action}</text>
			<text x={c.x} y={ROW_Y.chance + 1} class="chance-value">{c.value}</text>
		{/each}
		<polygon
			points="{tree.root.x},{ROW_Y.root - 14} {tree.root.x - 16},{ROW_Y.root + 12} {tree.root.x +
				16},{ROW_Y.root + 12}"
			class="max"
		/>
		<text x={tree.root.x + 24} y={ROW_Y.root} class="root-label"
			>V{tree.root.label} = max = {tree.root.value}</text
		>
	</svg>
</div>

<style>
	.tree-wrap {
		overflow-x: auto;
		border-radius: var(--radius-sm);
	}
	svg {
		display: block;
		max-width: none;
		height: auto;
	}
	.edge {
		stroke: var(--edge);
		stroke-width: 1.2;
	}
	.edge.best {
		stroke: var(--accept);
		stroke-width: 2.5;
	}
	.edge.thin {
		stroke-width: 1;
	}
	.max {
		fill: var(--node-fill);
		stroke: var(--node-stroke);
		stroke-width: 1.5;
	}
	.chance {
		fill: var(--node-fill);
		stroke: var(--node-stroke);
		stroke-width: 1.2;
	}
	.chance.best {
		stroke: var(--accept);
		stroke-width: 2.5;
	}
	.leaf {
		fill: var(--surface-2);
		stroke: var(--border-strong);
	}
	text {
		fill: var(--text);
		font-size: 10px;
		text-anchor: middle;
		dominant-baseline: middle;
	}
	.root-label {
		text-anchor: start;
		font-size: 11px;
		font-weight: 600;
	}
	.action {
		font-weight: 600;
		text-anchor: end;
	}
	.chance-value {
		font-family: var(--font-mono);
		font-size: 9px;
	}
	.prob {
		fill: var(--text-2);
		font-size: 9px;
	}
	.place {
		font-size: 9.5px;
	}
	.leaf-value {
		fill: var(--text-2);
		font-family: var(--font-mono);
		font-size: 9px;
	}
</style>
