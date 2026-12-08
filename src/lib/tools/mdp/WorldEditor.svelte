<!--
@component
The grid text editor (one line per row from the top) with highlighting, diagnostics and a
short format reference.
-->
<script lang="ts">
	import CodeEditor from '$lib/components/ui/CodeEditor.svelte';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import { MAX_COLUMNS, MAX_ROWS, highlightGridWorld } from '$lib/theory/rl';

	interface Props {
		text: string;
		diagnostics: readonly Diagnostic[];
		oninput: (text: string) => void;
	}

	let { text, diagnostics, oninput }: Props = $props();

	const FORMAT: [string, string][] = [
		['.', 'an open square'],
		['#', 'a wall'],
		['S', 'the start (an open square)'],
		['+1  -1  10', 'an exit and its value'],
		['one line per row', `from the top; at most ${MAX_COLUMNS} × ${MAX_ROWS}`]
	];
</script>

<div class="world-editor">
	<CodeEditor
		label="Grid text"
		value={text}
		language="grid"
		highlight={highlightGridWorld}
		{diagnostics}
		minRows={3}
		maxRows={MAX_ROWS + 1}
		wrap={false}
		oninput={(v) => oninput(v)}
	/>
	<dl class="format">
		{#each FORMAT as [code, what] (code)}
			<div class="row">
				<dt><code>{code}</code></dt>
				<dd>{what}</dd>
			</div>
		{/each}
	</dl>
</div>

<style>
	.world-editor {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.format {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		gap: 2px var(--space-4);
		margin: 0;
		font-size: var(--text-xs);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--space-2);
	}
	dt code {
		white-space: pre;
	}
	dd {
		margin: 0;
		color: var(--text-2);
	}
</style>
