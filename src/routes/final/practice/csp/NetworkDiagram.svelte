<!--
@component
A constraint network as on CSPs and Arc Consistency, slides 9–10, drawn as
the arc-consistency tool's ConstraintNetwork draws it: an oval for each
variable with its domain, a rectangle for each constraint, and a line for
each arc ⟨X, c⟩. Removed values are struck out, an empty domain is filled
red, and one arc can be drawn heavy. The variables always sit on a circle
(`diagramLayout`), so a generated network stays compact.
-->
<script lang="ts">
	import { formatValue, type Csp, type Domains, type PmArc, type Value } from '$lib/theory/csp';
	import { displayName, textWidth } from '$lib/tools/csp/view';
	import { diagramLayout } from './arc-consistency-drill';

	interface Props {
		csp: Csp;
		domains: Domains;
		/** Values to show struck out, by variable index. */
		removed?: readonly (readonly Value[] | undefined)[];
		/** The arc drawn heavy. */
		arc?: PmArc | null;
		label: string;
		maxHeight?: number;
	}

	let { csp, domains, removed = [], arc = null, label, maxHeight = 380 }: Props = $props();

	const NAME = 16;
	const VAL = 13;

	const layout = $derived(diagramLayout(csp));
	const ovals = $derived(
		csp.variables.map((v, i) => {
			const gone = removed[i] ?? [];
			// In domain order, removed values struck out where they were.
			const shown = v.domain.filter((x) => domains[i].includes(x) || gone.includes(x));
			const text = `{${shown.map(formatValue).join(',')}}`;
			const w = Math.max(textWidth(displayName(v.name), NAME), textWidth(text, VAL, true)) + 34;
			return {
				shown: shown.map((value) => ({ value, gone: gone.includes(value) })),
				w,
				h: 46
			};
		})
	);
	const rects = $derived(csp.constraints.map((c) => ({ w: textWidth(c.label, 14) + 18, h: 30 })));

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
		return { x: x0 - 8, y: y0 - 8, w: x1 - x0 + 16, h: y1 - y0 + 16 };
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
</script>

<svg
	class="network"
	viewBox="{view.x} {view.y} {view.w} {view.h}"
	style="max-height: {maxHeight}px; max-width: {Math.round(
		view.w * 1.2
	)}px; aspect-ratio: {view.w} / {view.h}"
	role="img"
	aria-label={label}
>
	{#each csp.constraints as c (c.id)}
		{@const q = layout.constraints[c.id]}
		{#if q}
			{#each c.scope as v (v)}
				{@const b = boundary(v, q)}
				<line class={['link', { current: isArc(v, c.id) }]} x1={b.x} y1={b.y} x2={q.x} y2={q.y} />
			{/each}
		{/if}
	{/each}
	{#each csp.constraints as c (c.id)}
		{@const q = layout.constraints[c.id]}
		{#if q}
			{@const r = rects[c.id]}
			<g class={['constraint', { current: arc?.constraint === c.id }]}>
				<rect x={q.x - r.w / 2} y={q.y - r.h / 2} width={r.w} height={r.h} />
				<text x={q.x} y={q.y + 5}>{c.label}</text>
			</g>
		{/if}
	{/each}
	{#each csp.variables as v, i (v.name)}
		{@const p = layout.variables[i]}
		{@const o = ovals[i]}
		<g class={['variable', { current: arc?.variable === i, empty: domains[i].length === 0 }]}>
			<ellipse cx={p.x} cy={p.y} rx={o.w / 2} ry={o.h / 2} />
			<text class="name" x={p.x} y={p.y - 4}>{displayName(v.name)}</text>
			<text class="dom" x={p.x} y={p.y + 14}
				>&#123;{#each o.shown as x, j (x.value)}<tspan class:gone={x.gone}
						>{formatValue(x.value)}</tspan
					>{j < o.shown.length - 1 ? ',' : ''}{/each}&#125;</text
			>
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
	.link.current {
		stroke: var(--active);
		stroke-width: 5;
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
	.gone {
		fill: var(--reject);
		text-decoration: line-through;
	}
</style>
