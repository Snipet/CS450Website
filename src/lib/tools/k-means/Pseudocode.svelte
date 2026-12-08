<!--
@component
Numbered pseudocode as printed on a slide, with the current step's line
highlighted (k-means, slide 17; agglomerative clustering, slide 34).
-->
<script lang="ts">
	import type { CodeLineSpec } from './pseudocode';

	interface Props {
		title: string;
		lines: readonly CodeLineSpec[];
		current: number | null;
	}

	let { title, lines, current }: Props = $props();
</script>

<div class="code" role="group" aria-label="Pseudocode: {title}">
	{#each lines as l (l.n)}
		<div
			class={['line', { current: l.n === current }]}
			style="--indent: {l.indent}"
			aria-current={l.n === current ? 'step' : undefined}
		>
			<span class="n">{l.n}{l.n < 10 && lines.length >= 10 ? ' ' : ''}</span>
			<span class="text">{l.text}</span>
			{#if l.note}<span class="note">{l.note}</span>{/if}
			{#if l.n === current}<span class="visually-hidden"> (current step)</span>{/if}
		</div>
	{/each}
</div>

<style>
	.code {
		display: flex;
		flex-direction: column;
		gap: 1px;
		padding: var(--space-2) 0;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		line-height: 1.45;
		overflow-wrap: anywhere;
	}
	.line {
		display: grid;
		grid-template-columns: 2.2em minmax(0, 1fr);
		padding: 2px var(--space-3) 2px var(--space-2);
		border-left: 3px solid transparent;
		transition: background var(--duration) var(--ease);
	}
	.line.current {
		border-left-color: var(--active);
		background: var(--active-soft);
	}
	.n {
		color: var(--text-3);
		text-align: right;
		padding-right: 0.6em;
	}
	.text {
		padding-left: calc(var(--indent) * 1.5em);
		color: var(--text);
	}
	.note {
		grid-column: 2;
		padding-left: calc(var(--indent) * 1.5em);
		color: var(--text-3);
		font-family: var(--font-sans);
		font-size: var(--text-xs);
	}
</style>
