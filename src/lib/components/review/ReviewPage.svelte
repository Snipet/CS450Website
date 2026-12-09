<!--
@component
A review page: the sheet's sections and items as topic cards, progress per
exam part, a checklist saved in localStorage under `storageKey`, "Next
unchecked topic", "Hide checked topics", "Show all details" (opens every
card's folded parts), and the topic navigation. The page supplies its sheet,
its extra content and practice drills (snippets), and its own
`<svelte:head>`.
-->
<script lang="ts" module>
	/** Whether a review page has mounted since the document loaded (later mounts are client navigations). */
	let mountedBefore = false;
</script>

<script lang="ts" generics="I extends ReviewItem">
	import { onMount, tick, type Snippet } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Toggle from '$lib/components/ui/Toggle.svelte';
	import { nextUnchecked, percent, progressOf } from './checklist';
	import { Checklist } from './checklist.svelte';
	import { setReviewView } from './Fold.svelte';
	import TopicCard from './TopicCard.svelte';
	import type { PointGroup, ReviewItem, ReviewSection } from './types';

	interface Props {
		title: string;
		lede: string;
		sections: readonly ReviewSection<I>[];
		groups: readonly PointGroup[];
		/** Accessible name of the list of exam parts. */
		groupsLabel?: string;
		/** localStorage key of this page's checklist. */
		storageKey: string;
		/** Content between the lede and the progress panel. */
		intro?: Snippet;
		extra?: Snippet<[I]>;
		practice?: Snippet<[I]>;
		practiceTitle?: (item: I) => string;
		/** Label of each card's questions fold. */
		questionsLabel?: string;
	}

	let {
		title,
		lede,
		sections,
		groups,
		groupsLabel = 'Parts of the exam',
		storageKey,
		intro,
		extra,
		practice,
		practiceTitle,
		questionsLabel
	}: Props = $props();

	// The sheet is fixed for the page's lifetime.
	// svelte-ignore state_referenced_locally
	const order = sections.flatMap((s) => s.items.map((i) => i.id));
	// svelte-ignore state_referenced_locally
	const checklist = new Checklist(order, storageKey);
	// The stored settings open folds and hide cards after the page has been laid
	// out and scrolled (to a #hash, or to the position of a reload), so the reader
	// is put back once they apply: on the hash target, or on the card they were
	// reading when the page was left (saved per tab).
	// The key is fixed for the page's lifetime, like the checklist's.
	// svelte-ignore state_referenced_locally
	const anchorKey = `${storageKey}:anchor`;

	function saveAnchor() {
		const id = order.find((i) => {
			const card = visible(i) ? document.getElementById(i) : null;
			return card ? card.getBoundingClientRect().bottom > 100 : false;
		});
		const card = id ? document.getElementById(id) : null;
		try {
			if (card)
				sessionStorage.setItem(
					anchorKey,
					JSON.stringify({ id, top: card.getBoundingClientRect().top })
				);
			else sessionStorage.removeItem(anchorKey);
		} catch {
			// Storage blocked: the browser's own restore is all there is.
		}
	}

	function savedAnchor(): { id: string; top: number } | null {
		try {
			const value: unknown = JSON.parse(sessionStorage.getItem(anchorKey) ?? 'null');
			if (typeof value !== 'object' || value === null) return null;
			const { id, top } = value as Record<string, unknown>;
			return typeof id === 'string' && typeof top === 'number' ? { id, top } : null;
		} catch {
			return null;
		}
	}

	onMount(() => {
		const firstLoad = !mountedBefore;
		mountedBefore = true;
		const navigation = performance.getEntriesByType('navigation')[0] as
			PerformanceNavigationTiming | undefined;
		const restored = navigation?.type === 'reload' || navigation?.type === 'back_forward';
		const anchor = firstLoad && restored ? savedAnchor() : null;
		const stop = checklist.load();
		if (checklist.showDetails || checklist.hideChecked) {
			tick().then(() =>
				requestAnimationFrame(() => {
					let id = location.hash.slice(1);
					try {
						id = decodeURIComponent(id);
					} catch {
						// A malformed escape: look the hash up as typed.
					}
					const target = id ? document.getElementById(id) : null;
					if (target) target.scrollIntoView({ block: 'start' });
					else if (anchor) {
						const card = document.getElementById(anchor.id);
						if (card) scrollBy(0, card.getBoundingClientRect().top - anchor.top);
					}
				})
			);
		}
		addEventListener('pagehide', saveAnchor);
		return () => {
			stop();
			removeEventListener('pagehide', saveAnchor);
		};
	});
	// Every fold on the page opens and closes with this setting.
	setReviewView({
		get showDetails() {
			return checklist.showDetails;
		}
	});

	/** "2", or "1, 4" for a part made of two sections. */
	const sectionNumbers = (ids: readonly string[]) =>
		ids
			.map((id) => sections.find((s) => s.id === id)?.number)
			.filter((n) => n !== undefined)
			.join(', ');

	const sectionIds = (id: string) =>
		sections.find((s) => s.id === id)?.items.map((i) => i.id) ?? [];
	const overall = $derived(progressOf(order, checklist.checked));
	const parts = $derived(
		groups.map((g) => ({
			...g,
			progress: progressOf(
				g.sections.flatMap((s) => sectionIds(s)),
				checklist.checked
			)
		}))
	);

	/** The item "Next unchecked topic" last went to. */
	let lastJump = $state<string | null>(null);
	let confirmClear = $state(false);

	async function jumpTo(id: string) {
		lastJump = id;
		await tick();
		const card = document.getElementById(id);
		if (!card) return;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
		document.getElementById(`${id}-title`)?.focus({ preventScroll: true });
	}

	/**
	 * Checks an item off. When that hides its card, focus moves to the next card
	 * still shown in the section, or to the section's "all checked" line, so
	 * keyboard and screen-reader users keep their place.
	 */
	async function setChecked(id: string, value: boolean) {
		const hides = value && checklist.hideChecked;
		const section = sections.find((s) => s.items.some((i) => i.id === id));
		const rest = section?.items.map((i) => i.id).filter((i) => i !== id && visible(i)) ?? [];
		const next = rest.find((i) => order.indexOf(i) > order.indexOf(id)) ?? rest.at(-1);
		checklist.set(id, value);
		if (!hides || !section) return;
		await tick();
		const target = document.getElementById(next ? `${next}-title` : `${section.id}-done`);
		target?.focus();
	}

	function jumpNext() {
		const id = nextUnchecked(order, checklist.checked, lastJump);
		if (id) jumpTo(id);
	}

	const visible = (id: string) => !(checklist.hideChecked && checklist.has(id));

	/** The topic at the top of the window, marked in the topic list. */
	let current = $state<string | null>(null);
	let sideNav = $state<HTMLElement | null>(null);

	// Watch the cards that are on the page (checked ones may be hidden).
	$effect(() => {
		const shown = order.filter((id) => visible(id));
		const inView = new SvelteSet<string>();
		const observer = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (e.isIntersecting) inView.add(e.target.id);
					else inView.delete(e.target.id);
				}
				// The last card in the band: the one whose heading the reader has reached.
				const hit = shown.findLast((id) => inView.has(id));
				if (hit) current = hit;
				else {
					// Above every card (a jump to the top): nothing is being read.
					const first = shown[0] ? document.getElementById(shown[0]) : null;
					if (first && first.getBoundingClientRect().top > 100) current = null;
				}
			},
			// A band under the header: the card crossing it is the one being read. A jump
			// lands a card 72px down (the page's scroll padding), inside the band.
			{ rootMargin: '-100px 0px -60% 0px' }
		);
		for (const id of shown) {
			const card = document.getElementById(id);
			if (card) observer.observe(card);
		}
		return () => observer.disconnect();
	});

	// Keep the marked entry in view inside the side list, without moving the page.
	$effect(() => {
		if (!current || !sideNav) return;
		const link = sideNav.querySelector<HTMLElement>(`a[href="#${current}"]`);
		if (!link) return;
		const top = link.offsetTop;
		const bottom = top + link.offsetHeight;
		if (top < sideNav.scrollTop + 32 || bottom > sideNav.scrollTop + sideNav.clientHeight - 32)
			sideNav.scrollTop = top - sideNav.clientHeight / 2;
	});
