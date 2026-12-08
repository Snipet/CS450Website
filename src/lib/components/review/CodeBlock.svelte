<!--
@component
Preformatted text for a review item: code, pseudocode, or a worked trace.
-->
<script lang="ts">
	interface Props {
		code: string;
		/** Accessible name of the block. */
		label?: string;
	}

	let { code, label }: Props = $props();
</script>

<pre class="code" aria-label={label}>{code}</pre>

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
</style>
