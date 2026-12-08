<!--
@component
A constraint graph (Constraint Satisfaction Problems, slides 42–48): a node
per variable, an edge between variables that share a constraint. Nodes can
show their domains as chips (slide 42), their assigned value as a fill, and
the arc being checked as an arrow X → Y (slides 34–40).
-->
<script lang="ts">
	import {
		constraintGraphEdges,
		formatValue,
		graphLayout,
		type Assignment,
		type Csp,
		type Domains,
		type Value
	} from '$lib/theory/csp';
	import { displayName, textWidth, valueTone } from './view';

	interface Props {
		csp: Csp;
		/** Domains to show inside the nodes (none: names only). */
		domains?: Domains | null;
		/** Assigned values by variable index. */
		values?: Assignment;
		/** Values to strike out, by variable index. */
		removed?: readonly (readonly Value[] | undefined)[];
		/** The arc being checked, X → Y. */
		arc?: readonly [number, number] | null;
		/** Pairs of variables (i < j) whose constraint is violated. */
		violated?: readonly (readonly [number, number])[];
		/** Variable being assigned or revised. */
		current?: number | null;
		/** Variable whose domain is empty. */
		emptied?: number | null;
		/** Cutset variables: filled, their edges dashed (slide 48). */
		cutset?: readonly number[];
		/** Accessible description. */
		label: string;
		/** Largest height in px (default 420). */
		maxHeight?: number;
	}

	let {
		csp,
		domains = null,
		values = [],
		removed = [],
		arc = null,
		violated = [],
		current = null,
		emptied = null,
		cutset = [],
		label,
		maxHeight = 420
	}: Props = $props();

	const uid = $props.id();
	const NAME_SIZE = 14;
	const CHIP = 12;
	const GAP = 3;

	interface NodeBox {
		w: number;
		h: number;
		chips: { value: Value; x: number; tone: number | null; w: number }[];
	}

	const boxes = $derived.by((): NodeBox[] =>
		csp.variables.map((v, i) => {
			const shown: Value[] = [];
			if (domains) {
				const a = values[i];
				if (a !== undefined) shown.push(a);
				else
					shown.push(...domains[i], ...(removed[i] ?? []).filter((x) => !domains[i].includes(x)));
			}
			let x = 0;
			const chips = shown.map((value) => {
				const tone = valueTone(value);
				const w =
					tone !== null ? CHIP : Math.max(CHIP, textWidth(formatValue(value), 11, true) + 6);
				const c = { value, x, tone, w };
				x += w + GAP;
				return c;
			});
			const chipsW = Math.max(0, x - GAP);
			const nameW = textWidth(displayName(v.name), NAME_SIZE);
			const w = Math.max(nameW, chipsW, 18) + 26;
			const h = domains ? 50 : 34;
			return { w, h, chips: chips.map((c) => ({ ...c, x: c.x - chipsW / 2 })) };
		})
	);

	const spacing = $derived(Math.max(110, Math.max(...boxes.map((b) => b.w), 0) * 1.25 + 24));
	const pos = $derived(graphLayout(csp, spacing));
	const edges = $derived(constraintGraphEdges(csp));
	const bad = $derived(new Set(violated.map(([a, b]) => `${Math.min(a, b)},${Math.max(a, b)}`)));

	const view = $derived.by(() => {
		let x0 = Infinity;
		let y0 = Infinity;
		let x1 = -Infinity;
		let y1 = -Infinity;
		pos.forEach((p, i) => {
			const b = boxes[i];
			x0 = Math.min(x0, p.x - b.w / 2 - 8);
			x1 = Math.max(x1, p.x + b.w / 2 + 8);
			y0 = Math.min(y0, p.y - b.h / 2 - 8);
			y1 = Math.max(y1, p.y + b.h / 2 + 8);
		});
		if (!Number.isFinite(x0)) return { x: 0, y: 0, w: 100, h: 60 };
		return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
	});

	/** Point where the segment from the center of `i` toward `j` leaves i's ellipse. */
	function boundary(i: number, j: number, pad = 0) {
		const p = pos[i];
		const q = pos[j];
		const dx = q.x - p.x;
		const dy = q.y - p.y;
		const rx = boxes[i].w / 2 + pad;
		const ry = boxes[i].h / 2 + pad;
		const t = 1 / Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) || 1);
		return { x: p.x + dx * t, y: p.y + dy * t };
	}

	const arrow = $derived(
		arc ? { from: boundary(arc[0], arc[1]), to: boundary(arc[1], arc[0], 3) } : null
	);
</script>

<svg
	class="graph"
	viewBox="{view.x} {view.y} {view.w} {view.h}"
	style="max-height: {maxHeight}px; max-width: {Math.round(
		view.w * 1.25
	)}px; aspect-ratio: {view.w} / {view.h}"
	role="img"
	aria-label={label}
