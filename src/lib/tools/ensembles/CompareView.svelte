<!--
@component
What bagging and boosting do to the training data (Ensemble Methods,
slides 8, 12, 17, 25–27): bootstrap samples drawn uniformly next to samples
drawn by reweighted examples, the chance an instance is left out, the
draws of slide 27, and Table 5.5.
-->
<script lang="ts">
	import { CitationTag, NumberField, Panel } from '$lib/components/ui';
	import {
		HARD_INSTANCE_DRAWS,
		HARD_INSTANCE_MARKS,
		LEFT_OUT_LIMIT,
		type Data1D,
		bootstrapLeftOut,
		numberText
	} from '$lib/theory/trees';
	import { num, pct, sub } from './format';
	import { MAX_DRAWS } from './state';
	import Table55 from './Table55.svelte';
	import { type BaggingRun, type BoostRun, multiplicities } from './view';

	interface Props {
		data: Data1D;
		bag: BaggingRun;
		boost: BoostRun;
		draws: number;
		ondraws: (n: number) => void;
	}

	let { data, bag, boost, draws, ondraws }: Props = $props();

	const n = $derived(data.x.length);
	const left = $derived(bootstrapLeftOut(draws));
	const maxWeight = $derived(Math.max(1e-12, ...boost.result.rounds.flatMap((r) => r.weights)));
	const shade = (w: number) => Math.round((w / maxWeight) * 100);
	const bagCounts = $derived(bag.result.rounds.map((r) => multiplicities(n, r.draws)));
	const boostCounts = $derived(boost.result.rounds.map((r) => multiplicities(n, r.draws)));
	const COMPARISON = [
		{
			row: 'Sampling distribution',
			bagging: 'Uniform: every instance has an equal chance of being picked (slide 17)',
			boosting: 'Nonuniform: by the weights; harder instances get more weight (slide 25)',
			forest:
				'Bootstrap samples (bagging) plus a random subset of features at each split (slides 41–42)'
		},
		{
			row: 'Between rounds',
			bagging: 'Nothing changes: samples are independent',
			boosting: 'Misclassified instances’ weights go up, the others’ go down (slide 26)',
			forest: 'Each tree from an independent random vector (slide 39)'
		},
		{
			row: 'Combining',
			bagging: 'Majority vote (slide 18)',
			boosting: 'Each prediction weighted by α (slide 36)',
			forest: 'Majority vote of the trees (slide 41)'
		},
		{
			row: 'Effect',
			bagging:
				'Reduces variance; does not focus on any instance, so less susceptible to overfitting noisy data (slide 24)',
			boosting: 'Focuses on instances that are harder to classify (slide 25)',
			forest: 'Decision trees only; bagged trees are a special case (slide 39)'
		}
	];
</script>

