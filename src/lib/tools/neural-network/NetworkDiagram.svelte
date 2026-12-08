<!--
@component
A layered network drawn as on slides 7 and 9: one column per layer, circles
for neurons (with a value inside when given), optional bias nodes "1",
arrows for the weights with optional labels. The neuron being computed and
its incoming edges are highlighted; edges can be drawn by weight (thickness
by size, dashed when negative).
-->
<script lang="ts">
	import { alongEdge, type DiagramEdge, type DiagramLayout, type DiagramNode } from './diagram';

	interface Props {
		layout: DiagramLayout;
		/** Text inside a node (its value), or null. */
		nodeText?: (node: DiagramNode) => string | null;
		/** Name beside a node ("x1", "H1"). */
		nodeName?: (node: DiagramNode) => string | null;
		/** Weight label on an edge, or null. */
		edgeText?: (edge: DiagramEdge) => string | null;
		/** Weight of an edge, for thickness and sign. */
		edgeWeight?: (edge: DiagramEdge) => number | null;
		/** Where along the edge its label sits (default 0.3 from the source). */
		labelAt?: (edge: DiagramEdge) => number;
		/** Node keys highlighted as being computed. */
		active?: ReadonlySet<string>;
		/** Node keys whose value is known (others are drawn faded when `fadeUnknown`). */
		known?: ReadonlySet<string> | null;
		/** Column titles from the inputs to the output. */
		columnTitles?: readonly string[];
		/** Node fill tone per key: 'pos' / 'neg' tint (e.g. blame), or none. */
		nodeTone?: (node: DiagramNode) => 'pos' | 'neg' | null;
		ariaLabel: string;
		maxWidth?: number;
	}

	let {
		layout,
		nodeText,
		nodeName,
		edgeText,
		edgeWeight,
		labelAt = () => 0.3,
		active = new Set(),
		known = null,
		columnTitles,
		nodeTone,
		ariaLabel,
		maxWidth = 560
	}: Props = $props();

	const uid = $props.id();
	const arrow = `nn-arrow-${uid}`;
	const arrowOn = `nn-arrow-on-${uid}`;
	const top = $derived(columnTitles ? 26 : 0);
	const maxAbs = $derived(
		edgeWeight ? Math.max(1e-9, ...layout.edges.map((e) => Math.abs(edgeWeight(e) ?? 0))) : 1
	);
	const edgeActive = (e: DiagramEdge) => active.has(`${e.layer}:${e.to}`);
	const width = (e: DiagramEdge) => {
		if (!edgeWeight) return 1.5;
		const w = Math.abs(edgeWeight(e) ?? 0);
		return 0.75 + 3.25 * Math.sqrt(w / maxAbs);
	};
</script>

<svg
	class="network"
	viewBox="0 {-top} {layout.width} {layout.height + top}"
	style="max-width: {maxWidth}px"
	role="img"
	aria-label={ariaLabel}
>
	<defs>
		{#each [arrow, arrowOn] as id (id)}
			<marker
				{id}
				viewBox="0 0 10 10"
				refX="9"
				refY="5"
				markerWidth="9"
				markerHeight="9"
				markerUnits="userSpaceOnUse"
				orient="auto-start-reverse"
			>
				<path d="M0 0 L10 5 L0 10 Z" class={id === arrow ? 'head' : 'head on'} />
			</marker>
		{/each}
	</defs>
	{#if columnTitles}
		{#each layout.columns as x, l (l)}
			<text class="column" {x} y={-8} text-anchor="middle">{columnTitles[l] ?? ''}</text>
		{/each}
	{/if}
	{#each layout.edges as e (e.key)}
		{@const on = edgeActive(e)}
		{@const w = edgeWeight?.(e) ?? null}
		<line
			class={['edge', { on, negative: w !== null && w < 0 }]}
			x1={e.x1}
			y1={e.y1}
			x2={e.x2}
			y2={e.y2}
			stroke-width={on ? Math.max(2, width(e)) : width(e)}
			marker-end="url(#{on ? arrowOn : arrow})"
		/>
	{/each}
	{#if edgeText}
		{#each layout.edges as e (e.key)}
			{@const t = edgeText(e)}
			{#if t !== null}
				{@const p = alongEdge(e, labelAt(e))}
				<text class={['weight', { on: edgeActive(e) }]} x={p.x} y={p.y - 5} text-anchor="middle"
					>{t}</text
				>
			{/if}
		{/each}
	{/if}
	{#each layout.nodes as n (n.key)}
		{@const text = n.bias ? '1' : (nodeText?.(n) ?? null)}
		{@const tone = nodeTone?.(n) ?? null}
		{@const name = n.bias ? null : (nodeName?.(n) ?? null)}
		<circle
			class={[
				'node',
				{
					bias: n.bias,
					input: n.layer === 0 && !n.bias,
					on: active.has(n.key),
					unknown: known !== null && !n.bias && n.layer > 0 && !known.has(n.key),
					pos: tone === 'pos',
					neg: tone === 'neg'
				}
			]}
			cx={n.x}
			cy={n.y}
			r={layout.radius}
		/>
		{#if text !== null}
			<text class="value" x={n.x} y={n.y} text-anchor="middle" dominant-baseline="central"
				>{text}</text
			>
		{/if}
		{#if name}
			<text class="name" x={n.x} y={n.y - layout.radius - 6} text-anchor="middle">{name}</text>
		{/if}
	{/each}
</svg>

<style>
	.network {
		display: block;
		width: 100%;
		height: auto;
		margin: 0 auto;
	}
	.column {
		fill: var(--text-2);
		font-size: 13px;
		font-weight: 600;
	}
	.edge {
		stroke: var(--edge);
		opacity: 0.85;
	}
	.edge.negative {
		stroke: var(--reject);
		stroke-dasharray: 5 3;
	}
	.edge.on {
		stroke: var(--active);
		opacity: 1;
	}
	.head {
		fill: var(--edge);
	}
	.head.on {
		fill: var(--active);
	}
	.node {
		fill: var(--node-fill);
		stroke: var(--node-stroke);
		stroke-width: 1.5;
	}
	.node.input {
		fill: var(--surface-2);
	}
	.node.bias {
		fill: var(--surface-3);
		stroke: var(--text-3);
	}
	.node.pos {
		fill: var(--info-soft);
	}
	.node.neg {
		fill: var(--reject-soft);
	}
	.node.on {
		fill: var(--active-soft);
		stroke: var(--active);
		stroke-width: 3;
	}
	.node.unknown {
		stroke-dasharray: 3 3;
		opacity: 0.7;
	}
	.value {
		fill: var(--text);
		font-family: var(--font-mono);
		font-size: 13px;
		font-weight: 600;
	}
	.name {
		fill: var(--text-2);
		font-size: 13px;
		font-weight: 600;
	}
	.weight {
		fill: var(--accent);
		font-family: var(--font-mono);
		font-size: 13px;
		font-weight: 600;
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.weight.on {
		fill: var(--text);
	}
</style>
