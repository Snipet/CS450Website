<!--
@component
A schematic map of Australia's seven regions (Constraint Satisfaction
Problems, slide 4), each filled with its assigned color. Adjacent regions
with the same color are outlined in red with a dashed line between their
labels. With `onselect` the regions are buttons (click, Enter or Space).
-->
<script lang="ts">
	import { AUSTRALIA_MAP, formatValue, type Value } from '$lib/theory/csp';
	import { valueTone } from './view';

	interface Props {
		/** Values by region name (WA, NT, …). */
		values: Readonly<Record<string, Value | undefined>>;
		/** Pairs of adjacent regions whose constraint is violated. */
		violated?: readonly (readonly [string, string])[];
		/** Region being assigned (drawn with the active outline). */
		current?: string | null;
		/** Makes the regions buttons. */
		onselect?: (name: string) => void;
		/** Accessible name of the drawing. */
		label: string;
		/** Width in px of the largest drawing (default: fill the container). */
		maxWidth?: number;
	}

	let { values, violated = [], current = null, onselect, label, maxWidth }: Props = $props();

	const map = AUSTRALIA_MAP;
	const bad = $derived(new Set(violated.flat()));
	const labelOf = (name: string) => map.regions.find((r) => r.name === name)!.label;

	function keydown(e: KeyboardEvent, name: string) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			onselect?.(name);
		}
	}

	function regionText(name: string, title: string): string {
		const v = values[name];
		const state = v === undefined ? 'unassigned' : formatValue(v);
		const conflict = bad.has(name) ? ', violates a constraint' : '';
		return `${title} (${name}): ${state}${conflict}`;
	}
</script>

<svg
	class="map"
	viewBox="-6 -6 {map.width + 12} {map.height + 12}"
	role="group"
	aria-label={label}
	style={maxWidth ? `max-width: ${maxWidth}px` : undefined}
>
	{#each map.regions as r (r.name)}
		{@const v = values[r.name]}
		{@const tone = valueTone(v)}
		{@const fill =
			v === undefined
				? 'var(--surface-2)'
				: tone !== null
					? `var(--tok-${tone})`
					: 'var(--surface-3)'}
		{#if onselect}
			<g
				class={[
					'region',
					{ bad: bad.has(r.name), current: current === r.name, filled: tone !== null }
				]}
				role="button"
				tabindex="0"
				aria-label="{regionText(r.name, r.title)}. Change the value."
				onclick={() => onselect?.(r.name)}
				onkeydown={(e) => keydown(e, r.name)}
			>
				<path d={r.path} style="fill: {fill}" />
				<text x={r.label.x} y={r.label.y} class="name">{r.name}</text>
				{#if v !== undefined && tone === null}
					<text x={r.label.x} y={r.label.y + 14} class="value">{formatValue(v)}</text>
				{/if}
			</g>
		{:else}
			<g
				class={[
					'region',
					{ bad: bad.has(r.name), current: current === r.name, filled: tone !== null }
				]}
				role="img"
				aria-label={regionText(r.name, r.title)}
			>
				<path d={r.path} style="fill: {fill}" />
				<text x={r.label.x} y={r.label.y} class="name">{r.name}</text>
				{#if v !== undefined && tone === null}
					<text x={r.label.x} y={r.label.y + 14} class="value">{formatValue(v)}</text>
				{/if}
			</g>
		{/if}
	{/each}
	{#each violated as [a, b] (a + b)}
		{@const p = labelOf(a)}
		{@const q = labelOf(b)}
		<line class="conflict" x1={p.x} y1={p.y - 4} x2={q.x} y2={q.y - 4} aria-hidden="true" />
	{/each}
</svg>

<style>
	.map {
		display: block;
		width: 100%;
		height: auto;
		margin: 0 auto;
	}
	.region path {
		stroke: var(--node-stroke);
		stroke-width: 1.2;
		stroke-linejoin: round;
		transition: fill var(--duration) var(--ease);
	}
	.region[role='button'] {
		cursor: pointer;
	}
	.region[role='button']:hover path {
		stroke-width: 2.2;
	}
	.region:focus {
		outline: none;
	}
	.region:focus-visible path {
		stroke: var(--focus);
		stroke-width: 3.5;
	}
	.region.current path {
		stroke: var(--active);
		stroke-width: 3.5;
	}
	.region.bad path {
		stroke: var(--reject);
		stroke-width: 3;
		stroke-dasharray: 6 3;
	}
	.name {
		fill: var(--text);
		font-size: 13px;
		font-weight: 700;
		text-anchor: middle;
		pointer-events: none;
	}
	.filled .name {
		fill: var(--accent-contrast);
	}
	.value {
		fill: var(--text);
		font-family: var(--font-mono);
		font-size: 11px;
		text-anchor: middle;
		pointer-events: none;
	}
	.conflict {
		stroke: var(--reject);
		stroke-width: 2.5;
		stroke-dasharray: 5 3;
		pointer-events: none;
	}
</style>
