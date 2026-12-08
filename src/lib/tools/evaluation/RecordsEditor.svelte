<!--
@component
The records text editor (one test record per line: actual class, then
predicted class) with highlighting, diagnostics, and a short format reference.
-->
<script lang="ts">
	import CodeEditor from '$lib/components/ui/CodeEditor.svelte';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import { MAX_RECORDS, MAX_RECORD_CLASSES, highlightRecords } from '$lib/theory/learning';

	interface Props {
		text: string;
		diagnostics: readonly Diagnostic[];
		oninput: (text: string) => void;
	}

	let { text, diagnostics, oninput }: Props = $props();

	const FORMAT: [string, string][] = [
		['Yes No', 'a record: its actual class, then the class the model predicted'],
		['Human: Yes No', 'the same with a name before the colon'],
		['classes: Yes, No', 'the class order (optional, first line); the first is Class = 1'],
		['"not spam"', 'quotes for class names with spaces'],
		['# a note', 'a comment']
	];
</script>

<div class="records-editor">
	<CodeEditor
		label="Test records"
		value={text}
		language="records"
		highlight={highlightRecords}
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
		<p class="limits">At most {MAX_RECORDS} records and {MAX_RECORD_CLASSES} classes.</p>
	</div>
</div>

<style>
	.records-editor {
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
		grid-template-columns: minmax(0, 12rem) minmax(0, 1fr);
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
