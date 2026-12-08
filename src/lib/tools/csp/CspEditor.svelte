<!--
@component
The CSP text editor (src/lib/theory/csp/text.ts) with highlighting,
diagnostics, and a short reference of the format.
-->
<script lang="ts">
	import CodeEditor from '$lib/components/ui/CodeEditor.svelte';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import {
		MAX_CONSTRAINTS,
		MAX_DOMAIN_SIZE,
		MAX_VARIABLES,
		highlightCspText
	} from '$lib/theory/csp';

	interface Props {
		text: string;
		diagnostics: readonly Diagnostic[];
		oninput: (text: string) => void;
		label?: string;
		minRows?: number;
		maxRows?: number;
	}

	let {
		text,
		diagnostics,
		oninput,
		label = 'CSP text',
		minRows = 8,
		maxRows = 18
	}: Props = $props();

	const FORMAT: [string, string][] = [
		['A, B, C in {1, 2, 3, 4}', 'variables and their domain (also A B in 1..4, ∈)'],
		['WA, NT in {red, green, blue}', 'values are whole numbers or words'],
		['B != 3', 'a unary constraint'],
		['A != B', 'binary: =, != (≠), <, <= (≤), >, >= (≥)'],
		['(C < D) ∧ (A = D)', 'several constraints on a line (∧, & or ;)'],
		['O + O = R + 10 * X1', 'arithmetic: +, −, *, |…| on numbers'],
		['alldiff(T, W, O)', 'every pair of the variables different'],
		[
			'queens(Q1, Q2, Q3)',
			'non-threatening(Qi, Qj) for every pair: Qi is the column of the queen in row i'
		],
		['(WA, NT) in {(red, green), …}', 'the allowed combinations'],
		['1A[3] = 2D[1]', 'letters of word values (from 1); len(1A) = 3'],
		['# comment', 'to the end of the line']
	];
</script>

<div class="csp-editor">
	<CodeEditor
		{label}
		value={text}
		language="csp"
		highlight={highlightCspText}
		{diagnostics}
		{minRows}
		{maxRows}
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
			At most {MAX_VARIABLES} variables, {MAX_DOMAIN_SIZE} values per domain, and {MAX_CONSTRAINTS.toLocaleString(
				'en-US'
			)} constraints.
		</p>
	</div>
</div>

<style>
	.csp-editor {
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
	@media (min-width: 900px) {
		dl {
			grid-template-columns: repeat(2, minmax(0, 1fr));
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
