<!--
@component
The tree text editor (src/lib/theory/trees/tree-text.ts) with highlighting,
diagnostics, and a short reference of the format.
-->
<script lang="ts">
	import CodeEditor from '$lib/components/ui/CodeEditor.svelte';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import {
		type Attribute,
		MAX_TREE_DEPTH,
		MAX_TREE_LINES,
		highlightTreeText
	} from '$lib/theory/trees';
	import TextFormat from './TextFormat.svelte';

	interface Props {
		text: string;
		diagnostics: readonly Diagnostic[];
		classes: readonly string[];
		/** The data's attributes: a categorical branch such as ">60" is then shown as a value. */
		attributes?: readonly Attribute[];
		oninput: (text: string) => void;
	}

	let { text, diagnostics, classes, attributes = [], oninput }: Props = $props();

	const highlight = $derived((t: string) => highlightTreeText(t, classes, attributes));

	const FORMAT: (readonly [string, string])[] = [
		['Outlook?', 'the root: an attribute followed by ?'],
		[
			'  Sunny: Humidity?',
			'a branch, indented below its node: condition, then the node it leads to'
		],
		['    High: No', 'a leaf: a class'],
		['  Single, Divorced: No', 'several values on one branch'],
		['  <= 97.5K: Yes', 'a threshold on a numeric attribute (<, <=, >, >=)'],
		['  No: Yes', 'No/Yes branches also match F/T and false/true values'],
		['# comment', 'to the end of the line']
	];
</script>

<div class="tree-editor">
	<CodeEditor
		label="Tree text"
		value={text}
		language="tree-text"
		{highlight}
		{diagnostics}
		minRows={6}
		maxRows={20}
		oninput={(v) => oninput(v)}
	/>
	<TextFormat
		rows={FORMAT}
		limits="Branches are tried in order. At most {MAX_TREE_LINES} nodes and {MAX_TREE_DEPTH} levels."
	/>
</div>

<style>
	.tree-editor {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
</style>
