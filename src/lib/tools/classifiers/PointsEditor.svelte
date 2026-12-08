<!--
@component
The points text editor (one training example per line, `x y class`) with
highlighting, diagnostics, and a short format reference.
-->
<script lang="ts">
	import CodeEditor from '$lib/components/ui/CodeEditor.svelte';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import { MAX_CLASSES, MAX_POINTS, highlightPoints } from '$lib/theory/learning';

	interface Props {
		text: string;
		diagnostics: readonly Diagnostic[];
		oninput: (text: string) => void;
	}

	let { text, diagnostics, oninput }: Props = $props();

	const FORMAT: [string, string][] = [
		['44 36 "class 1"', 'a training example: x1, x2, then its class'],
		['S1: 44 36 "class 1"', 'the same with a name'],
		['classes: red, green, blue', 'the class order (optional, before the points)'],
		['"Nuclear explosions"', 'quotes for names with spaces'],
		['# a note', 'a comment']
	];
</script>

<div class="points-editor">
	<CodeEditor
		label="Training data"
		value={text}
		language="points"
		highlight={highlightPoints}
		{diagnostics}
		minRows={8}
		maxRows={16}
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
		<p class="limits">
			Spaces or commas between the fields. At most {MAX_POINTS} points and {MAX_CLASSES} classes.
		</p>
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
		margin: 0 0 var(--space-2);
		font-size: var(--text-sm);
		font-weight: 600;
		color: var(--text-2);
	}
	dl {
		display: grid;
		gap: var(--space-1);
		margin: 0;
	}
	.row {
		display: grid;
		grid-template-columns: minmax(0, 15rem) minmax(0, 1fr);
		gap: var(--space-3);
		font-size: var(--text-sm);
	}
	@media (max-width: 560px) {
		.row {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
	}
	dt code {
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		overflow-wrap: anywhere;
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
