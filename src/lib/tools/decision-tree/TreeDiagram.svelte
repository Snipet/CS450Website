<!--
@component
A decision tree drawn as the slides draw it: internal nodes as ovals with the
attribute tested, leaves as boxes with the class (in the class's color),
branch conditions on the edges. Optional: class counts under each node,
nodes still to be decided ("?", dashed), the current node, a highlighted
path, and pruned subtrees. Wide trees scroll inside the frame; zoom with the
buttons or, with the frame focused, + / − / 0.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import IconButton from '$lib/components/ui/IconButton.svelte';
	import { type Attribute, type DecisionTree, classTone } from '$lib/theory/trees';
	import { type SceneNode, treeScene } from './tree-scene';

	interface Props {
		tree: DecisionTree;
		attributes: readonly Attribute[];
		/** Class counts under each node. */
		counts?: boolean;
		/** Nodes drawn (default all). */
		visible?: ReadonlySet<number> | null;
		/** Nodes not decided yet, drawn dashed with "?". */
		pending?: ReadonlySet<number>;
		/** The node of the current step. */
		current?: number | null;
		/** Nodes on a highlighted path (the edges into them are highlighted). */
		path?: readonly number[];
		/** Whether the path ends at a prediction (drawn in the accept color). */
		pathDone?: boolean;
		/** Nodes replaced by leaves (pruned), with the leaf's class. */
		pruned?: ReadonlyMap<number, string | null>;
		/** Nodes below pruned nodes (drawn faded). */
		removed?: ReadonlySet<number>;
		/** Click a node (makes nodes focusable buttons). */
		onnodeclick?: (id: number) => void;
		/** Accessible description of the drawing. */
		ariaLabel: string;
		maxHeight?: number;
	}

	let {
		tree,
		attributes,
		counts = false,
		visible = null,
		pending = new Set(),
		current = null,
		path = [],
		pathDone = false,
		pruned = new Map(),
		removed = new Set(),
		onnodeclick,
		ariaLabel,
		maxHeight = 520
	}: Props = $props();

	const scene = $derived(treeScene(tree, attributes, { counts }));
	const shown = (id: number) => !visible || visible.has(id);
	const onPath = $derived(new Set(path));

	const ZOOM_STEP = 1.25;
	const MIN_ZOOM = 0.3;
	const MAX_ZOOM = 2.5;
	let zoom = $state(1);
	let scroller = $state<HTMLDivElement>();
	let viewWidth = $state(0);

	const svgWidth = $derived(Math.max(1, scene.width * zoom));
	const svgHeight = $derived(Math.max(1, scene.height * zoom));

	function fitZoom(): number {
		if (!viewWidth) return 1;
		return Math.min(1, Math.max(0.7, (viewWidth - 4) / scene.width));
	}

	// Refit when the tree changes (not when only the highlight does).
	$effect(() => {
		void scene;
		void viewWidth;
		untrack(() => (zoom = fitZoom()));
	});

	function setZoom(z: number) {
		zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
	}

	function fit() {
		if (!viewWidth) return;
		setZoom(Math.min(1, (viewWidth - 4) / scene.width, (maxHeight - 4) / scene.height));
	}

	// Keep the current node in view.
	$effect(() => {
		const el = scroller;
		const id = current;
		const z = zoom;
		if (!el || id === null) return;
		const n = scene.byId.get(id);
		if (!n) return;
		const x = n.x * z;
		const y = n.y * z;
		const left = el.scrollLeft;
		const top = el.scrollTop;
		let nextLeft = left;
		let nextTop = top;
		if (x < left + 40 || x > left + el.clientWidth - 40) nextLeft = x - el.clientWidth / 2;
		if (y < top + 30 || y > top + el.clientHeight - 30) nextTop = y - el.clientHeight / 2;
		if (Math.abs(nextLeft - left) > 1 || Math.abs(nextTop - top) > 1) {
			const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			el.scrollTo({ left: nextLeft, top: nextTop, behavior: reduce ? 'auto' : 'smooth' });
		}
	});

	function onKeyDown(e: KeyboardEvent) {
		if (e.altKey || e.ctrlKey || e.metaKey || e.target !== scroller) return;
		if (e.key === '+' || e.key === '=') setZoom(zoom * ZOOM_STEP);
		else if (e.key === '-' || e.key === '_') setZoom(zoom / ZOOM_STEP);
		else if (e.key === '0') fit();
		else return;
		e.preventDefault();
	}
	const ownKeys: Attachment<HTMLElement> = (node) => {
		node.addEventListener('keydown', onKeyDown);
		return () => node.removeEventListener('keydown', onKeyDown);
	};

	function nodeClasses(n: SceneNode) {
		const isPending = pending.has(n.id);
		const prunedHere = pruned.has(n.id);
		return [
			'node',
			prunedHere ? 'leaf pruned' : n.kind,
			{
				pending: isPending,
				current: current === n.id,
				'on-path': onPath.has(n.id),
				done: pathDone,
				removed: removed.has(n.id),
				clickable: !!onnodeclick
			}
		];
	}

	function leafLabel(n: SceneNode): string {
		if (pending.has(n.id)) return '?';
		if (pruned.has(n.id)) return pruned.get(n.id) ?? '?';
		return n.label;
	}

	function leafTone(n: SceneNode): number | null {
		const label = pruned.has(n.id) ? pruned.get(n.id) : n.kind === 'leaf' ? n.label : null;
		if (label === null || label === undefined || pending.has(n.id)) return null;
		const k = tree.classes.indexOf(label);
		return k < 0 ? null : classTone(k);
	}

	function nodeName(n: SceneNode): string {
		const kind = pending.has(n.id)
			? 'not decided yet'
			: pruned.has(n.id)
				? `pruned to leaf ${pruned.get(n.id) ?? '?'}`
				: n.kind === 'leaf'
					? `leaf ${n.label}`
					: `test ${n.label}`;
		return `${kind}${n.sub ? `, ${n.sub}` : ''}`;
	}

	function activate(e: KeyboardEvent, id: number) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			onnodeclick?.(id);
		}
	}
