<!--
@component
The probability tree (tree.ts): hypothesis first, then evidence. The leaves
with the evidence are outlined (they add up to P(e)); the hypothesis-and-
evidence leaf is filled (the posterior's numerator). Wide trees scroll
inside their box.
-->
<script lang="ts">
	import { BOX_H, type TreeScene } from './tree';

	interface Props {
		scene: TreeScene;
		ariaLabel: string;
	}

	let { scene, ariaLabel }: Props = $props();
</script>

<div class="scroll">
	<svg
		viewBox="0 0 {scene.width} {scene.height}"
		style:min-width="{Math.min(scene.width, 520)}px"
		style:max-width="{scene.width}px"
		role="img"
		aria-label={ariaLabel}
	>
		{#each scene.edges as e (e.to)}
			<path d={e.path} class="edge" />
			<text class="edge-label" x={e.lx} y={e.ly} text-anchor="middle">{e.label}</text>
		{/each}
		{#each scene.boxes as b (b.id)}
			<g class="box" class:evidence={b.evidence} class:numerator={b.numerator}>
				<rect x={b.x} y={b.y - BOX_H / 2} width={b.w} height={BOX_H} rx="6" />
				<text x={b.x + 10} y={b.y + 4.5} class="label">{b.label}</text>
				{#if b.value}
					<text x={b.x + b.w - 10} y={b.y + 4.5} class="value" text-anchor="end">{b.value}</text>
				{/if}
			</g>
		{/each}
	</svg>
</div>

<style>
	.scroll {
		overflow-x: auto;
		max-width: 100%;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		font-family: var(--font-sans);
		font-size: 13px;
	}
	.edge {
		fill: none;
		stroke: var(--edge);
		stroke-width: 1.5;
	}
	.edge-label {
		fill: var(--text-2);
		font-size: 12px;
	}
	.box rect {
		fill: var(--node-fill);
		stroke: var(--node-stroke);
		stroke-width: 1.2;
	}
	.box.evidence rect {
		stroke: var(--accent);
		stroke-width: 2.2;
	}
	.box.numerator rect {
		fill: var(--accept-soft);
		stroke: var(--accept);
	}
	.label {
		fill: var(--text);
	}
	.value {
		fill: var(--text);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
</style>