<div class="compare">
	<div class="pair">
		<Panel
			title="Bagging: bootstrap samples"
			subtitle={bag.slide ? 'slide 22' : 'random'}
			level={3}
		>
			<p class="facts">
				Times each instance is in D<sub>i</sub>. Every draw picks each instance with probability 1/{n};
				blank cells are out of bag.
			</p>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-scroll" tabindex="0" role="region" aria-label="Bagging draws per round">
				<table class="data-table heat">
					<thead>
						<tr>
							<th scope="col">D<sub>i</sub></th>
							{#each data.x as x, j (j)}<th scope="col" class="num">{numberText(x)}</th>{/each}
						</tr>
					</thead>
					<tbody>
						{#each bagCounts as row, r (r)}
							<tr>
								<th scope="row">D{sub(r + 1)}</th>
								{#each row as c, j (j)}
									<td class="num" style="--p: {Math.min(36, c * 12)}%">{c || ''}</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			{#if bag.slide}<CitationTag cite={{ deck: 'ensembles', slide: 22 }} />{/if}
		</Panel>
		<Panel
			title="Boosting: reweighted examples"
			subtitle={boost.slide ? 'slide 33' : 'random'}
			level={3}
		>
			<p class="facts">
				Weight ω of each instance before each round (shaded by size), and times it is in D<sub
					>i</sub
				>, drawn by weight.
			</p>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-scroll" tabindex="0" role="region" aria-label="Boosting weights per round">
				<table class="data-table heat weights">
					<thead>
						<tr>
							<th scope="col">Round</th>
							{#each data.x as x, j (j)}<th scope="col" class="num">{numberText(x)}</th>{/each}
						</tr>
					</thead>
					<tbody>
						{#each boost.result.rounds as r, k (r.round)}
							<tr>
								<th scope="row">ω, D{sub(r.round)}</th>
								{#each r.weights as w, j (j)}
									<td class="num" style="--p: {shade(w)}%"
										>{num(w, 3)}<span class="count"
											>{boostCounts[k][j] ? ` ×${boostCounts[k][j]}` : ''}</span
										></td
									>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			{#if boost.slide}<CitationTag cite={{ deck: 'ensembles', slide: 33 }} />{/if}
		</Panel>
	</div>

	<div class="pair">
		<Panel title="Left out of a bootstrap sample" level={3}>
			<div class="stack">
				<NumberField label="Instances n" value={draws} min={1} max={MAX_DRAWS} onchange={ondraws} />
				<p class="formula">
					(1 − 1/n)<sup>n</sup> = (1 − 1/{draws})<sup>{draws}</sup> = <strong>{num(left)}</strong>
					({pct(left)} not picked; {pct(1 - left)} picked)
				</p>
				<p class="facts">
					For large n this approaches e<sup>−1</sup> = {num(LEFT_OUT_LIMIT, 3)}: 36.8% of the
					instances are not picked, and a sample holds about 63.2% of the original instances. The
					sample still has n instances; some are repeated.
				</p>
				<CitationTag cite={{ deck: 'ensembles', slide: [8, 17] }} />
			</div>
		</Panel>
		<Panel title="Hard instances" subtitle="slide 27" level={3}>
			<div class="stack">
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div
					class="table-scroll"
					tabindex="0"
					role="region"
					aria-label="Instances drawn in three boosting rounds"
				>
					<table class="data-table">
						<tbody>
							{#each HARD_INSTANCE_DRAWS as draws, r (r)}
								<tr>
									<th scope="row">Boosting (Round {r + 1})</th>
									{#each draws as d, k (k)}
										<td class={['num', { mark: HARD_INSTANCE_MARKS[r].includes(k) }]}>{d}</td>
									{/each}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<p class="facts">
					Instance #4 is hard to classify: drawn 1, then 3, then 5 times as its weight grows.
					Instances #1 and #5, not chosen in round 1, may also have a better chance in round 2:
					their predictions are likely to be wrong, since they weren’t trained on. Highlighted as on
					the slide.
				</p>
				<CitationTag cite={{ deck: 'ensembles', slide: 27 }} />
			</div>
		</Panel>
	</div>

	<Panel title="Bagging, boosting, and random forests" level={3}>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="table-scroll" tabindex="0" role="region" aria-label="Comparison of the methods">
			<table class="data-table wrap">
				<thead>
					<tr>
						<th scope="col"></th>
						<th scope="col">Bagging</th>
						<th scope="col">Boosting (AdaBoost)</th>
						<th scope="col">Random forest</th>
					</tr>
				</thead>
				<tbody>
					{#each COMPARISON as c (c.row)}
						<tr>
							<th scope="row">{c.row}</th>
							<td>{c.bagging}</td>
							<td>{c.boosting}</td>
							<td>{c.forest}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</Panel>

	<Panel title="Accuracy on classic data sets" subtitle="Table 5.5" level={3}>
		<Table55 />
		<CitationTag cite={{ deck: 'ensembles', slide: 45 }} />
	</Panel>
</div>

<style>
	.compare {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 1000px) {
		.pair {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.stack {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.stack > :global(.table-scroll) {
		align-self: stretch;
	}
	.facts {
		margin: 0 0 var(--space-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.stack .facts {
		margin: 0;
	}
	.formula {
		margin: 0;
		font-family: var(--font-serif);
		font-size: var(--text-base);
	}
	.heat td {
		background: color-mix(in srgb, var(--info-soft) calc(100% - var(--p)), var(--info) var(--p));
	}
	.heat.weights td {
		background: color-mix(
			in srgb,
			var(--heuristic-soft) calc(100% - var(--p) * 0.4),
			var(--heuristic) calc(var(--p) * 0.4)
		);
	}
	.heat td {
		color: var(--text);
	}
	.count {
		color: var(--text-2);
		font-size: 10px;
	}
	.mark {
		background: var(--tok-2-soft);
		color: var(--tok-2);
		font-weight: 700;
	}
	.wrap.data-table td,
	.wrap.data-table th {
		white-space: normal;
		min-width: 9rem;
		vertical-align: top;
	}
</style>
