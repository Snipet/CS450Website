<script lang="ts">
	import { decks, formatCitation, type Citation } from '$lib/lectures';
	import Icon from './Icon.svelte';

	interface Props {
		cite: Citation;
		size?: 'sm' | 'md';
		/** Plain small text that wraps with the sentence it follows, instead of a pill. */
		quiet?: boolean;
	}

	let { cite, size = 'sm', quiet = false }: Props = $props();

	const text = $derived(formatCitation(cite));
	// When space runs out the deck title is shortened; the slide part always shows.
	const title = $derived(decks[cite.deck].title);
	const where = $derived(text.slice(title.length));
</script>

<span class={['cite', size, { quiet }]} title="Lecture: {decks[cite.deck].topic}">
	<Icon name="book" size={quiet ? 12 : size === 'sm' ? 13 : 15} />
	<span class="visually-hidden">Lecture reference:</span>
	<span class="text"
		><span class="title">{title}</span>{#if where}<span class="where">{where}</span>{/if}</span
	>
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
	/* One unbroken piece of small text: it sits on the sentence's last line or wraps whole. */
	.quiet {
		display: inline-flex;
		gap: 4px;
		padding: 0;
		border: 0;
		background: none;
		font-size: var(--text-xs);
		line-height: inherit;
		vertical-align: baseline;
	}
	.quiet :global(svg) {
		flex: none;
		opacity: 0.8;
	}
</style>
