<!--
@component
The next-token distribution editor (src/lib/theory/llm/distribution-text.ts)
with highlighting, diagnostics, and a short reference of the format.
-->
<script lang="ts">
	import CodeEditor from '$lib/components/ui/CodeEditor.svelte';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import {
		MAX_SCORE,
		MAX_TOKENS,
		highlightDistribution,
		type DistributionKind
	} from '$lib/theory/llm';

	interface Props {
		text: string;
		kind: DistributionKind;
		diagnostics: readonly Diagnostic[];
		oninput: (text: string) => void;
	}

	let { text, kind, diagnostics, oninput }: Props = $props();
</script>

<div class="editor">
	<CodeEditor
		label={kind === 'scores' ? 'Scores' : 'Probabilities'}
		value={text}
		language="distribution"
		highlight={highlightDistribution}
		{diagnostics}
		minRows={4}
		maxRows={13}
		oninput={(v) => oninput(v)}
	/>
	<p class="format">
		One token and one number per line, e.g. <code>mat 0.40</code>; <code>#</code> starts a comment.
		{#if kind === 'scores'}
			Scores are numbers from −{MAX_SCORE} to {MAX_SCORE}; the softmax turns them into
			probabilities.
		{:else}
			Probabilities from 0 to 1; if they do not add up to 1, each is divided by their sum.
		{/if}
		At most {MAX_TOKENS} tokens.
	</p>
</div>

<style>
	.editor {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	.format {
		margin: 0;
		color: var(--text-3);
		font-size: var(--text-xs);
		line-height: 1.5;
	}
</style>
