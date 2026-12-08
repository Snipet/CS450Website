<!--
@component
The joint table text editor (src/lib/theory/probability/joint-text.ts) with
highlighting, diagnostics and a short reference of the format.
-->
<script lang="ts">
	import CodeEditor from '$lib/components/ui/CodeEditor.svelte';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import { MAX_ROWS, MAX_VALUES, MAX_VARIABLES, highlightJointText } from '$lib/theory/probability';

	interface Props {
		text: string;
		diagnostics: readonly Diagnostic[];
		oninput: (text: string) => void;
	}

	let { text, diagnostics, oninput }: Props = $props();

	const FORMAT: [string, string][] = [
		['Cavity  Toothache  P', 'header: the variable names; the P column is optional'],
		['false   true       0.1', 'one atomic event per line: a value per variable, then P'],
		['.05  1/36  5%', 'probabilities as decimals, fractions or percentages'],
		['A, B, P', 'commas may separate the columns'],
		['# comment', 'to the end of the line']
	];
</script>

<div class="table-editor">
	<CodeEditor
		label="Joint table text"
		value={text}
		language="joint-table"
		highlight={highlightJointText}
		{diagnostics}
		minRows={6}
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
			At most {MAX_VARIABLES} variables, {MAX_VALUES} values each and {MAX_ROWS} atomic events. The probabilities
			must sum to 1; atomic events left out count as 0.
		</p>
	</div>
</div>

<style>
	.table-editor {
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
		gap: 2px var(--space-4);
		margin: 0;
		font-size: var(--text-xs);
	}
	@media (min-width: 560px) {
		dl {
			grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
		}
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
