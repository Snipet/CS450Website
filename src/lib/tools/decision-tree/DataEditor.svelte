<!--
@component
The data table editor (src/lib/theory/trees/text.ts) with highlighting,
diagnostics, and a short reference of the format.
-->
<script lang="ts">
	import CodeEditor from '$lib/components/ui/CodeEditor.svelte';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import {
		MAX_ATTRIBUTES,
		MAX_CLASSES,
		MAX_ROWS,
		MAX_VALUES,
		highlightDataset
	} from '$lib/theory/trees';
	import TextFormat from './TextFormat.svelte';

	interface Props {
		text: string;
		diagnostics: readonly Diagnostic[];
		oninput: (text: string) => void;
	}

	let { text, diagnostics, oninput }: Props = $props();

	const FORMAT: (readonly [string, string])[] = [
		['Outlook, Wind, Play?', 'the header: column names; the last column is the class'],
		['Sunny, Weak, No', 'one example per line, one cell per column'],
		['125K', 'a column of numbers (with one unit) is numeric: split at thresholds'],
		['classes: Yes, No', 'class order: ties go to the first'],
		['id: Tid', 'a column of row names'],
		['order: Wind, Outlook', 'attribute order for the gain table and ties'],
		['test:  validation:', 'start the test or validation records'],
		['Sunny, Weak, ?', 'a test record whose class is unknown'],
		['class: Play?', 'the class column, when it is not the last'],
		['categorical: Code', 'treat a column of numbers as categorical'],
		['# comment', 'to the end of the line; tabs or | also separate cells']
	];
</script>

<div class="data-editor">
	<CodeEditor
		label="Data table"
		value={text}
		language="data-table"
		highlight={highlightDataset}
		{diagnostics}
		wrap={false}
		minRows={8}
		maxRows={20}
		oninput={(v) => oninput(v)}
	/>
	<TextFormat
		rows={FORMAT}
		limits="At most {MAX_ROWS} examples, {MAX_ATTRIBUTES} attributes, {MAX_VALUES} values per attribute, {MAX_CLASSES} classes."
	/>
</div>

<style>
	.data-editor {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
</style>
