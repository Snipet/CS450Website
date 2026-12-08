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
		networkLayout,
		type Assignment,
		type ConstraintStatus,
		type Csp,
		type Domains,
		type PmArc,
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
			const shown =
				a !== undefined ? [] : [...domains[i], ...gone.filter((x) => !domains[i].includes(x))];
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

	const isArc = (v: number, c: number) => arc?.variable === v && arc.constraint === c;
	const isAdded = (v: number, c: number) =>
		added.some((a) => a.variable === v && a.constraint === c);
</script>

<svg
	class="network"
	viewBox="{view.x} {view.y} {view.w} {view.h}"
	style="max-height: {maxHeight}px; max-width: {Math.round(
		view.w * 1.25
	)}px; aspect-ratio: {view.w} / {view.h}"
	role="img"
	aria-label={label}
>
	{#each csp.constraints as c (c.id)}
		{@const q = layout.constraints[c.id]}
		{#if q}
			{#each c.scope as v (v)}
				{@const b = boundary(v, q)}
				<line
					class={['link', { current: isArc(v, c.id), added: isAdded(v, c.id) }]}
					x1={b.x}
					y1={b.y}
					x2={q.x}
					y2={q.y}
				/>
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

<style>
	.network {
		display: block;
		width: 100%;
		height: auto;
		margin: 0 auto;
	}
	.link {
		stroke: var(--edge);
		stroke-width: 1.5;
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
