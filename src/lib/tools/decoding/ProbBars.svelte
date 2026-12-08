<!--
@component
A compact list of tokens with probability bars (2 decimals), largest first
as given. The top token can be emphasized.
-->
<script lang="ts">
	import { fixed } from '$lib/theory/llm';

	interface Props {
		items: readonly { token: string; p: number }[];
		/** Accessible name of the list. */
		label: string;
		/** Token to emphasize. */
		emphasis?: string | null;
	}

	let { items, label, emphasis = null }: Props = $props();
	const max = $derived(Math.max(1e-9, ...items.map((i) => i.p)));
</script>

<ul class="bars" aria-label={label}>
	{#each items as item (item.token)}
		<li class={{ em: item.token === emphasis }}>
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
		overflow: hidden;
		font-family: var(--font-mono);
		font-variant-ligatures: none;
		text-overflow: ellipsis;
		white-space: nowrap;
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
	.em .bar {
		background: var(--accent);
	}
	.em .token {
		font-weight: 700;
	}
	.p {
		font-variant-numeric: tabular-nums;
		text-align: right;
	}
</style>
