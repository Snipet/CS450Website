<!--
@component
A constraint network (CSPs and Arc Consistency, slides 9–10): an oval node
for each variable with its domain, a rectangular node for each constraint,
and an arc from each variable to each constraint on it. The arc ⟨X, c⟩ being
processed is drawn heavy, arcs just added to the to-do list dashed, removed
values struck out, and constraints colored by an assignment's status.
-->
<script lang="ts">
	import {
		formatValue,
		linkBend,
		linkPoint,
		networkLayout,
		type Assignment,
		type ConstraintStatus,
		type Csp,
		type Domains,
		type PmArc,
		type Point,
		type Value
	} from '$lib/theory/csp';
	import { displayName, textWidth } from './view';

	interface Props {
		csp: Csp;
		domains: Domains;
		/** Draw unary constraints (slide 10 leaves them out once applied). */
		unary?: boolean;
		values?: Assignment;
		removed?: readonly (readonly Value[] | undefined)[];
		arc?: PmArc | null;
		added?: readonly PmArc[];
		status?: readonly ConstraintStatus[] | null;
		label: string;
		maxHeight?: number;
	}

	let {
		csp,
		domains,
		unary = true,
		values = [],
		removed = [],
		arc = null,
		added = [],
		status = null,
		label,
		maxHeight = 520
	}: Props = $props();

	const NAME = 15;
	const VAL = 13;
	const LINE = 16;
	const MAX_LINE = 26;
	const MAX_LINES = 3;

	interface Oval {
		lines: { value: Value; gone: boolean; last: boolean }[][];
		more: number;
		w: number;
		h: number;
	}

	const ovals = $derived.by((): Oval[] =>
		csp.variables.map((v, i) => {
			const a = values[i];
			const gone = removed[i] ?? [];
			// Kept and struck-out values in the domain's own order.
			const listed = [...v.domain, ...domains[i].filter((x) => !v.domain.includes(x))];
			const shown =
				a !== undefined ? [] : listed.filter((x) => domains[i].includes(x) || gone.includes(x));
			const lines: Oval['lines'] = [[]];
			let len = 1;
			shown.forEach((value, k) => {
				const t = formatValue(value).length + 1;
				if (len + t > MAX_LINE && lines[lines.length - 1].length) {
					lines.push([]);
					len = 0;
				}
				lines[lines.length - 1].push({
					value,
					gone: gone.includes(value),
					last: k === shown.length - 1
				});
				len += t;
			});
			let more = 0;
			if (lines.length > MAX_LINES) {
				more = lines.slice(MAX_LINES).reduce((s, l) => s + l.length, 0);
				lines.length = MAX_LINES;
			}
			const widest = Math.max(
				textWidth(displayName(v.name), NAME),
				...lines.map((l) =>
					textWidth(`{${l.map((x) => formatValue(x.value)).join(',')}}`, VAL, true)
				),
				a !== undefined ? textWidth(`= ${formatValue(a)}`, VAL, true) : 0,
				more ? textWidth(`… ${more} more}`, VAL, true) : 0
			);
			const rows = a !== undefined ? 1 : lines.length + (more ? 1 : 0);
			return { lines, more, w: widest + 34, h: 28 + rows * LINE };
		})
	);

	const rects = $derived(
		csp.constraints.map((c) => {
			const w = textWidth(c.label, 14) + 18;
			return { w, h: 30 };
		})
	);
	/** Room between two variables for an oval each and a constraint node between them. */
	const spacing = $derived(
		Math.max(
			170,
			Math.max(...ovals.map((o) => o.w), 0) +
				Math.max(
					0,
					...csp.constraints.filter((c) => c.scope.length === 2).map((c) => rects[c.id].w)
				) *
					0.8 +
				20
		)
	);
	const layout = $derived(networkLayout(csp, { unary, spacing }));

	/** Larger networks keep straight links (finding bends checks every node). */
	const MAX_BENT_NODES = 60;
	/**
	 * A control point per link ⟨X, c⟩ (key "X:c") whose straight line would run
	 * through another node: the link is drawn as a curve around it, as slide
	 * 10 curves its outer arcs.
	 */
	const bends = $derived.by(() => {
		const out: Record<string, Point> = {};
		if (csp.variables.length + csp.constraints.length > MAX_BENT_NODES) return out;
		const ovalBoxes = layout.variables.map((p, i) => ({
			x: p.x,
			y: p.y,
			w: ovals[i].w * 0.85,
			h: ovals[i].h * 0.85
		}));
		const rectBoxes = layout.constraints.map((q, i) =>
			q ? { x: q.x, y: q.y, w: rects[i].w, h: rects[i].h } : null
		);
		const n = Math.max(1, layout.variables.length);
		const center = {
			x: layout.variables.reduce((s, p) => s + p.x, 0) / n,
			y: layout.variables.reduce((s, p) => s + p.y, 0) / n
		};
		for (const c of csp.constraints) {
			const q = layout.constraints[c.id];
			if (!q) continue;
			for (const v of c.scope) {
				const others = [
					...ovalBoxes.filter((_, i) => i !== v),
					...rectBoxes.filter((b, i): b is NonNullable<typeof b> => b !== null && i !== c.id)
				];
				const bend = linkBend(layout.variables[v], q, others, center);
				if (bend) out[`${v}:${c.id}`] = bend;
			}
		}
		return out;
	});

	const view = $derived.by(() => {
		let x0 = Infinity;
		let y0 = Infinity;
		let x1 = -Infinity;
		let y1 = -Infinity;
		const grow = (x: number, y: number, w: number, h: number) => {
			x0 = Math.min(x0, x - w / 2);
			x1 = Math.max(x1, x + w / 2);
			y0 = Math.min(y0, y - h / 2);
			y1 = Math.max(y1, y + h / 2);
		};
		layout.variables.forEach((p, i) => grow(p.x, p.y, ovals[i].w, ovals[i].h));
		layout.constraints.forEach((p, i) => p && grow(p.x, p.y, rects[i].w, rects[i].h));
		for (const [key, c] of Object.entries(bends)) {
			const [v, id] = key.split(':').map(Number);
			const q = layout.constraints[id];
			if (q) {
				const mid = linkPoint(layout.variables[v], q, c, 0.5);
				grow(mid.x, mid.y, 8, 8);
			}
		}
		if (!Number.isFinite(x0)) return { x: 0, y: 0, w: 100, h: 60 };
		return { x: x0 - 10, y: y0 - 10, w: x1 - x0 + 20, h: y1 - y0 + 20 };
	});

	/** Where the line from variable i toward point q leaves i's oval. */
	function boundary(i: number, q: { x: number; y: number }) {
		const p = layout.variables[i];
		const dx = q.x - p.x;
		const dy = q.y - p.y;
		const rx = ovals[i].w / 2;
		const ry = ovals[i].h / 2;
		const t = 1 / Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) || 1);
		return { x: p.x + dx * t, y: p.y + dy * t };
	}

	/**
	 * On narrow screens the drawing keeps at least MIN_SCALE of its size, so
	 * its text stays readable, and the box scrolls sideways instead…
	 */
	const MIN_SCALE = 0.7;
	let boxWidth = $state(0);
	/** …but never needs more than this width, so a desktop panel shows it whole. */
	const MAX_MIN_WIDTH = 600;
	const minWidth = $derived(Math.round(Math.min(view.w * MIN_SCALE, MAX_MIN_WIDTH)));
	const scrolls = $derived(boxWidth > 0 && minWidth > boxWidth + 1);

	const isArc = (v: number, c: number) => arc?.variable === v && arc.constraint === c;
	const isAdded = (v: number, c: number) =>
		added.some((a) => a.variable === v && a.constraint === c);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	class="scroller"
	bind:clientWidth={boxWidth}
	role={scrolls ? 'region' : undefined}
	aria-label={scrolls ? 'Constraint network (scrolls sideways)' : undefined}
	tabindex={scrolls ? 0 : undefined}
