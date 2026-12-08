<!--
@component
The tree algorithm's linear order as drawn on Constraint Satisfaction
Problems, slides 44–46: the variables in a row, an arrow from each parent to
its child (curved over the nodes between them), and each variable's values
underneath: crossed when removed, circled when chosen.
-->
<script lang="ts">
	import { formatValue } from '$lib/theory/csp';
	import { displayName, textWidth, valueTone } from '$lib/tools/csp/view';
	import type { LinearNode } from './view';

	interface Props {
		nodes: readonly LinearNode[];
		/** Positions (parent, child) of the arc being checked. */
		arc: [number, number] | null;
		label: string;
	}

	let { nodes, arc, label }: Props = $props();

	const uid = $props.id();
	const R = 20;
	const ROW = 26;
	const colW = $derived(
		Math.max(
			64,
			...nodes.flatMap((n) =>
				n.values.map((v) =>
					valueTone(v.value) !== null ? 0 : textWidth(formatValue(v.value), 12, true) + 24
				)
			)
		)
	);
	const top = 70;
	const height = $derived(
		top + R + 16 + Math.max(1, ...nodes.map((n) => n.values.length)) * ROW + 8
	);
	const width = $derived(nodes.length * colW);
	const cx = (i: number) => i * colW + colW / 2;

	function arcPath(a: number, b: number): string {
		const x1 = cx(a) + (b > a ? R : -R) * 0.9;
		const x2 = cx(b) + (b > a ? -R : R) * 0.9;
		if (Math.abs(b - a) === 1) return `M${x1},${top} L${x2},${top}`;
		const lift = 24 + 10 * Math.abs(b - a);
		return `M${cx(a)},${top - R} Q${(cx(a) + cx(b)) / 2},${top - R - lift} ${cx(b)},${top - R - 2}`;
	}
</script>

<div class="linear">
	<svg
		viewBox="0 0 {width} {height}"
		style="min-width: {Math.min(width, 520)}px"
		role="img"
		aria-label={label}
	>
		<defs>
			<marker
				id="{uid}-h"
				viewBox="0 0 10 10"
				refX="9"
				refY="5"
				markerWidth="6"
				markerHeight="6"
				orient="auto"
			>
				<path d="M0,0 L10,5 L0,10 z" class="head" />
			</marker>
			<marker
				id="{uid}-a"
				viewBox="0 0 10 10"
				refX="9"
				refY="5"
				markerWidth="6"
				markerHeight="6"
				orient="auto"
			>
				<path d="M0,0 L10,5 L0,10 z" class="head active" />
			</marker>
		</defs>
		{#each nodes as n (n.variable)}
			{#if n.parent !== null}
				{@const on = arc !== null && arc[0] === n.parent && arc[1] === n.position}
				<path
					class={['arc', { on }]}
					d={arcPath(n.parent, n.position)}
					marker-end="url(#{uid}-{on ? 'a' : 'h'})"
				/>
			{/if}
		{/each}
		{#each nodes as n (n.variable)}
			{@const x = cx(n.position)}
			<g class={['node', { current: n.current }]}>
				<circle cx={x} cy={top} r={R} />
				<text class="name" {x} y={top + 5}>{displayName(n.name)}</text>
				{#each n.values as v, k (v.value)}
					{@const y = top + R + 16 + k * ROW}
					{@const tone = valueTone(v.value)}
					{#if tone !== null}
						<rect
							x={x - 8}
							{y}
							width="16"
							height="16"
							rx="2"
							style="fill: var(--tok-{tone})"
							class:gone={v.removed}
						/>
					{:else}
						<text class={['val', { gone: v.removed }]} {x} y={y + 13}>{formatValue(v.value)}</text>
					{/if}
					{#if v.chosen}
						<ellipse
							class="chosen"
							cx={x}
							cy={y + 8}
							rx={tone !== null
								? 15
								: Math.max(15, textWidth(formatValue(v.value), 12, true) / 2 + 8)}
							ry="13"
						/>
					{/if}
					{#if v.removed}
						<line class="cross" x1={x - 11} y1={y - 3} x2={x + 11} y2={y + 19} />
						<line class="cross" x1={x - 11} y1={y + 19} x2={x + 11} y2={y - 3} />
					{/if}
				{/each}
			</g>
		{/each}
	</svg>
</div>

<style>
	.linear {
		overflow-x: auto;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.arc {
		fill: none;
		stroke: var(--edge);
		stroke-width: 1.8;
	}
	.arc.on {
		stroke: var(--active);
		stroke-width: 3.5;
	}
	.head {
		fill: var(--edge);
	}
	.head.active {
		fill: var(--active);
	}
	.node circle {
		fill: var(--node-fill);
		stroke: var(--node-stroke);
		stroke-width: 1.6;
	}
	.node.current circle {
		stroke: var(--active);
		stroke-width: 3.5;
	}
	.name {
		fill: var(--text);
		font-size: 16px;
		font-weight: 600;
		text-anchor: middle;
	}
	.val {
		fill: var(--text);
		font-family: var(--font-mono);
		font-size: 12px;
		text-anchor: middle;
	}
	.val.gone {
		fill: var(--text-3);
	}
	rect.gone {
		opacity: 0.4;
	}
	.chosen {
		fill: none;
		stroke: var(--accept);
		stroke-width: 2.5;
	}
	.cross {
		stroke: var(--reject);
		stroke-width: 2.5;
		stroke-linecap: round;
	}
</style>
