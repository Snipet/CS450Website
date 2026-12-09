<script lang="ts">
	import { decks, formatCitation, type Citation } from '$lib/lectures';
	import Icon from './Icon.svelte';

	interface Props {
		cite: Citation;
		size?: 'sm' | 'md';
		/** Plain small text that wraps with the sentence it follows, instead of a pill. */
		quiet?: boolean;
		/**
		 * Show only "slide 12" (the full reference stays in the accessible text):
		 * for a card or table that names its deck once.
		 */
		slideOnly?: boolean;
	}

	let { cite, size = 'sm', quiet = false, slideOnly = false }: Props = $props();

	const text = $derived(formatCitation(cite));
	// When space runs out the deck title is shortened; the slide part always shows.
	const title = $derived(decks[cite.deck].title);
	const where = $derived(text.slice(title.length));
	const short = $derived(slideOnly && where !== '');
</script>

<span class={['cite', size, { quiet }]} title="Lecture: {decks[cite.deck].topic}">
	<Icon name="book" size={quiet ? 12 : size === 'sm' ? 13 : 15} />
	{#if short}
		<span class="visually-hidden">Lecture reference: {title},</span>
		<span class="text"><span class="where">{where.replace(/^ · /, '')}</span></span>
	{:else}
		<span class="visually-hidden">Lecture reference:</span>
		<span class="text"
			><span class="title">{title}</span>{#if where}<span class="where">{where}</span>{/if}</span
		>
	{/if}
</span>

<style>
	.cite {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		max-width: 100%;
		padding: 1px 8px 1px 6px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--surface);
		color: var(--text-3);
		line-height: 1.5;
		white-space: nowrap;
		vertical-align: middle;
	}
	.sm {
		font-size: var(--text-xs);
	}
	.md {
		font-size: var(--text-sm);
		padding: 2px 10px 2px 8px;
	}
	.text {
		display: inline-flex;
		min-width: 0;
	}
	.title {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.where {
		flex: none;
		white-space: pre;
	}
	/* Plain small text after a sentence. It wraps like text instead of cutting the deck title. */
	.quiet {
		gap: 4px;
		padding: 0;
		border: 0;
		background: none;
		font-size: var(--text-xs);
		line-height: inherit;
		white-space: normal;
		align-items: baseline;
		vertical-align: baseline;
	}
	.quiet :global(svg) {
		flex: none;
		align-self: center;
		opacity: 0.8;
	}
	.quiet .text {
		display: inline;
	}
	.quiet .title {
		overflow: visible;
	}
</style>