</script>

{#snippet meter(done: number, total: number, label: string)}
	<span
		class="meter"
		role="progressbar"
		aria-label={label}
		aria-valuemin={0}
		aria-valuemax={total}
		aria-valuenow={done}
		aria-valuetext="{done} of {total} checked"
	>
		<span class="fill" style:width="{percent({ done, total })}%"></span>
	</span>
{/snippet}

{#snippet toc()}
	<ol class="toc-list">
		{#each sections as section (section.id)}
			{@const p = progressOf(
				section.items.map((i) => i.id),
				checklist.checked
			)}
			<li>
				<a class="toc-section" href="#{section.id}">
					<span class="toc-num">{section.number}</span>
					<span class="toc-text">{section.title}</span>
					<span class="toc-count">{p.done}/{p.total}</span>
				</a>
				<ol class="toc-items">
					{#each section.items as item (item.id)}
						<li>
							<a
								href="#{item.id}"
								class={{ done: checklist.has(item.id), here: current === item.id }}
								aria-current={current === item.id ? 'location' : undefined}
							>
								<span class="toc-dot" aria-hidden="true">
									{#if checklist.has(item.id)}<Icon name="check" size={11} />{/if}
								</span>
								<span class="toc-text">{item.letter}. {item.short ?? item.title}</span>
								{#if checklist.has(item.id)}<span class="visually-hidden">(checked)</span>{/if}
							</a>
						</li>
					{/each}
				</ol>
			</li>
		{/each}
	</ol>
{/snippet}

<div class="review">
	<header class="page-head">
		<h1>{title}</h1>
		<p class="lede">{lede}</p>
	</header>

	{@render intro?.()}

	<section class="overview" aria-labelledby="progress-title">
		<div class="overall">
			<h2 id="progress-title" class="visually-hidden">Progress</h2>
			<p class="count">
				<strong>{overall.done}</strong> of {overall.total} topics checked off
			</p>
			{@render meter(overall.done, overall.total, 'All topics')}
		</div>
		<details class="parts">
			<summary>
				<Icon name="chevron-right" size={14} class="parts-chevron" />
				Progress by part of the exam
			</summary>
			<ul class="groups" aria-label={groupsLabel}>
				{#each parts as g (g.label)}
					<li>
						<span class="group-label"
							><span class="group-num">{sectionNumbers(g.sections)}</span> {g.label}</span
						>
						<span class="group-points">{g.weight}</span>
						{@render meter(g.progress.done, g.progress.total, g.label)}
						<span class="group-count">{g.progress.done}/{g.progress.total}</span>
					</li>
				{/each}
			</ul>
		</details>
		<div class="actions">
			<Button
				variant="primary"
				size="sm"
				onclick={jumpNext}
				disabled={overall.done === overall.total}
			>
				Next unchecked topic
				{#snippet icon()}<Icon name="arrow-right" size={15} />{/snippet}
			</Button>
			<Toggle
				label="Hide checked topics"
				checked={checklist.hideChecked}
				onchange={(v) => checklist.setHideChecked(v)}
			/>
			<Toggle
				label="Show all details"
				checked={checklist.showDetails}
				onchange={(v) => checklist.setShowDetails(v)}
			/>
			{#if confirmClear}
				<span class="confirm" role="group" aria-label="Clear every check mark?">
					<span>Clear all {overall.done} check marks?</span>
					<Button
						size="sm"
						onclick={() => {
							checklist.clear();
							confirmClear = false;
							lastJump = null;
						}}>Clear</Button
					>
					<Button size="sm" variant="ghost" onclick={() => (confirmClear = false)}>Keep</Button>
				</span>
			{:else}
				<Button
					size="sm"
					variant="ghost"
					disabled={overall.done === 0}
					onclick={() => (confirmClear = true)}
				>
					{#snippet icon()}<Icon name="reset" size={15} />{/snippet}
					Clear check marks
				</Button>
			{/if}
		</div>
		{#if checklist.loaded && !checklist.saved}
			<Callout tone="warn">
				This browser does not allow the page to save data, so check marks last until the page is
				closed.
			</Callout>
		{/if}
	</section>

	<details class="toc-mobile">
		<summary>Topics</summary>
		<nav aria-label="Topics (compact)">{@render toc()}</nav>
	</details>

	<div class="layout">
		<aside class="toc-side">
			<nav aria-label="Topics" bind:this={sideNav}>
				<p class="toc-title">Topics</p>
				{@render toc()}
			</nav>
		</aside>

		<div class="content">
			{#each sections as section (section.id)}
				{@const ids = section.items.map((i) => i.id)}
				{@const p = progressOf(ids, checklist.checked)}
				{@const shown = section.items.filter((i) => visible(i.id))}
				<section class="section" aria-labelledby="{section.id}-heading">
					<header class="section-head" id={section.id}>
						<span class="num" aria-hidden="true">{section.number}</span>
						<h2 id="{section.id}-heading">{section.title}</h2>
						<span class="section-count">{p.done} of {p.total} checked</span>
					</header>
					{#each shown as item (item.id)}
						<TopicCard
							{item}
							section={section.number}
							checked={checklist.has(item.id)}
							onchange={(v) => setChecked(item.id, v)}
							{extra}
							{practice}
							{practiceTitle}
							{questionsLabel}
						/>
					{/each}
					{#if !shown.length}
						<p class="all-done" id="{section.id}-done" tabindex="-1">
							<Icon name="check" size={16} />
							All {p.total}
							{p.total === 1 ? 'topic' : 'topics'} in this section are checked off.
						</p>
					{/if}
				</section>
			{/each}
		</div>
	</div>
</div>

<style>
	.review {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}
	.page-head {
		max-width: var(--content-width);
		padding-top: var(--space-4);
	}
	.page-head h1 {
		margin-bottom: var(--space-3);
	}
	.lede {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-lg);
		line-height: 1.55;
	}

	/* ---------- progress ---------- */
	.overview {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		padding: var(--space-4) var(--space-5);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
		box-shadow: var(--shadow-sm);
	}
	.overall {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		max-width: 32rem;
	}
	.parts summary {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 8px 4px 4px;
		border-radius: var(--radius);
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 500;
		cursor: pointer;
		list-style: none;
		user-select: none;
	}
	.parts summary::-webkit-details-marker {
		display: none;
	}
	.parts summary:hover {
		background: var(--surface-2);
	}
	.parts :global(.parts-chevron) {
		color: var(--accent);
		transition: transform var(--duration) var(--ease);
	}
	.parts[open] :global(.parts-chevron) {
		transform: rotate(90deg);
	}
	.parts .groups {
		padding: var(--space-2) 0 var(--space-1) var(--space-1);
	}
	.group-num {
		flex: none;
		min-width: 2.2em;
		color: var(--text-3);
		font-variant-numeric: tabular-nums;
	}
	.count {
		margin: 0;
		color: var(--text-2);
	}
	.count strong {
		color: var(--text);
		font-family: var(--font-serif);
		font-size: var(--text-3xl);
		line-height: 1;
	}
	.meter {
		position: relative;
		display: block;
		height: 8px;
		overflow: hidden;
		border-radius: 999px;
		background: var(--surface-3);
	}
	.fill {
		position: absolute;
		inset: 0 auto 0 0;
		border-radius: inherit;
		background: var(--accept);
		transition: width var(--duration) var(--ease);
	}
	.groups {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.groups li {
		display: grid;
		grid-template-columns: minmax(0, 22rem) 5.5rem minmax(4rem, 12rem) 2.5rem;
		align-items: center;
		gap: var(--space-3);
		font-size: var(--text-sm);
	}
	.group-label {
		display: flex;
		font-weight: 500;
	}
	.group-points,
	.group-count {
		color: var(--text-3);
		font-variant-numeric: tabular-nums;
	}
	.group-count {
		text-align: right;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3) var(--space-4);
		padding-top: var(--space-3);
		border-top: 1px solid var(--border);
	}
	.confirm {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
	}
	.overview :global(.callout) {
		grid-column: 1 / -1;
	}

	/* ---------- layout and topic list ---------- */
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-6);
	}
	.toc-side {
		display: none;
	}
	.toc-mobile {
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}
	.toc-mobile summary {
		padding: var(--space-2) var(--space-3);
		font-size: var(--text-sm);
		font-weight: 500;
		cursor: pointer;
	}
	.toc-mobile nav {
		padding: 0 var(--space-3) var(--space-3);
	}
	.toc-title {
		margin: 0 0 var(--space-2);
		padding-left: 8px;
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	.toc-list,
	.toc-items {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.toc-list > li + li {
		margin-top: var(--space-2);
	}
	.toc-list a {
		display: flex;
		align-items: baseline;
		gap: 8px;
		padding: 3px 8px;
		border-radius: var(--radius-sm);
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.35;
		text-decoration: none;
	}
	.toc-list a:hover {
		background: var(--surface-2);
		color: var(--text);
	}
	.toc-section {
		font-weight: 600;
	}
	.toc-num {
		min-width: 1.2em;
		color: var(--text-3);
		font-variant-numeric: tabular-nums;
	}
	.toc-text {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.toc-count {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}
	.toc-items a {
		align-items: center;
		padding-left: 10px;
	}
	.toc-dot {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 14px;
		height: 14px;
		border: 1.5px solid var(--border-strong);
		border-radius: 4px;
	}
	.toc-items a.done {
		color: var(--text-3);
	}
	.toc-items a.here {
		background: var(--accent-soft);
		color: var(--text);
		font-weight: 500;
	}
	.toc-items a.done .toc-dot {
		border-color: var(--accept);
		background: var(--accept);
		color: var(--surface);
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: var(--space-7);
		max-width: 56rem;
		min-width: 0;
	}
	.section {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.section-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-1) var(--space-3);
		padding-bottom: var(--space-2);
		border-bottom: 1px solid var(--border);
	}
	.section-head h2 {
		margin: 0;
	}
	.num {
		color: var(--text-3);
		font-family: var(--font-serif);
		font-size: var(--text-2xl);
		font-weight: 600;
	}
	.section-count {
		margin-left: auto;
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.all-done {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		margin: 0;
		color: var(--accept);
		font-size: var(--text-sm);
		font-weight: 500;
	}
	@media (min-width: 1024px) {
		.layout {
			grid-template-columns: 250px minmax(0, 1fr);
		}
		.toc-side {
			display: block;
		}
		.toc-side {
			/* The sticky list must not be the browser's scroll anchor: the cards are. */
			overflow-anchor: none;
		}
		.toc-side nav {
			position: sticky;
			top: calc(56px + var(--space-5));
			max-height: calc(100vh - 56px - var(--space-6));
			/* Room for the scrollbar, so it never covers the counts. */
			padding-right: var(--space-3);
			overflow-x: hidden;
			overflow-y: auto;
			scrollbar-gutter: stable;
			scrollbar-width: thin;
		}
		.toc-mobile {
			display: none;
		}
	}
	@media (max-width: 760px) {
		.overview {
			padding: var(--space-4);
		}
		.groups li {
			grid-template-columns: minmax(0, 1fr) auto 2.5rem;
		}
		/* The counts say it; bars on their own rows would double the list. */
		.groups .meter {
			display: none;
		}
	}
</style>
