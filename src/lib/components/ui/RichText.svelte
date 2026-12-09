<!--
@component
Text with its inline markup rendered (rich-text.ts): `**bold**`, `` `code` ``,
`X_{i}` subscripts and `e^{z}` superscripts. Renders inline, with no wrapper
element. For an attribute or an SVG label, use `plainText()` instead.
-->
<script lang="ts">
	import { parseRich, parseScripts, textOf, type RichNode } from './rich-text';

	/** Formulas up to this many characters stay on one line; longer ones wrap. */
	const SHORT_CODE = 28;

	interface Props {
		text: string;
		/** Read only sub- and superscripts (for preformatted text, where `*` and backticks are literal). */
		scripts?: boolean;
	}

	let { text, scripts = false }: Props = $props();

	const nodes = $derived(scripts ? parseScripts(text) : parseRich(text));
</script>

<!-- Kept on one line: whitespace between these tags would show up inside words.
     Each script starts with a hidden separator, so the text read aloud or copied
     keeps "0.25^10" apart from "0.2510". -->
<!-- prettier-ignore -->
{#snippet render(list: RichNode[])}{#each list as node, i (i)}{#if node.kind === 'text'}{node.text}{:else if node.kind === 'strong'}<strong>{@render render(node.children)}</strong>{:else if node.kind === 'code'}<code class={{ short: textOf(node.children).length <= SHORT_CODE }}>{@render render(node.children)}</code>{:else if node.kind === 'sub'}<sub><span class="visually-hidden"> </span>{@render render(node.children)}</sub>{:else}<sup><span class="visually-hidden">^</span>{@render render(node.children)}</sup>{/if}{/each}{/snippet}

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
		/* A formula that wraps keeps its chip border on each line. */
		-webkit-box-decoration-break: clone;
		box-decoration-break: clone;
	}
	/* Short formulas never break in the middle. */
	code.short {
		white-space: nowrap;
	}
	/* Scripts inside scripts or chips stay legible. */
	:is(sub, sup) :is(sub, sup),
	code :is(sub, sup) {
		font-size: 0.85em;
	}
	strong {
		font-weight: 650;
	}
</style>
