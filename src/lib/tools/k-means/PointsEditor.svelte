<!--
@component
The points text editor of the clustering tools (src/lib/theory/clustering/
text.ts) with highlighting and diagnostics, and a short reference of the
format. `centroids` and `matrix` add the lines only some tools read.
-->
<script lang="ts">
	import CodeEditor from '$lib/components/ui/CodeEditor.svelte';
	import { highlightPointsText } from '$lib/theory/clustering';
	import type { Diagnostic } from '$lib/theory/diagnostics';

	interface Props {
		text: string;
		diagnostics: readonly Diagnostic[];
		oninput: (text: string) => void;
		/** The format accepts centroid: lines (k-means). */
		centroids?: boolean;
		/** The format accepts a matrix: block (hierarchical clustering). */
		matrix?: boolean;
		maxPoints: number;
		label?: string;
	}

	let {
		text,
		diagnostics,
		oninput,
		centroids = false,
		matrix = false,
		maxPoints,
		label = 'Points'
	}: Props = $props();

	const FORMAT = $derived(
		[
			['A: 1.91 5.99', 'a named point: name, colon, x and y'],
			['1.91, 5.99', 'an unnamed point; commas and (parentheses) are optional'],
			centroids
				? ['centroid: 2 5', 'an initial centroid (manual initialization), one line each']
				: null,
			['x-axis: Age (years)', 'axis names for the plot (also y-axis:)'],
			matrix
				? [
						'matrix:',
						'then one row of distances per point (p1: 0 0.24 …), full rows or a lower triangle'
					]
				: null,
			['# comment', 'to the end of the line']
		].filter((x): x is string[] => x !== null)
	);
</script>

<div class="points-editor">
	<CodeEditor
		{label}
		value={text}
		language="points"
		highlight={highlightPointsText}
		{diagnostics}
		minRows={5}
		maxRows={14}
		oninput={(v) => oninput(v)}
	/>
	<div class="format">
		<h3 class="format-title">Format</h3>
		<dl>
			{#each FORMAT as [code, what] (code)}
				<div class="row">
					<dt><code>{code}</code></dt>
					<dd>{what}</dd>
				</div>
			{/each}
		</dl>
		<p class="limits">At most {maxPoints.toLocaleString('en-US')} points.</p>
	</div>
</div>

<style>
	.points-editor {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.format-title {
		margin: 0 0 var(--space-1);
		color: var(--text-3);
		font-family: var(--font-sans);
		font-size: var(--text-xs);
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	dl {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 4px var(--space-4);
		margin: 0;
		font-size: var(--text-xs);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--space-2);
		min-width: 0;
	}
	dt code {
		font-size: 0.95em;
		white-space: nowrap;
	}
	dd {
		margin: 0;
		color: var(--text-2);
	}
	.limits {
		margin: var(--space-2) 0 0;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
</style>
