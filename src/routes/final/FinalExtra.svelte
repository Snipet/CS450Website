<!--
@component
An item's extra content on the final review page, each part folded until
opened: a glossary, a comparison table, and a worked computation or
pseudocode from the slides.
-->
<script lang="ts">
	import CodeBlock from '$lib/components/review/CodeBlock.svelte';
	import Fold from '$lib/components/review/Fold.svelte';
	import ReviewTable from '$lib/components/review/ReviewTable.svelte';
	import RichText from '$lib/components/ui/RichText.svelte';
	import TermList from '$lib/components/review/TermList.svelte';
	import { cardDeck } from '$lib/components/review/citations';
	import type { FinalItem } from './sheet';

	interface Props {
		item: FinalItem;
	}

	let { item }: Props = $props();

	const termCount = (n: number) => `${n} ${n === 1 ? 'term' : 'terms'}`;
	/** The deck the card names under its heading. */
	const deck = $derived(cardDeck(item));
</script>

{#if item.terms?.length}
	<Fold label="Glossary" count={termCount(item.terms.length)}>
		<TermList terms={item.terms} mainDeck={deck} />
	</Fold>
{/if}
{#if item.table}
	<Fold label={item.table.caption ?? 'Table'} count={item.table.caption ? 'table' : undefined}>
		<ReviewTable
			caption={item.table.caption}
			columns={item.table.columns}
			rows={item.table.rows}
			mainDeck={deck}
		/>
		{#if item.table.note}<p class="note"><RichText text={item.table.note} /></p>{/if}
	</Fold>
{/if}
{#if item.code}
	<Fold label={item.code.label} count={item.code.kind ?? 'example'}>
		<CodeBlock code={item.code.text} label={item.code.label} scripts />
		{#if item.code.note}<p class="note"><RichText text={item.code.note} /></p>{/if}
	</Fold>
{/if}

<style>
	.note {
		max-width: 68ch;
		margin: 0;
		color: var(--text-3);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
</style>
