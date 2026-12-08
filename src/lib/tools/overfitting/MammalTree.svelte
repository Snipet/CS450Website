<!--
@component
A decision tree of the mammal example (M1 or M2, Decision Trees slides
75–78) with the path of the current record highlighted.
-->
<script lang="ts">
	import type { MammalRecord, MammalTree } from '$lib/theory/learning';
	import { layoutMammalTree, visitedIds } from './tree-layout';

	interface Props {
		tree: MammalTree;
		name: string;
		record: MammalRecord | null;
		correct: boolean | null;
	}

	let { tree, name, record, correct }: Props = $props();

	const layout = $derived(layoutMammalTree(tree));
	const visited = $derived(new Set(record ? visitedIds(tree, record) : []));
	const lines = (label: string) =>
		label.length > 12 && label.includes(' ') ? label.split(' ') : [label];
</script>

<figure class="tree">
	<svg
		viewBox="0 0 {layout.width} {layout.height}"
		style="max-width: {layout.width}px"
		role="img"
		aria-label="Model {name}{record ? `, with the path of ${record.name}` : ''}"
	>
		{#each layout.links as l (l.to)}
			{@const on = visited.has(l.to)}
			<line class="link" class:on x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
			<text
				class="edge"
				class:on
				x={(l.x1 + l.x2) / 2 + (l.x2 < l.x1 ? -6 : 6)}
				y={(l.y1 + l.y2) / 2}
				text-anchor={l.x2 < l.x1 ? 'end' : 'start'}
			>
				{l.label}
			</text>
		{/each}
		{#each layout.nodes as n (n.id)}
			{@const on = visited.has(n.id)}
			{#if n.leaf}
				<rect
					class="leaf"
					class:on
					class:mammal={n.leaf === 'Mammals'}
					class:right={on && correct === true}
					class:wrong={on && correct === false}
					x={n.x - 50}
					y={n.y - 16}
					width="100"
					height="32"
					rx="4"
				/>
				<text class="label" x={n.x} y={n.y + 4} text-anchor="middle">{n.label}</text>
			{:else}
				<ellipse class="test" class:on cx={n.x} cy={n.y} rx="48" ry="20" />
				{#each lines(n.label) as part, i (i)}
					<text
						class="label"
						x={n.x}
						y={n.y + 4 + (i - (lines(n.label).length - 1) / 2) * 13}
						text-anchor="middle">{part}</text
					>
				{/each}
			{/if}
		{/each}
	</svg>
	<figcaption>Model {name}</figcaption>
</figure>

<style>
	.tree {
		margin: 0;
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0 auto;
	}
	figcaption {
		color: var(--text-2);
		font-size: var(--text-sm);
		text-align: center;
	}
	.link {
		stroke: var(--edge);
		stroke-width: 1.5;
	}
	.link.on {
		stroke: var(--active);
		stroke-width: 3.5;
	}
	.edge {
		fill: var(--text-2);
		font-size: 12px;
	}
	.edge.on {
		fill: var(--text);
		font-weight: 700;
	}
	.test {
		fill: var(--surface);
		stroke: var(--node-stroke);
		stroke-width: 1.5;
	}
	.test.on {
		stroke: var(--active);
		stroke-width: 3;
		fill: var(--active-soft);
	}
	.leaf {
		fill: var(--surface-2);
		stroke: var(--node-stroke);
		stroke-width: 1.5;
	}
	.leaf.mammal {
		fill: var(--info-soft);
	}
	.leaf.on {
		stroke-width: 3;
	}
	.leaf.right {
		stroke: var(--accept);
	}
	.leaf.wrong {
		stroke: var(--reject);
	}
	.label {
		fill: var(--text);
		font-size: 12px;
	}
</style>
