<script lang="ts">
	import ReviewPage from '$lib/components/review/ReviewPage.svelte';
	import { pageTitle } from '$lib/site';
	import GameDrill from './GameDrill.svelte';
	import HeuristicDrill from './HeuristicDrill.svelte';
	import MidtermExtra from './MidtermExtra.svelte';
	import PropertiesQuiz from './PropertiesQuiz.svelte';
	import SearchDrill from './SearchDrill.svelte';
	import { POINT_GROUPS, SHEET, type SheetItem } from './sheet';

	const description =
		'The CMSC450 midterm review topics in sheet order, with the facts from the lecture slides, the tools opened on the slide examples, practice problems, and a checklist saved in the browser.';

	function practiceTitle(item: SheetItem): string {
		const p = item.practice;
		switch (p?.kind) {
			case 'search':
				return 'Practice: write the expansion order';
			case 'heuristic':
				return 'Practice: admissible or consistent?';
			case 'game':
				return p.focus === 'minimax'
					? 'Practice: minimax value and move'
					: 'Practice: what alpha-beta prunes';
			case 'properties':
				return 'Practice: fill in the strategy table';
			default:
				return 'Practice';
		}
	}
</script>

<svelte:head>
	<title>{pageTitle('Midterm review')}</title>
	<meta name="description" content={description} />
</svelte:head>

<ReviewPage
	title="Midterm review"
	lede="The review sheet’s topics in order. Each topic lists the facts from the lecture slides, links that open the tools on the slide examples, and practice problems graded by the same engines the tools use. Check off a topic when you are done with it; the check marks are saved in this browser."
	sections={SHEET}
	groups={POINT_GROUPS}
	groupsLabel="Points on the exam"
	storageKey="cmsc450-midterm-checklist"
	{practiceTitle}
>
	{#snippet extra(item)}
		{#if item.extra}<MidtermExtra kind={item.extra} />{/if}
	{/snippet}
	{#snippet practice(item)}
		{#if item.practice?.kind === 'search'}
			<SearchDrill strategy={item.practice.strategy} />
		{:else if item.practice?.kind === 'heuristic'}
			<HeuristicDrill />
		{:else if item.practice?.kind === 'game'}
			<GameDrill focus={item.practice.focus} />
		{:else if item.practice?.kind === 'properties'}
			<PropertiesQuiz />
		{/if}
	{/snippet}
</ReviewPage>
