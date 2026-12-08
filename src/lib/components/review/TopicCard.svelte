<!--
@component
One review item: its check-off box, the facts from the slides, the page's
extra content for it (tables, glossaries, worked examples), links into the
tools, slide questions with answers, and its practice drill (rendered when
the disclosure is first opened).
-->
<script lang="ts" generics="I extends ReviewItem">
	import type { Snippet } from 'svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Disclosure from '$lib/components/ui/Disclosure.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import { toolLink } from '$lib/tools/links';
	import type { ReviewItem, ToolExample } from './types';

	interface Props {
		item: I;
		/** Section number, for the "3c" label. */
		section: number;
		checked: boolean;
		onchange: (checked: boolean) => void;
		/** The page's extra content for items that have `extra`. */
		extra?: Snippet<[I]>;
		/** The practice drill for items that have `practice`. */
		practice?: Snippet<[I]>;
		/** Summary of the practice disclosure, e.g. "Practice: write the expansion order". */
		practiceTitle?: (item: I) => string;
	}

	let { item, section, checked, onchange, extra, practice, practiceTitle }: Props = $props();

	const links = $derived(
		item.examples.flatMap((ex: ToolExample) => {
			const href = toolLink(ex.slug, ex.state);
			return href ? [{ ...ex, href }] : [];
		})
	);
</script>

<article class={['topic', { checked }]} id={item.id} aria-labelledby="{item.id}-title">
	<header class="head">
		<h3 id="{item.id}-title" tabindex="-1">
			<span class="label">{section}{item.letter}</span>
			<span class="title">{item.title}</span>
		</h3>
		<label class="check">
			<input
				type="checkbox"
				{checked}
				onchange={(e) => onchange(e.currentTarget.checked)}
				aria-describedby="{item.id}-title"
			/>
			<span class="box" aria-hidden="true"><Icon name="check" size={14} /></span>
			<span class="check-text">{checked ? 'Checked off' : 'Check off'}</span>
		</label>
	</header>

	<div class="body">
		{#if item.note}<p class="note">{item.note}</p>{/if}

		{#if item.facts.length}
			<ul class="facts">
				{#each item.facts as fact, i (i)}
					<li>
						{fact.text}
						{#if fact.cite}<CitationTag cite={fact.cite} />{/if}
					</li>
				{/each}
			</ul>
		{/if}

		{#if item.extra !== undefined && extra}{@render extra(item)}{/if}

		{#if links.length}
			<div class="block">
				<h4 class="sub">In the tools</h4>
				<ul class="links">
					{#each links as l, i (i)}
						<li>
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a href={l.href}>{l.label}<Icon name="arrow-right" size={14} class="arrow" /></a>
							{#if l.note}<span class="link-note">{l.note}</span>{/if}
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if item.questions?.length}
			<div class="block">
				<h4 class="sub">Questions from the slides</h4>
				<ul class="questions">
					{#each item.questions as q, i (i)}
						<li>
							<p class="question">{q.question}</p>
							<Disclosure>
								<p class="answer">{q.answer} <CitationTag cite={q.cite} /></p>
							</Disclosure>
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if item.practice !== undefined && practice}
			<Disclosure variant="boxed" summary={practiceTitle?.(item) ?? 'Practice'}>
				{@render practice(item)}
			</Disclosure>
		{/if}
	</div>
</article>

<style>
	.topic {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		padding: var(--space-4) var(--space-5) var(--space-5);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
		box-shadow: var(--shadow-sm);
		scroll-margin-top: var(--space-5);
		transition: border-color var(--duration) var(--ease);
	}
	.topic.checked {
		border-color: color-mix(in srgb, var(--accept) 45%, var(--border));
	}
	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--space-3);
	}
	h3 {
		display: flex;
		gap: var(--space-2);
		margin: 0;
		font-size: var(--text-xl);
		line-height: 1.3;
	}
	h3:focus {
		outline: none;
	}
	h3:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 3px;
	}
	.label {
		flex: none;
		color: var(--text-3);
		font-family: var(--font-mono);
		font-size: var(--text-base);
		font-weight: 500;
		line-height: 1.9;
	}
	.check {
		position: relative;
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 8px;
		padding: 5px 12px 5px 8px;
		border: 1px solid var(--border-strong);
		border-radius: 999px;
		background: var(--surface);
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 500;
		white-space: nowrap;
		cursor: pointer;
		user-select: none;
		transition:
			border-color var(--duration) var(--ease),
			background var(--duration) var(--ease);
	}
	.check:hover {
		border-color: var(--text-3);
	}
	.check input {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		opacity: 0;
		pointer-events: none;
	}
	.box {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 18px;
		height: 18px;
		border: 1.5px solid var(--border-strong);
		border-radius: 5px;
		background: var(--surface);
		color: transparent;
		transition:
			background var(--duration) var(--ease),
			border-color var(--duration) var(--ease);
	}
	.check:has(input:checked) {
		border-color: color-mix(in srgb, var(--accept) 55%, transparent);
		background: var(--accept-soft);
		color: var(--accept);
	}
	input:checked + .box {
		border-color: var(--accept);
		background: var(--accept);
		color: var(--surface);
	}
	input:focus-visible + .box {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.note {
		margin: 0;
		color: var(--text-2);
	}
	.facts {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		padding-left: var(--space-5);
		line-height: 1.6;
	}
	.facts :global(.cite) {
		margin-left: 2px;
	}
	.sub {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-family: var(--font-sans);
		font-size: var(--text-sm);
		font-weight: 600;
		letter-spacing: 0.01em;
	}
	.block {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}
	.links {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.links li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 2px var(--space-2);
	}
	.links a {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-weight: 500;
	}
	.links a :global(.arrow) {
		transition: transform var(--duration) var(--ease);
	}
	.links a:hover :global(.arrow) {
		transform: translateX(2px);
	}
	.link-note {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.questions {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.question {
		margin: 0;
	}
	.answer {
		margin: 0;
		color: var(--text-2);
	}
	@media (max-width: 640px) {
		.topic {
			padding: var(--space-4);
		}
		.head {
			flex-direction: column;
		}
	}
</style>
