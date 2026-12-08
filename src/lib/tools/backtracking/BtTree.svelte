<!--
@component
The backtracking search tree (Constraint Satisfaction Problems, slides
15–18): the empty assignment at the top, one level per assigned variable,
children left to right in the order their values were tried. Untried values
consistent with the assignment are dashed, as the slides draw the next
level; rejected values are crossed; a branch whose inference emptied a
domain is red. The view scrolls to the current node.
-->
<script lang="ts">
	import { textWidth, valueTone } from '$lib/tools/csp/view';
	import { layoutTreeView, type TreeItem, type TreeStatus, type TreeView } from './view';

	interface Props {
		view: TreeView;
		label: string;
		maxHeight?: number;
	}

	let { view, label, maxHeight = 520 }: Props = $props();

	const H = 26;
	const width = (it: TreeItem) =>
		textWidth(it.label, 12, true) + (valueTone(it.value) !== null ? 30 : 16);

	const layout = $derived(layoutTreeView(view, width, H));

	const PAD = 12;
	const LEGEND: { status: TreeStatus | 'current'; text: string }[] = [
		{ status: 'current', text: 'Current' },
		{ status: 'path', text: 'In the assignment' },
		{ status: 'pending', text: 'Not tried yet' },
		{ status: 'rejected', text: 'Not consistent' },
		{ status: 'wipeout', text: 'Inference emptied a domain' },
		{ status: 'failed', text: 'No solution below' },
		{ status: 'solution', text: 'Solution' }
	];
	const present = $derived(new Set(view.items.map((it) => it.status)));

	let box = $state<HTMLDivElement>();
	$effect(() => {
		const p = layout.pos.get(view.current);
		const el = box;
		if (!p || !el) return;
		const x = p.x + PAD;
		const y = p.y + PAD;
		if (x < el.scrollLeft + 40 || x > el.scrollLeft + el.clientWidth - 40)
			el.scrollLeft = Math.max(0, x - el.clientWidth / 2);
		if (y < el.scrollTop + 30 || y > el.scrollTop + el.clientHeight - 30)
			el.scrollTop = Math.max(0, y - el.clientHeight / 2);
	});
</script>

<div class="tree-box" bind:this={box} style="max-height: {maxHeight}px">
	<svg
		width={layout.width + PAD * 2}
		height={layout.height + PAD * 2}
		viewBox="{-PAD} {-PAD} {layout.width + PAD * 2} {layout.height + PAD * 2}"
		role="img"
		aria-label={label}
	>
		{#each view.items as it (it.id)}
			{#if it.parent !== null}
				{@const a = layout.pos.get(it.parent)}
				{@const b = layout.pos.get(it.id)}
				{#if a && b}
					<line class={['edge', it.status]} x1={a.x} y1={a.y + H / 2} x2={b.x} y2={b.y - H / 2} />
				{/if}
			{/if}
		{/each}
		{#each view.items as it (it.id)}
			{@const p = layout.pos.get(it.id)}
			{#if p}
				{@const w = width(it)}
				{@const tone = valueTone(it.value)}
				<g class={['node', it.status, { current: it.id === view.current }]}>
					<rect x={p.x - w / 2} y={p.y - H / 2} width={w} height={H} rx={H / 2} />
					{#if tone !== null}
						<rect
							class="swatch"
							x={p.x - w / 2 + 9}
							y={p.y - 5}
							width="10"
							height="10"
							rx="2"
							style="fill: var(--tok-{tone})"
						/>
					{/if}
					<text x={p.x + (tone !== null ? 7 : 0)} y={p.y + 4}>{it.label}</text>
					{#if it.status === 'rejected'}
						<line class="strike" x1={p.x - w / 2 + 6} y1={p.y} x2={p.x + w / 2 - 6} y2={p.y} />
					{/if}
				</g>
			{/if}
		{/each}
	</svg>
</div>
<ul class="legend" aria-label="Legend">
	{#each LEGEND.filter((l) => l.status === 'current' || present.has(l.status)) as l (l.status)}
		<li><span class={['key', l.status]}></span>{l.text}</li>
	{/each}
</ul>
{#if view.hidden}
	<p class="more">{view.hidden.toLocaleString('en-US')} more nodes are not drawn.</p>
{/if}

<style>
	.tree-box {
		overflow: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}
	svg {
		display: block;
		margin: 0 auto;
	}
	.edge {
		stroke: var(--edge);
		stroke-width: 1.4;
	}
	.edge.pending,
	.edge.rejected {
		stroke-dasharray: 4 3;
	}
	.edge.failed {
		stroke: var(--dead);
	}
	.node rect:first-child {
		fill: var(--node-fill);
		stroke: var(--node-stroke);
		stroke-width: 1.5;
	}
	.node text {
		fill: var(--text);
		font-family: var(--font-mono);
		font-size: 12px;
		text-anchor: middle;
	}
	.node.root rect:first-child {
		fill: var(--surface-2);
	}
	.node.path rect:first-child {
		stroke-width: 2;
	}
	.node.pending rect:first-child {
		stroke: var(--info);
		stroke-dasharray: 4 3;
	}
	.node.pending text {
		fill: var(--text-2);
	}
	.node.rejected rect:first-child {
		stroke: var(--reject);
		stroke-dasharray: 4 3;
		fill: var(--surface);
	}
	.node.rejected text {
		fill: var(--reject);
	}
	.strike {
		stroke: var(--reject);
		stroke-width: 1.5;
	}
	.node.wipeout rect:first-child {
		fill: var(--reject-soft);
		stroke: var(--reject);
		stroke-width: 2;
	}
	.node.failed rect:first-child {
		stroke: var(--dead);
		fill: var(--surface-2);
	}
	.node.failed text {
		fill: var(--text-3);
	}
	.node.failed .swatch {
		opacity: 0.5;
	}
	.node.solution rect:first-child {
		fill: var(--accept-soft);
		stroke: var(--accept);
		stroke-width: 2.5;
	}
	.node.current rect:first-child {
		stroke: var(--active);
		stroke-width: 3.5;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-3);
		margin: var(--space-2) 0 0;
		padding: 0;
		list-style: none;
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.key {
		display: inline-block;
		width: 1.4rem;
		height: 0.85rem;
		border: 1.5px solid var(--node-stroke);
		border-radius: 999px;
		background: var(--node-fill);
	}
	.key.current {
		border: 3px solid var(--active);
	}
	.key.pending {
		border: 1.5px dashed var(--info);
	}
	.key.rejected {
		border: 1.5px dashed var(--reject);
	}
	.key.wipeout {
		border-color: var(--reject);
		background: var(--reject-soft);
	}
	.key.failed {
		border-color: var(--dead);
		background: var(--surface-2);
	}
	.key.solution {
		border-color: var(--accept);
		background: var(--accept-soft);
	}
	.more {
		margin: var(--space-1) 0 0;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
</style>
