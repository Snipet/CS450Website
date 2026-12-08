<!--
@component
A Bayesian network drawn as on the slides: ellipses with the variable names
and arcs between them. Nodes can carry a ring (the variables a question asks
about, or the query), a fill (observed or given variables, car-diagnosis
roles), a badge under them, or be hidden; arcs can be marked active,
blocked or new. With `onnodeclick` the nodes are buttons (Enter or Space).
With `fit` the drawing shrinks to the width available; otherwise it keeps a
minimum width and scrolls inside its box.
-->
<script lang="ts" module>
	export interface NodeLook {
		ring?: 'x' | 'y' | 'query' | null;
		fill?: 'given' | 'true' | 'false' | 'observation' | 'fix' | 'evidence' | 'hidden' | null;
		badge?: string | null;
		hidden?: boolean;
		faded?: boolean;
	}
	export type EdgeLook = 'active' | 'blocked' | 'new' | 'hidden' | 'faded' | null;
</script>

<script lang="ts">
	import { lineOffset, type NetworkScene, type SceneNode } from './scene';

	interface Props {
		scene: NetworkScene;
		ariaLabel: string;
		look?: (name: string) => NodeLook;
		edgeLook?: (from: string, to: string) => EdgeLook;
		onnodeclick?: (name: string) => void;
		/** Accessible name of a clickable node. */
		nodeLabel?: (name: string) => string;
		/** Shrink the drawing to the width available instead of keeping a minimum width and scrolling. */
		fit?: boolean;
	}

	let { scene, ariaLabel, look, edgeLook, onnodeclick, nodeLabel, fit = false }: Props = $props();

	const uid = $props.id();
	const marker = (kind: string) => `url(#${uid}-arrow-${kind})`;
	const KINDS = ['plain', 'active', 'blocked', 'new'] as const;

	function keydown(event: KeyboardEvent, name: string) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			event.stopPropagation();
			onnodeclick?.(name);
		}
	}
</script>

{#snippet shape(n: SceneNode, s: NodeLook)}
	<ellipse class="focus-ring" cx={n.cx} cy={n.cy} rx={n.rx + 6} ry={n.ry + 6} />
	{#if s.ring}
		<ellipse class="ring {s.ring}" cx={n.cx} cy={n.cy} rx={n.rx + 3.5} ry={n.ry + 3.5} />
	{/if}
	<ellipse class="body" cx={n.cx} cy={n.cy} rx={n.rx} ry={n.ry} />
	{#each n.lines as line, i (i)}
		<text x={n.cx} y={n.cy + lineOffset(i, n.lines.length)} text-anchor="middle">{line}</text>
	{/each}
	{#if s.badge}
		<text class="badge" x={n.cx + n.rx + 5} y={n.cy + 4}>{s.badge}</text>
	{/if}
{/snippet}

<div class="scroll">
	<svg
		viewBox="0 0 {scene.width} {scene.height}"
		style:min-width={fit ? '0' : `${Math.min(scene.width, 640)}px`}
		style:max-width="{scene.width}px"
		role="group"
		aria-label={ariaLabel}
	>
		<defs>
			{#each KINDS as kind (kind)}
				<marker
					id="{uid}-arrow-{kind}"
					viewBox="0 0 10 10"
					refX="9"
					refY="5"
					markerWidth="7"
					markerHeight="7"
					orient="auto-start-reverse"
				>
					<path d="M0 0L10 5L0 10z" class="arrow {kind}" />
				</marker>
			{/each}
		</defs>
		{#each scene.edges as e (`${e.from}→${e.to}`)}
			{@const l = edgeLook?.(e.from, e.to) ?? null}
			{#if l !== 'hidden'}
				<line
					x1={e.x1}
					y1={e.y1}
					x2={e.x2}
					y2={e.y2}
					class="edge {l ?? 'plain'}"
					marker-end={marker(l === 'active' || l === 'blocked' || l === 'new' ? l : 'plain')}
				/>
			{/if}
		{/each}
		{#each scene.nodes as n (n.name)}
			{@const s = look?.(n.name) ?? {}}
			{#if !s.hidden}
				{#if onnodeclick}
					<g
						class="node clickable {s.fill ?? ''}"
						class:faded={s.faded}
						role="button"
						tabindex="0"
						aria-label={nodeLabel?.(n.name) ?? n.name}
						onclick={() => onnodeclick(n.name)}
						onkeydown={(ev) => keydown(ev, n.name)}
					>
						{@render shape(n, s)}
					</g>
				{:else}
					<g
						class="node {s.fill ?? ''}"
						class:faded={s.faded}
						role="img"
						aria-label={nodeLabel?.(n.name) ?? n.name}
					>
						{@render shape(n, s)}
					</g>
				{/if}
			{/if}
		{/each}
	</svg>
</div>

<style>
	.scroll {
		max-width: 100%;
		overflow-x: auto;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0 auto;
		font-family: var(--font-sans);
		font-size: 13px;
		overflow: visible;
	}
	.edge {
		stroke: var(--edge);
		stroke-width: 1.6;
	}
	.edge.active {
		stroke: var(--accept);
		stroke-width: 3;
	}
	.edge.blocked {
		stroke: var(--reject);
		stroke-width: 2.4;
		stroke-dasharray: 6 4;
	}
	.edge.new {
		stroke: var(--active);
		stroke-width: 3;
	}
	.edge.faded {
		opacity: 0.3;
	}
	.arrow.plain {
		fill: var(--edge);
	}
	.arrow.active {
		fill: var(--accept);
	}
	.arrow.blocked {
		fill: var(--reject);
	}
	.arrow.new {
		fill: var(--active);
	}
	.body {
		fill: var(--node-fill);
		stroke: var(--node-stroke);
		stroke-width: 1.4;
	}
	.node text {
		fill: var(--text);
		pointer-events: none;
	}
	.node.given .body {
		fill: var(--info-soft);
		stroke: var(--info);
		stroke-width: 2;
	}
	.node.true .body {
		fill: var(--accept-soft);
		stroke: var(--accept);
		stroke-width: 2;
	}
	.node.false .body {
		fill: var(--reject-soft);
		stroke: var(--reject);
		stroke-width: 2;
	}
	.node.observation .body {
		fill: var(--reject-soft);
		stroke: var(--reject);
		stroke-width: 2.4;
	}
	.node.fix .body {
		fill: var(--tok-2-soft);
		stroke: var(--tok-2);
		stroke-width: 2.4;
	}
	.node.evidence .body {
		fill: var(--accept-soft);
		stroke: var(--accept);
	}
	.node.hidden .body {
		fill: var(--surface-3);
		stroke: var(--dead);
	}
	.ring {
		fill: none;
		stroke-width: 3;
	}
	.ring.x {
		stroke: var(--tok-4);
	}
	.ring.y {
		stroke: var(--tok-3);
	}
	.ring.query {
		stroke: var(--active);
	}
	.badge {
		font-size: 11px;
		font-weight: 700;
	}
	.node.faded {
		opacity: 0.35;
	}
	.focus-ring {
		fill: none;
		stroke: none;
	}
	.clickable {
		cursor: pointer;
	}
	.clickable:focus {
		outline: none;
	}
	.clickable:focus-visible .focus-ring {
		stroke: var(--focus);
		stroke-width: 2;
		stroke-dasharray: 4 3;
	}
	.clickable:hover .body {
		stroke-width: 2.4;
	}
</style>