>
	<defs>
		<marker
			id="{uid}-head"
			viewBox="0 0 10 10"
			refX="9"
			refY="5"
			markerWidth="7"
			markerHeight="7"
			orient="auto-start-reverse"
		>
			<path d="M0,0 L10,5 L0,10 z" class="head" />
		</marker>
	</defs>
	{#each edges as [a, b] (a + ',' + b)}
		<line
			class={['edge', { bad: bad.has(`${a},${b}`), cut: cutset.includes(a) || cutset.includes(b) }]}
			x1={pos[a].x}
			y1={pos[a].y}
			x2={pos[b].x}
			y2={pos[b].y}
		/>
	{/each}
	{#if arrow}
		<line
			class="arc"
			x1={arrow.from.x}
			y1={arrow.from.y}
			x2={arrow.to.x}
			y2={arrow.to.y}
			marker-end="url(#{uid}-head)"
		/>
	{/if}
	{#each csp.variables as v, i (v.name)}
		{@const p = pos[i]}
		{@const b = boxes[i]}
		{@const a = values[i]}
		{@const tone = domains ? null : valueTone(a)}
		<g
			class={[
				'node',
				{
					current: current === i,
					emptied:
						emptied === i || (domains !== null && domains[i].length === 0 && a === undefined),
					arcfrom: arc?.[0] === i,
					arcto: arc?.[1] === i,
					filled: tone !== null,
					cutset: cutset.includes(i)
				}
			]}
		>
			<ellipse
				cx={p.x}
				cy={p.y}
				rx={b.w / 2}
				ry={b.h / 2}
				style={tone !== null ? `fill: var(--tok-${tone})` : undefined}
			/>
			<text class="name" x={p.x} y={domains ? p.y - 6 : p.y + 5}>{displayName(v.name)}</text>
			{#if !domains && a !== undefined && tone === null}
				<text class="assigned" x={p.x} y={p.y + b.h / 2 + 14}>= {formatValue(a)}</text>
			{/if}
			{#if domains}
				{#if b.chips.length === 0}
					<text class="empty" x={p.x} y={p.y + 14}>∅</text>
				{/if}
				{#each b.chips as c (c.value)}
					{@const gone = (removed[i] ?? []).includes(c.value)}
					<g class={['chip', { gone, chosen: a !== undefined }]}>
						{#if c.tone !== null}
							<rect
								x={p.x + c.x}
								y={p.y + 3}
								width={c.w}
								height={CHIP}
								rx="2"
								style="fill: var(--tok-{c.tone})"
							/>
						{:else}
							<rect class="box" x={p.x + c.x} y={p.y + 2} width={c.w} height={CHIP + 2} rx="2" />
							<text class="val" x={p.x + c.x + c.w / 2} y={p.y + 13}>{formatValue(c.value)}</text>
						{/if}
						{#if gone}
							<line
								class="cross"
								x1={p.x + c.x - 1}
								y1={p.y + 2}
								x2={p.x + c.x + c.w + 1}
								y2={p.y + CHIP + 4}
							/>
							<line
								class="cross"
								x1={p.x + c.x - 1}
								y1={p.y + CHIP + 4}
								x2={p.x + c.x + c.w + 1}
								y2={p.y + 2}
							/>
						{/if}
					</g>
				{/each}
			{/if}
		</g>
	{/each}
</svg>

<style>
	.graph {
		display: block;
		width: 100%;
		height: auto;
		margin: 0 auto;
	}
	.edge {
		stroke: var(--edge);
		stroke-width: 1.6;
	}
	.edge.cut {
		stroke: var(--dead);
		stroke-dasharray: 3 4;
	}
	.edge.bad {
		stroke: var(--reject);
		stroke-width: 3;
		stroke-dasharray: 6 4;
	}
	.arc {
		stroke: var(--active);
		stroke-width: 4;
	}
	.head {
		fill: var(--active);
	}
	.node ellipse {
		fill: var(--node-fill);
		stroke: var(--node-stroke);
		stroke-width: 1.6;
	}
	.node.current ellipse,
	.node.arcfrom ellipse {
		stroke: var(--active);
		stroke-width: 3.5;
	}
	.node.arcto ellipse {
		stroke: var(--active);
		stroke-width: 2;
		stroke-dasharray: 4 3;
	}
	.node.cutset ellipse {
		fill: var(--tok-2-soft);
		stroke: var(--tok-2);
		stroke-width: 3;
	}
	.node.emptied ellipse {
		fill: var(--reject-soft);
		stroke: var(--reject);
		stroke-width: 3;
	}
	.name {
		fill: var(--text);
		font-size: 14px;
		font-weight: 600;
		text-anchor: middle;
	}
	.filled .name {
		fill: var(--accent-contrast);
	}
	.assigned {
		fill: var(--text-2);
		font-family: var(--font-mono);
		font-size: 12px;
		text-anchor: middle;
	}
	.box {
		fill: var(--surface-2);
		stroke: var(--border-strong);
		stroke-width: 1;
	}
	.chosen .box {
		fill: var(--surface-3);
		stroke: var(--text-2);
	}
	.val {
		fill: var(--text);
		font-family: var(--font-mono);
		font-size: 11px;
		text-anchor: middle;
	}
	.gone rect {
		opacity: 0.4;
	}
	.cross {
		stroke: var(--reject);
		stroke-width: 2.2;
		stroke-linecap: round;
	}
	.empty {
		fill: var(--reject);
		font-size: 15px;
		font-weight: 700;
		text-anchor: middle;
	}
</style>
