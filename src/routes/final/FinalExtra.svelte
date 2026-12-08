<!--
@component
An item's extra content on the final review page: a glossary, a comparison
table, or a worked computation or pseudocode from the slides.
-->
<script lang="ts">
	import CodeBlock from '$lib/components/review/CodeBlock.svelte';
	import ReviewTable from '$lib/components/review/ReviewTable.svelte';
	import TermList from '$lib/components/review/TermList.svelte';
	import type { FinalItem } from './sheet';

	interface Props {
		item: FinalItem;
	}

	let { item }: Props = $props();
</script>

{#if item.terms?.length}<TermList terms={item.terms} />{/if}
{#if item.table}
	<ReviewTable caption={item.table.caption} columns={item.table.columns} rows={item.table.rows} />
{/if}
{#if item.code}
	<h4 class="sub">{item.code.label}</h4>
	<CodeBlock code={item.code.text} label={item.code.label} />
{/if}

<style>
	.sub {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-family: var(--font-sans);
		font-size: var(--text-sm);
		font-weight: 600;
		letter-spacing: 0.01em;
	}
</style>
