<!--
@component
A compact list of words with weight bars (2 decimals), as slide 16's chart.
(The decoding tool has its own copy: tools do not import each other's
folders.)
-->
<script lang="ts">
	import { fixed } from '$lib/theory/llm';

	interface Props {
		items: readonly { token: string; p: number }[];
		label: string;
	}

	let { items, label }: Props = $props();
	const max = $derived(Math.max(1e-9, ...items.map((i) => i.p)));
</script>

<ul class="bars" aria-label={label}>
	{#each items as item (item.token)}
		<li>
			<span class="token">{item.token}</span>
			<span class="track" aria-hidden="true"
				><span class="bar" style="width: {(item.p / max) * 100}%"></span></span
			>
			<span class="p">{fixed(item.p, 2)}</span>
		</li>
	{/each}
</ul>

<style>
	.bars {
		display: grid;
		grid-template-columns: auto minmax(3rem, 1fr) auto;
		gap: 4px var(--space-2);
		align-items: center;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	li {
		display: contents;
	}
	.token {
		font-family: var(--font-mono);
		font-variant-ligatures: none;
	}
	.track {
		height: 12px;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
	}
	.bar {
		display: block;
		height: 100%;
		border-radius: var(--radius-sm);
		background: var(--info);
	}
	.p {
		font-variant-numeric: tabular-nums;
		text-align: right;
	}
</style>
