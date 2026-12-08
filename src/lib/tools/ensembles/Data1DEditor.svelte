<!--
@component
The 1-D data editor (an x row and a y row, src/lib/theory/trees/stumps.ts)
with highlighting, diagnostics, and a short reference of the format.
-->
<script lang="ts">
	import CodeEditor from '$lib/components/ui/CodeEditor.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import { MAX_POINTS_1D, highlightData1D } from '$lib/theory/trees';

	interface Props {
		text: string;
		diagnostics: readonly Diagnostic[];
		/** Whether the text is the slides' data. */
		slide: boolean;
		oninput: (text: string) => void;
		onreset: () => void;
	}

	let { text, diagnostics, slide, oninput, onreset }: Props = $props();
</script>

<div class="editor">
	<CodeEditor
		label="Data (x and y)"
		value={text}
		language="data-1d"
		highlight={highlightData1D}
		{diagnostics}
		minRows={3}
		maxRows={6}
		oninput={(v) => oninput(v)}
	/>
	<p class="format">
		<code>x:</code> the predictor values; <code>y:</code> the target of each, 1 or -1;
		<code>#</code> starts a comment. At most {MAX_POINTS_1D} instances.
	</p>
	{#if !slide}
		<Button size="sm" variant="ghost" onclick={onreset}>
			{#snippet icon()}<Icon name="reset" />{/snippet}
			Use the slides’ data
		</Button>
	{/if}
</div>

<style>
	.editor {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
	}
	.editor > :global(:first-child) {
		align-self: stretch;
	}
	.format {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-xs);
		line-height: 1.5;
	}
	code {
		font-family: var(--font-mono);
	}
</style>
