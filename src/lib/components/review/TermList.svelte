<!--
@component
Terms with their meanings and the slides they come from, one row per term
(stacked on narrow screens). An optional heading names the group.
-->
<script lang="ts">
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import RichText from '$lib/components/ui/RichText.svelte';
	import type { DeckId } from '$lib/lectures';
	import type { Term } from './types';

	interface Props {
		terms: readonly Term[];
		heading?: string;
		/** The card's main deck: citations to it show only the slides. */
		mainDeck?: DeckId | null;
	}

	let { terms, heading, mainDeck = null }: Props = $props();
</script>

{#if heading}<h4 class="sub">{heading}</h4>{/if}
<dl class="terms">
	{#each terms as t (t.term)}
		<div class="term">
			<dt><RichText text={t.term} /></dt>
			<dd>
				<RichText text={t.meaning} />
				{#if t.cite}<CitationTag cite={t.cite} quiet slideOnly={t.cite.deck === mainDeck} />{/if}
			</dd>
		</div>
	{/each}
</dl>

<style>
	.sub {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-family: var(--font-sans);
		font-size: var(--text-sm);
		font-weight: 600;
		letter-spacing: 0.01em;
	}
	.terms {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
	}
	.term {
		display: grid;
		grid-template-columns: minmax(9rem, 14rem) minmax(0, 1fr);
		gap: var(--space-1) var(--space-4);
		padding-top: var(--space-2);
		border-top: 1px solid var(--border);
	}
	dt {
		font-weight: 600;
	}
	dd {
		max-width: 60ch;
		margin: 0;
		color: var(--text-2);
		line-height: 1.5;
	}
	@media (max-width: 640px) {
		.term {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
