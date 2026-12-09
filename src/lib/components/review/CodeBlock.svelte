<!--
@component
Preformatted text for a review item: code, pseudocode, or a worked trace.
With `scripts`, the text may write sub- and superscripts as in rich-text.ts.
-->
<script lang="ts">
	import RichText from '$lib/components/ui/RichText.svelte';

	interface Props {
		code: string;
		/** Accessible name of the block. */
		label?: string;
		/** Render `_{…}` and `^{…}` as sub- and superscripts (not for program code). */
		scripts?: boolean;
	}

	let { code, label, scripts = false }: Props = $props();
</script>

<!-- prettier-ignore -->
<pre class="code" aria-label={label}>{#if scripts}<RichText text={code} scripts />{:else}{code}{/if}</pre>

<style>
	.code {
		margin: 0;
		padding: var(--space-3) var(--space-4);
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-variant-ligatures: none;
		line-height: 1.55;
	}
	/* Full-size sub- and superscripts keep the columns of a worked computation aligned. */
	.code :global(sub),
	.code :global(sup) {
		font-size: 1em;
	}
</style>
