<!--
@component
A generated map of grid-cell regions (the ordering drill's other map), drawn
like the Australia map: each region filled with its assigned color, its
name at its most central cell, and borders between regions.
-->
<script lang="ts">
	import { formatValue, type Value } from '$lib/theory/csp';
	import { valueTone } from '$lib/tools/csp/view';
	import { gridMapBorders, type GridMap } from './ordering-drill';

	interface Props {
		map: GridMap;
		/** Values by region index. */
		values: readonly (Value | undefined)[];
		/** Region drawn with the active outline. */
		current?: number | null;
		/** Accessible name of the drawing. */
		label: string;
	}

	let { map, values, current = null, label }: Props = $props();

	const CELL = 56;
	const borders = $derived(gridMapBorders(map));
	const fills = $derived(
		map.names.map((_, r) => {
			const v = values[r];
			const tone = valueTone(v);
			return v === undefined
				? 'var(--surface-2)'
				: tone !== null
					? `var(--tok-${tone})`
					: 'var(--surface-3)';
		})
	);

	function regionText(r: number): string {
		const v = values[r];
		return `${map.names[r]}: ${v === undefined ? 'unassigned' : formatValue(v)}`;
	}

	/** The sides of region r's cells on its outline (for the current-region ring), in cell units. */
	const outline = $derived.by(() => {
		if (current === null) return '';
		const { columns, rows, cells } = map;
		const at = (c: number, r: number) =>
			c < 0 || r < 0 || c >= columns || r >= rows ? -1 : cells[r * columns + c];
		const parts: string[] = [];
		for (let r = 0; r < rows; r++)
			for (let c = 0; c < columns; c++) {
				if (at(c, r) !== current) continue;
				if (at(c, r - 1) !== current) parts.push(`M${c},${r}H${c + 1}`);
				if (at(c + 1, r) !== current) parts.push(`M${c + 1},${r}V${r + 1}`);
				if (at(c, r + 1) !== current) parts.push(`M${c},${r + 1}H${c + 1}`);
				if (at(c - 1, r) !== current) parts.push(`M${c},${r}V${r + 1}`);
			}
		return parts.join('');
	});
</script>

<svg
	class="map"
	viewBox="-4 -4 {map.columns * CELL + 8} {map.rows * CELL + 8}"
	role="group"
	aria-label={label}
>
	<g transform="scale({CELL})">
		{#each map.cells as r, i (i)}
			<rect
				x={i % map.columns}
				y={Math.floor(i / map.columns)}
				width="1.02"
				height="1.02"
				style="fill: {fills[r]}"
			/>
		{/each}
		<path class="inner" d={borders.inner} />
		<path class="outer" d={borders.outer} />
		{#if outline}<path class="current" d={outline} />{/if}
	</g>
	{#each map.names as name, r (name)}
		{@const p = map.labels[r]}
		{@const filled = valueTone(values[r]) !== null}
		<g role="img" aria-label={regionText(r)}>
			<text class={['name', { filled }]} x={p.x * CELL} y={p.y * CELL + 5}>{name}</text>
		</g>
	{/each}
</svg>

<style>
	.map {
		display: block;
		width: 100%;
		max-width: 420px;
		height: auto;
		margin: 0 auto;
	}
	rect {
		stroke: none;
	}
	path {
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
	}
	.inner {
		stroke: var(--node-stroke);
		stroke-width: 1.6;
	}
	.outer {
		stroke: var(--node-stroke);
		stroke-width: 2;
	}
	.current {
		stroke: var(--active);
		stroke-width: 4;
	}
	.name {
		fill: var(--text);
		font-size: 15px;
		font-weight: 700;
		text-anchor: middle;
		pointer-events: none;
	}
	.name.filled {
		fill: var(--accent-contrast);
	}
</style>