</script>

<div class="tree-diagram" {@attach ownKeys}>
	<div class="zoombar" role="group" aria-label="Zoom">
		<IconButton
			icon="plus"
			size="sm"
			label="Zoom in"
			shortcut="+"
			aria-disabled={zoom >= MAX_ZOOM}
			onclick={() => setZoom(zoom * ZOOM_STEP)}
		/>
		<IconButton
			icon="minus"
			size="sm"
			label="Zoom out"
			shortcut="−"
			aria-disabled={zoom <= MIN_ZOOM}
			onclick={() => setZoom(zoom / ZOOM_STEP)}
		/>
		<IconButton icon="fit" size="sm" label="Fit to view" shortcut="0" onclick={fit} />
	</div>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class="scroller"
		style:max-height="{maxHeight}px"
		bind:this={scroller}
		bind:clientWidth={viewWidth}
		role="region"
		aria-label="Tree drawing (scrolls)"
		tabindex="0"
	>
		<svg
			width={svgWidth}
			height={svgHeight}
			viewBox="0 0 {scene.width} {scene.height}"
			role="img"
			aria-label={ariaLabel}
		>
			<g class="edges">
				{#each scene.edges as e (e.child)}
					{#if shown(e.child)}
						<line
							class={[
								'edge',
								{
									'on-path': onPath.has(e.child),
									done: pathDone,
									removed: removed.has(e.child),
									pending: pending.has(e.child)
								}
							]}
							x1={e.x1}
							y1={e.y1}
							x2={e.x2}
							y2={e.y2}
						/>
					{/if}
				{/each}
				{#each scene.edges as e (e.child)}
					{#if shown(e.child) && e.label}
						<g
							class={[
								'edge-label',
								{ 'on-path': onPath.has(e.child), removed: removed.has(e.child) }
							]}
						>
							<rect x={e.lx - e.lw / 2} y={e.ly - 9} width={e.lw} height="18" rx="4" />
							<text x={e.lx} y={e.ly}>{e.label}</text>
						</g>
					{/if}
				{/each}
			</g>
			<g class="nodes">
				{#each scene.nodes as n (n.id)}
					{#if shown(n.id)}
						{@const tone = leafTone(n)}
						{@const leafLike = n.kind === 'leaf' || pruned.has(n.id) || pending.has(n.id)}
						<g
							class={nodeClasses(n)}
							style={tone !== null
								? `--c: var(--tok-${tone}); --c-soft: var(--tok-${tone}-soft)`
								: ''}
							role={onnodeclick ? 'button' : undefined}
							tabindex={onnodeclick ? 0 : undefined}
							aria-label={onnodeclick ? nodeName(n) : undefined}
							onclick={onnodeclick ? () => onnodeclick(n.id) : undefined}
							onkeydown={onnodeclick ? (e) => activate(e, n.id) : undefined}
						>
							{#if current === n.id}
								<rect
									class="ring"
									x={n.x - n.w / 2 - 4}
									y={n.y - n.h / 2 - 4}
									width={n.w + 8}
									height={n.h + 8}
									rx={leafLike ? 7 : (n.h + 8) / 2}
								/>
							{/if}
							<rect
								class="shape"
								x={n.x - n.w / 2}
								y={n.y - n.h / 2}
								width={n.w}
								height={n.h}
								rx={leafLike ? 4 : n.h / 2}
							/>
							<text class="label" x={n.x} y={n.sub ? n.y - 7 : n.y}>
								{leafLike ? leafLabel(n) : n.label}
							</text>
							{#if n.sub}
								<text class="sub" x={n.x} y={n.y + 10}>{n.sub}</text>
							{/if}
						</g>
					{/if}
				{/each}
			</g>
		</svg>
	</div>
</div>

<style>
	.tree-diagram {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.scroller {
		overflow: auto;
		min-height: 60px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		overscroll-behavior-x: contain;
	}
	.scroller:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	svg {
		display: block;
		margin: 0 auto;
	}
	.zoombar {
		align-self: flex-end;
		display: flex;
		gap: 1px;
		padding: 1px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}

	.edge {
		stroke: var(--edge);
		stroke-width: 1.4;
	}
	.edge.pending {
		stroke-dasharray: 4 3;
	}
	.edge.on-path {
		stroke: var(--active);
		stroke-width: 3;
	}
	.edge.on-path.done {
		stroke: var(--accept);
	}
	.edge.removed {
		stroke: var(--dead);
		stroke-dasharray: 3 3;
	}
	.edge-label rect {
		fill: var(--surface);
		stroke: var(--border);
		stroke-width: 1;
	}
	.edge-label text {
		font-family: var(--font-sans);
		font-size: 12px;
		fill: var(--text-2);
		text-anchor: middle;
		dominant-baseline: central;
	}
	.edge-label.on-path rect {
		stroke: var(--active);
	}
	.edge-label.on-path text {
		fill: var(--text);
		font-weight: 600;
	}
	.edge-label.removed {
		opacity: 0.45;
	}

	.node .shape {
		fill: var(--node-fill);
		stroke: var(--node-stroke);
		stroke-width: 1.4;
	}
	.node.internal .shape {
		fill: var(--info-soft);
		stroke: var(--info);
	}
	.node.leaf .shape {
		fill: var(--c-soft, var(--surface-2));
		stroke: var(--c, var(--node-stroke));
		stroke-width: 1.6;
	}
	.node.pending .shape {
		fill: var(--surface);
		stroke: var(--text-3);
		stroke-dasharray: 4 3;
	}
	.node.pruned .shape {
		stroke-dasharray: 5 2;
		stroke-width: 2;
	}
	.node .label {
		font-family: var(--font-sans);
		font-size: 13px;
		font-weight: 600;
		fill: var(--text);
		text-anchor: middle;
		dominant-baseline: central;
	}
	.node .sub {
		font-family: var(--font-sans);
		font-size: 11px;
		fill: var(--text-2);
		text-anchor: middle;
		dominant-baseline: central;
	}
	.node.on-path .shape {
		stroke: var(--active);
		stroke-width: 2.6;
	}
	.node.on-path.done.leaf .shape {
		stroke: var(--accept);
	}
	.node .ring {
		fill: none;
		stroke: var(--active);
		stroke-width: 2.5;
	}
	.node.removed {
		opacity: 0.4;
	}
	.node.clickable {
		cursor: pointer;
	}
	.node.clickable:focus {
		outline: none;
	}
	.node.clickable:focus-visible .shape {
		stroke: var(--focus);
		stroke-width: 3;
	}
	.node.clickable:hover .shape {
		stroke-width: 2.4;
	}
</style>
