<!--
@component
A folded part of a review card: a row that names what is inside (with a
count) and opens it. The page's "Show all details" setting opens every fold
that follows it (`follow`); each fold can still be opened or closed by hand.
Text content is rendered while closed (`eager`), so the browser's find-in-page
can reach it; heavy content (a practice drill) renders when first opened.
-->
<script lang="ts" module>
	import { getContext, setContext } from 'svelte';

	const KEY = Symbol('review-view');

	/** The review page's view settings, read by the folds below it. */
	export interface ReviewView {
		readonly showDetails: boolean;
	}

	export function setReviewView(view: ReviewView): void {
		setContext(KEY, view);
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '$lib/components/ui/Icon.svelte';

	interface Props {
		label: string;
		/** How much or what is inside, shown at the row's end: "8 terms", "table". */
		count?: string;
		/** Open and close with the page's "Show all details" setting. */
		follow?: boolean;
		/** Render the content while closed. */
		eager?: boolean;
		children: Snippet;
	}

	let { label, count, follow = true, eager = true, children }: Props = $props();

	const view = getContext<ReviewView | undefined>(KEY);
	let el = $state<HTMLDetailsElement>();
	/** Whether the fold has ever been open (lazy content renders from then on). */
	let opened = $state(false);
	/** The setting's value when it last opened or closed this fold. */
	let applied: boolean | undefined;

	// Follow "Show all details", but only write to the element when the setting
	// changes (or starts out on). Hydration never closes a fold, so one the
	// browser opened for a link to text inside it (#:~:text=…) stays open.
	$effect(() => {
		if (!el || !follow || !view) return;
		const want = view.showDetails;
		if (want === applied) return;
		const first = applied === undefined;
		applied = want;
		if (first && !want) return;
		el.open = want;
		if (want) opened = true;
	});
</script>

<details class="fold" bind:this={el} ontoggle={() => el?.open && (opened = true)}>
	<summary>
		<span class="chevron" aria-hidden="true"><Icon name="chevron-right" size={14} /></span>
		<span class="label">{label}</span>
		{#if count}<span class="count">{count}</span>{/if}
	</summary>
	<div class="content">
		{#if eager || opened}{@render children()}{/if}
	</div>
</details>

<style>
	.fold {
		min-width: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}
	summary {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 7px var(--space-3);
		border-radius: calc(var(--radius) - 1px);
		color: var(--text);
		font-size: var(--text-sm);
		font-weight: 500;
		cursor: pointer;
		list-style: none;
		user-select: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:hover {
		background: var(--surface-2);
	}
	.chevron {
		display: flex;
		flex: none;
		color: var(--accent);
		transition: transform var(--duration) var(--ease);
	}
	.fold[open] > summary .chevron {
		transform: rotate(90deg);
	}
	.label {
		min-width: 0;
	}
	.count {
		flex: none;
		margin-left: auto;
		color: var(--text-3);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		padding: var(--space-2) var(--space-4) var(--space-4);
	}
	@media (max-width: 640px) {
		.content {
			padding: var(--space-2) var(--space-3) var(--space-3);
		}
	}
</style>
