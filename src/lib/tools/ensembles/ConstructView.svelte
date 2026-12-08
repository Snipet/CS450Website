<!--
@component
Constructing an ensemble (Ensemble Methods, slides 9–15): the general
procedure of slide 10 and the four ways to make the base classifiers
differ, with the class-label vote of slide 14.
-->
<script lang="ts">
	import { Button, CitationTag, Icon, Panel } from '$lib/components/ui';
	import type { Citation } from '$lib/lectures';
	import { toolLink } from '$lib/tools/links';
	import EnsembleDiagram from './EnsembleDiagram.svelte';
	import LabelVote from './LabelVote.svelte';
	import type { LabelExample, View } from './state';

	interface Props {
		labels: LabelExample;
		onlabels: (value: LabelExample) => void;
		onview: (view: View) => void;
	}

	let { labels, onlabels, onview }: Props = $props();

	const forestLink = toolLink('random-forest', { preset: 'tennis-forest' });
	const topKLink = toolLink('random-forest', { preset: 'tennis-top-k' });

	interface Way {
		title: string;
		cite: Citation;
		points: string[];
		methods: string;
	}

	const WAYS: Way[] = [
		{
			title: '1. By manipulating the training set',
			cite: { deck: 'ensembles', slide: 12 },
			points: [
				'Multiple training sets are created by resampling the original data according to a sampling distribution (equal probability, or weighted), which determines how likely an example is to be selected.',
				'A classifier is built from each training set.'
			],
			methods: 'Bagging, boosting'
		},
		{
			title: '2. By manipulating the input features',
			cite: { deck: 'ensembles', slide: 13 },
			points: [
				'A subset of input features is chosen at random from the overall collection, so each training set has a different feature set.',
				'Works well with data sets that contain highly redundant features.'
			],
			methods: 'Random forest'
		},
		{
			title: '3. By manipulating the class labels',
			cite: { deck: 'ensembles', slide: 14 },
			points: [
				'Used when there is a large number of classes: the problem becomes many binary class problems.',
				'Training: randomly partition the class labels into two disjoint subsets A₀ (class 0) and A₁ (class 1), train a base classifier on this reassignment, and repeat once for each base classifier.',
				'Testing: each base classifier predicts its subset, all classes in that subset receive a vote, and the class with the highest count wins.'
			],
			methods: 'Problems with a large number of classes'
		},
		{
			title: '4. By manipulating the learning algorithm',
			cite: { deck: 'ensembles', slide: 15 },
			points: [
				'Change the algorithm so that applying it to the same training data may give different models.',
				'In decision tree induction: instead of choosing the best splitting attribute at each node, randomly choose one of the top k attributes.'
			],
			methods: 'Decision tree induction that splits on one of the top k'
		}
	];
</script>

<div class="construct">
	<div class="top">
		<Panel title="General procedure" level={3}>
			<div class="procedure">
				<EnsembleDiagram />
				<ol class="steps">
					<li><strong>Step 1:</strong> create multiple data sets D₁, …, D<sub>t</sub> from D.</li>
					<li><strong>Step 2:</strong> build multiple classifiers C₁, …, C<sub>t</sub>.</li>
					<li>
						<strong>Step 3:</strong> combine the classifiers into C*: predict the class of an unseen record
						by aggregating the predictions of every base classifier.
					</li>
				</ol>
				<CitationTag cite={{ deck: 'ensembles', slide: [9, 10] }} />
			</div>
		</Panel>
		<Panel title="Four ways to construct an ensemble" level={3}>
			<div class="ways">
				{#each WAYS as way, i (way.title)}
					<section class="way" aria-labelledby="way-{i}">
						<h4 id="way-{i}">{way.title}</h4>
						<ul>
							{#each way.points as p (p)}<li>{p}</li>{/each}
						</ul>
						<p class="methods"><span>Used by:</span> {way.methods}</p>
						<div class="actions">
							<CitationTag cite={way.cite} />
							{#if i === 0}
								<Button size="sm" variant="ghost" onclick={() => onview('bagging')}>
									{#snippet icon()}<Icon name="arrow-right" />{/snippet}
									Bagging
								</Button>
								<Button size="sm" variant="ghost" onclick={() => onview('boosting')}>
									{#snippet icon()}<Icon name="arrow-right" />{/snippet}
									Boosting
								</Button>
							{:else if i === 1 && forestLink}
								<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
								<a class="link" href={forestLink}>Random forests</a>
							{:else if i === 3 && topKLink}
								<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
								<a class="link" href={topKLink}>Trees that split on one of the top k</a>
							{/if}
						</div>
					</section>
				{/each}
			</div>
		</Panel>
	</div>

	<Panel title="Class labels: votes from subsets" subtitle="slide 14" level={3}>
		<p class="hint">
			Each row is a base classifier trained with the classes marked 1 as class 1 (A₁) and the rest
			as class 0 (A₀). Click a cell to move a class between the subsets, and pick the subset each
			classifier predicts for the test instance.
		</p>
		<LabelVote value={labels} onchange={onlabels} />
	</Panel>
</div>

<style>
	.construct {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.top {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 1000px) {
		.top {
			grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
		}
	}
	.procedure {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
	}
	.steps {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.ways {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
	}
	@media (min-width: 700px) {
		.ways {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.way {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	h4 {
		margin: 0;
		font-size: var(--text-base);
	}
	.way ul {
		margin: 0;
		padding-left: 1.1rem;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.methods {
		margin: 0;
		font-size: var(--text-sm);
	}
	.methods span {
		color: var(--text-2);
		font-weight: 600;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}
	.link {
		font-size: var(--text-sm);
	}
	.hint {
		margin: 0 0 var(--space-3);
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
</style>
