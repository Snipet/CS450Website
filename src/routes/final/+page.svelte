<script lang="ts">
	import { resolve } from '$app/paths';
	import ReviewPage from '$lib/components/review/ReviewPage.svelte';
	import RichText from '$lib/components/ui/RichText.svelte';
	import { pageTitle } from '$lib/site';
	import FinalExtra from './FinalExtra.svelte';
	import { DRILLS, practiceTitle } from './practice';
	import { POINT_GROUPS, QUESTION_TYPES, SHEET, type FinalItem } from './sheet';

	const description =
		'The CMSC450 final review topics in sheet order, with the facts from the lecture slides, the tools opened on the slide examples, practice problems, and a checklist saved in the browser.';

	const titleOf = (item: FinalItem) => practiceTitle(item.practice?.drills ?? []);

	/** "Practice: one iteration of k-means" → "One iteration of k-means". */
	function headingOf(title: string): string {
		const rest = title.replace(/^Practice: /, '');
		return rest.charAt(0).toUpperCase() + rest.slice(1);
	}
</script>

<svelte:head>
	<title>{pageTitle('Final review')}</title>
	<meta name="description" content={description} />
</svelte:head>

<ReviewPage
	title="Final review"
	lede="The final review sheet, topic by topic. Each card shows the key points from the slides. More detail, glossaries, tables, questions, and practice problems open when you ask for them. Check marks are saved in this browser."
	sections={SHEET}
	groups={POINT_GROUPS}
	groupsLabel="Share of the exam (100 points)"
	storageKey="cmsc450-final-checklist"
	practiceTitle={titleOf}
	questionsLabel="Questions"
>
	{#snippet intro()}
		<section class="kinds" aria-labelledby="kinds-title">
			<h2 id="kinds-title">Types of questions</h2>
			<p>
				{QUESTION_TYPES.kinds.join(', ')}. Problem solving, for example:
				{QUESTION_TYPES.problems.join(', ')}.
			</p>
			<p class="aside">
				The topics of the first half of the course are on the <a href={resolve('/midterm')}
					>midterm review</a
				> page.
			</p>
		</section>
	{/snippet}
	{#snippet extra(item)}
		<FinalExtra {item} />
	{/snippet}
	{#snippet practice(item)}
		{@const ids = item.practice?.drills ?? []}
		{#each ids as id (id)}
			{@const drill = DRILLS[id]}
			{#if ids.length > 1}<h4 class="drill-title">{headingOf(drill.title)}</h4>{/if}
			<p class="drill-what"><RichText text={drill.description} /></p>
			{#await drill.load()}
				<p class="drill-what" role="status">Loading the problem…</p>
			{:then { default: Drill }}
				<Drill />
			{:catch}
				<p class="drill-what" role="alert">The problem could not be loaded. Reload the page.</p>
			{/await}
		{/each}
	{/snippet}
</ReviewPage>

<style>
	.kinds {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		max-width: 72ch;
		padding: var(--space-4) var(--space-5);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
	}

	.kinds h2 {
		margin: 0;
		font-size: var(--text-base);
		font-weight: 600;
	}

	.kinds p {
		margin: 0;
		color: var(--text-2);
	}

	.kinds .aside {
		font-size: var(--text-sm);
	}

	.drill-title {
		margin: var(--space-4) 0 0;
		font-size: var(--text-base);
		font-weight: 600;
	}

	.drill-title:first-child {
		margin-top: 0;
	}

	.drill-what {
		margin: 0 0 var(--space-3);
		color: var(--text-2);
		font-size: var(--text-sm);
	}
</style>
