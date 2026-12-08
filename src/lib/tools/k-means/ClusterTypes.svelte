<!--
@component
Small drawings of the three types of clusters of Clustering slides 13–15
(well-separated, center-based, contiguous) with the slides' captions. The
points are made up (cluster-types.ts).
-->
<script lang="ts">
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import { clusterTypeFigures } from './cluster-types';
	import { clusterColor, clusterShape, crossPath, markerPath } from './plot';

	const figures = clusterTypeFigures();
	const W = 200;
	const H = 92;
	const sx = (x: number) => 8 + (x / 9.6) * (W - 16);
	const sy = (y: number) => H - 6 - (y / 4.4) * (H - 12);
</script>

<div class="types">
	{#each figures as f (f.id)}
		<figure>
			<svg viewBox="0 0 {W} {H}" role="img" aria-label="{f.title} clusters: {f.caption}">
				{#each f.points as p, i (i)}
					<path
						d={markerPath(clusterShape(p.cluster), sx(p.x), sy(p.y), 2.6)}
						style="fill: {clusterColor(p.cluster)}"
					/>
				{/each}
				{#each f.centers as c, i (i)}
					<path class="center" d={crossPath(sx(c.x), sy(c.y), 6)} />
				{/each}
			</svg>
			<figcaption>
				<strong>{f.title}.</strong>
				{f.caption}
				<CitationTag cite={{ deck: 'clustering', slide: f.slide }} />
			</figcaption>
		</figure>
	{/each}
</div>
<p class="note">Drawn from made-up points.</p>

<style>
	.types {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
		gap: var(--space-4);
	}
	figure {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}
	.center {
		stroke: var(--text);
		stroke-width: 2;
		stroke-linecap: round;
	}
	figcaption {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	figcaption strong {
		color: var(--text);
	}
	.note {
		margin: var(--space-2) 0 0;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
</style>
