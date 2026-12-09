<!--
@component
One item of a review sheet as a card: a short heading with the sheet's own
wording under it, a check-off box, and the key points from the slides. The
rest is folded until the reader opens it: more detail, the page's extra
content (glossaries, tables, worked examples), questions with answers, and
the practice drill (rendered when first opened). Links into the tools stay
visible. Text uses the inline markup of rich-text.ts.
-->
<script lang="ts" generics="I extends ReviewItem">
	import type { Snippet } from 'svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Disclosure from '$lib/components/ui/Disclosure.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import { decks } from '$lib/lectures';
	import { toolLink } from '$lib/tools/links';
	import { cardDeck } from './citations';
	import Fold from './Fold.svelte';
	import RichText from '$lib/components/ui/RichText.svelte';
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
		/** Label of the practice fold, e.g. "Practice: write the expansion order". */
		practiceTitle?: (item: I) => string;
		/** Label of the questions fold. */
		questionsLabel?: string;
	}

	let {
		item,
		section,
		checked,
		onchange,
		extra,
		practice,
		practiceTitle,
		questionsLabel = 'Questions from the slides'
	}: Props = $props();

	const pointCount = (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`;
	const questionCount = (n: number) => `${n} ${n === 1 ? 'question' : 'questions'}`;

	/** The deck the card's points cite most: named once, so its citations show only the slides. */
	const deck = $derived(cardDeck(item));

	const links = $derived(
		item.examples.flatMap((ex: ToolExample) => {
			const href = toolLink(ex.slug, ex.state);
			return href ? [{ ...ex, href }] : [];
		})
	);
</script>

<article class={['topic', { checked }]} id={item.id} aria-labelledby="{item.id}-title">
	<header class="head">
		<div class="heading">
			<h3 id="{item.id}-title" tabindex="-1">
				<span class="label">{section}{item.letter}</span>
				<span class="title">{item.short ?? item.title}</span>
			</h3>
			{#if item.short && item.short !== item.title}
				<p class="wording">
					<span class="visually-hidden">On the review sheet:</span>
					{item.title}
				</p>
			{/if}
			{#if deck}
				<p class="deck">
					<Icon name="book" size={13} />
					<span><span class="visually-hidden">Slides from</span> {decks[deck].title}</span>
				</p>
			{/if}
		</div>
		<label class="check">
			<input type="checkbox" {checked} onchange={(e) => onchange(e.currentTarget.checked)} />
			<span class="box" aria-hidden="true"><Icon name="check" size={14} /></span>
			<span class="check-text"
				>{checked ? 'Checked off' : 'Check off'}<span class="visually-hidden"
					>: {section}{item.letter} {item.short ?? item.title}</span
				></span
			>
		</label>
	</header>

	<div class="body">
		{#if item.note}<p class="note"><RichText text={item.note} /></p>{/if}

		{#if item.facts.length}
			<ul class="points">
				{#each item.facts as fact, i (i)}
					<li>
						<RichText text={fact.text} />
						{#if fact.cite}<CitationTag
								cite={fact.cite}
								quiet
								slideOnly={fact.cite.deck === deck}
							/>{/if}
					</li>
				{/each}
			</ul>
		{/if}

		{#if item.details?.length || (item.extra !== undefined && extra)}
			<div class="folds">
				{#if item.details?.length}
					<Fold label="More detail" count={pointCount(item.details.length)}>
						<ul class="points">
							{#each item.details as fact, i (i)}
								<li>
									<RichText text={fact.text} />
									{#if fact.cite}<CitationTag
											cite={fact.cite}
											quiet
											slideOnly={fact.cite.deck === deck}
										/>{/if}
								</li>
							{/each}
						</ul>
					</Fold>
				{/if}
				{#if item.extra !== undefined && extra}{@render extra(item)}{/if}
			</div>
		{/if}

		{#if links.length}
			<div class="block">
				<h4 class="sub">In the tools</h4>
				<ul class="links">
					{#each links as l, i (i)}
						<li>
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a href={l.href}
								><span><RichText text={l.label} /></span><Icon
									name="arrow-right"
									size={14}
									class="arrow"
								/></a
							>
							{#if l.note}<span class="link-note"><RichText text={l.note} /></span>{/if}
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if item.questions?.length || (item.practice !== undefined && practice)}
			<div class="folds">
				{#if item.questions?.length}
					<Fold label={questionsLabel} count={questionCount(item.questions.length)}>
						<ul class="questions">
							{#each item.questions as q, i (i)}
								<li>
									<p class="question"><RichText text={q.question} /></p>
									<Disclosure>
										<p class="answer">
											<RichText text={q.answer} />
											<CitationTag cite={q.cite} quiet slideOnly={q.cite.deck === deck} />
										</p>
									</Disclosure>
								</li>
							{/each}
						</ul>
					</Fold>
				{/if}
				{#if item.practice !== undefined && practice}
					<Fold label={practiceTitle?.(item) ?? 'Practice'} follow={false} eager={false}>
						{@render practice(item)}
					</Fold>
				{/if}
			</div>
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
	.heading {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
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
		width: 1.75rem;
		color: var(--text-3);
		font-family: var(--font-mono);
		font-size: var(--text-base);
		font-weight: 500;
		line-height: 1.9;
	}
	.deck {
		display: flex;
		align-items: center;
		gap: 5px;
		margin: 2px 0 0 calc(1.75rem + var(--space-2));
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.wording {
		max-width: 68ch;
		margin: 0 0 0 calc(1.75rem + var(--space-2));
		color: var(--text-3);
		font-size: var(--text-sm);
		line-height: 1.45;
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
		max-width: 68ch;
		margin: 0;
		color: var(--text-2);
	}
	/* Key points and details: short lines, air between points, the lead in bold. */
	.points {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		max-width: 68ch;
		margin: 0;
		padding-left: var(--space-5);
		line-height: 1.6;
	}
	.points li::marker {
		color: var(--text-3);
	}
	.points li {
		padding-left: 2px;
	}
	.folds {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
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
	/* Subscripts drop below the baseline; keep the underline clear of them. */
	.links a:has(:global(sub)) {
		text-underline-offset: 0.4em;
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
		gap: var(--space-3);
		max-width: 68ch;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.question {
		margin: 0;
		line-height: 1.5;
	}
	.answer {
		margin: 0;
		color: var(--text-2);
		line-height: 1.55;
	}
	@media (max-width: 640px) {
		.topic {
			padding: var(--space-4);
		}
		.head {
			flex-direction: column;
		}
		.label {
			width: auto;
		}
		.wording,
		.deck {
			margin-left: 0;
		}
	}
</style>