>
	<svg
		class="network"
		viewBox="{view.x} {view.y} {view.w} {view.h}"
		style="max-height: {Math.max(
			maxHeight,
			minWidth * (view.h / view.w)
		)}px; max-width: {Math.round(
			view.w * 1.25
		)}px; min-width: {minWidth}px; aspect-ratio: {view.w} / {view.h}"
		role="img"
		aria-label={label}
	>
		{#each csp.constraints as c (c.id)}
			{@const q = layout.constraints[c.id]}
			{#if q}
				{#each c.scope as v (v)}
					{@const bend = bends[`${v}:${c.id}`]}
					{@const b = boundary(v, bend ?? q)}
					{#if bend}
						<path
							class={['link', { current: isArc(v, c.id), added: isAdded(v, c.id) }]}
							d="M{b.x},{b.y} Q{bend.x},{bend.y} {q.x},{q.y}"
						/>
					{:else}
						<line
							class={['link', { current: isArc(v, c.id), added: isAdded(v, c.id) }]}
							x1={b.x}
							y1={b.y}
							x2={q.x}
							y2={q.y}
						/>
					{/if}
				{/each}
			{/if}
		{/each}
		{#each csp.constraints as c (c.id)}
			{@const q = layout.constraints[c.id]}
			{#if q}
				{@const r = rects[c.id]}
				<g
					class={[
						'constraint',
						{
							current: arc?.constraint === c.id,
							violated: status?.[c.id] === 'violated',
							satisfied: status?.[c.id] === 'satisfied'
						}
					]}
				>
					<rect x={q.x - r.w / 2} y={q.y - r.h / 2} width={r.w} height={r.h} />
					<text x={q.x} y={q.y + 5}>{c.label}</text>
				</g>
			{/if}
		{/each}
		{#each csp.variables as v, i (v.name)}
			{@const p = layout.variables[i]}
			{@const o = ovals[i]}
			{@const a = values[i]}
			{@const top = p.y - o.h / 2 + 20}
			<g
				class={[
					'variable',
					{
						current: arc?.variable === i,
						empty: a === undefined && domains[i].length === 0,
						assigned: a !== undefined
					}
				]}
			>
				<ellipse cx={p.x} cy={p.y} rx={o.w / 2} ry={o.h / 2} />
				<text class="name" x={p.x} y={top}>{displayName(v.name)}</text>
				{#if a !== undefined}
					<text class="dom value" x={p.x} y={top + LINE + 2}>= {formatValue(a)}</text>
				{:else if domains[i].length === 0 && !removed[i]?.length}
					<text class="dom emptyset" x={p.x} y={top + LINE + 2}>{'{}'}</text>
				{:else}
					{#each o.lines as line, k (k)}
						<text class="dom" x={p.x} y={top + LINE * (k + 1) + 2}
							>{k === 0 ? '{' : ''}{#each line as x, j (x.value)}<tspan class:gone={x.gone}
									>{formatValue(x.value)}</tspan
								>{j < line.length - 1 || (!x.last && !(k === o.lines.length - 1 && !o.more))
									? ','
									: ''}{/each}{k === o.lines.length - 1 && !o.more ? '}' : ''}</text
						>
					{/each}
					{#if o.more}
						<text class="dom" x={p.x} y={top + LINE * (o.lines.length + 1) + 2}
							>… {o.more} more&#125;</text
						>
					{/if}
				{/if}
			</g>
		{/each}
	</svg>
</div>

<style>
	.scroller {
		overflow-x: auto;
		max-width: 100%;
	}
	.scroller:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.network {
		display: block;
		width: 100%;
		height: auto;
		margin: 0 auto;
	}
	.link {
		stroke: var(--edge);
		stroke-width: 1.5;
		fill: none;
	}
	.link.added {
		stroke: var(--info);
		stroke-width: 2.5;
		stroke-dasharray: 6 4;
	}
	.link.current {
		stroke: var(--active);
		stroke-width: 5;
		stroke-dasharray: none;
	}
	.constraint rect {
		fill: var(--node-fill);
		stroke: var(--node-stroke);
		stroke-width: 1.5;
	}
	.constraint text {
		fill: var(--text);
		font-family: var(--font-serif);
		font-size: 15px;
		font-style: italic;
		text-anchor: middle;
	}
	.constraint.current rect {
		stroke: var(--active);
		stroke-width: 3.5;
	}
	.constraint.violated rect {
		fill: var(--reject-soft);
		stroke: var(--reject);
		stroke-width: 2.5;
	}
	.constraint.satisfied rect {
		stroke: var(--accept);
		stroke-width: 2;
	}
	.variable ellipse {
		fill: var(--node-fill);
		stroke: var(--node-stroke);
		stroke-width: 1.5;
	}
	.variable.current ellipse {
		stroke: var(--active);
		stroke-width: 4;
	}
	.variable.empty ellipse {
		fill: var(--reject-soft);
		stroke: var(--reject);
		stroke-width: 3;
	}
	.variable.assigned ellipse {
		fill: var(--surface-2);
	}
	.name {
		fill: var(--text);
		font-family: var(--font-serif);
		font-size: 16px;
		font-style: italic;
		font-weight: 600;
		text-anchor: middle;
	}
	.dom {
		fill: var(--text-2);
		font-family: var(--font-mono);
		font-size: 13px;
		text-anchor: middle;
	}
	.dom.value {
		fill: var(--text);
		font-weight: 700;
	}
	.dom.emptyset {
		fill: var(--reject);
		font-weight: 700;
	}
	.gone {
		fill: var(--reject);
		text-decoration: line-through;
	}
</style>
