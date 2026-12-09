<!--
@component
Text with its inline markup rendered (rich-text.ts): `**bold**`, `` `code` ``,
`X_{i}` subscripts and `e^{z}` superscripts. Renders inline, with no wrapper
element. For an attribute or an SVG label, use `plainText()` instead.
-->
<script lang="ts">
	import { parseRich, parseScripts, type RichNode } from './rich-text';

	interface Props {
		text: string;
		/** Read only sub- and superscripts (for preformatted text, where `*` and backticks are literal). */
		scripts?: boolean;
	}

	let { text, scripts = false }: Props = $props();

	const nodes = $derived(scripts ? parseScripts(text) : parseRich(text));
</script>

<!-- Kept on one line: whitespace between these tags would show up inside words. -->
<!-- prettier-ignore -->
{#snippet render(list: RichNode[])}{#each list as node, i (i)}{#if node.kind === 'text'}{node.text}{:else if node.kind === 'strong'}<strong>{@render render(node.children)}</strong>{:else if node.kind === 'code'}<code>{@render render(node.children)}</code>{:else if node.kind === 'sub'}<sub>{@render render(node.children)}</sub>{:else}<sup>{@render render(node.children)}</sup>{/if}{/each}{/snippet}

<!-- prettier-ignore -->
{@render render(nodes)}

<style>
	/* Sub- and superscripts that leave the line height alone. */
	sub,
	sup {
		position: relative;
		font-size: 0.75em;
		line-height: 0;
		vertical-align: baseline;
	}
	sub {
		bottom: -0.3em;
	}
	sup {
		top: -0.45em;
	}
	sub sub,
	sup sub {
		bottom: -0.25em;
	}
	code {
		font-size: 0.9em;
		white-space: normal;
		overflow-wrap: anywhere;
	}
	strong {
		font-weight: 650;
	}
</style>
