<!--
@component
A forest against a single tree (Ensemble Methods, slides 16, 24, 41, 45):
decision regions of one unpruned tree and of the forest's vote on the same
points, their test error, and the regions learned from four other
training sets: the single tree's change more (high variability).
-->
<script lang="ts">
	import { CitationTag, NumberField, Panel, SegmentedControl } from '$lib/components/ui';
	import { classTone } from '$lib/theory/trees';
	import { pct } from '$lib/tools/ensembles/format';
	import { toolLink } from '$lib/tools/links';
	import { type CompareResult, GRID, SAMPLES, compareJob } from './curves';
	import DataControls from './DataControls.svelte';
	import GridPlot from './GridPlot.svelte';
	import { runSliced } from './jobs';
	import { type CompareSettings, MAX_COMPARE_POINTS, MAX_COMPARE_TREES } from './state';

	interface Props {
		settings: CompareSettings;
		onsettings: (patch: Partial<CompareSettings>) => void;
	}

	let { settings, onsettings }: Props = $props();

	let result = $state<CompareResult | null>(null);
	let progress = $state(0);
	let busy = $state(true);

	$effect(() => {
		const s: CompareSettings = { ...settings };
		busy = true;
		progress = 0;
		return runSliced(compareJob(s), {
			onProgress: (p) => (progress = p),
			onDone: (r) => {
				result = r;
				busy = false;
			}
		});
	});

	const tableLink = toolLink('ensembles', { preset: 'compare-slides' });
</script>

<div class="compare">
	<DataControls
		source={settings.source}
		n={settings.n}
		maxN={MAX_COMPARE_POINTS}
		noise={settings.noise}
		seed={settings.seed}
		onchange={onsettings}
	>
		<NumberField
			label="Trees"
			size="sm"
			value={settings.trees}
			min={1}
			max={MAX_COMPARE_TREES}
			onchange={(v) => onsettings({ trees: v })}
		/>
		<SegmentedControl
			label="m"
			showLabel
			size="sm"
			options={[
				{ value: 1, label: '1' },
				{ value: 2, label: '2 (bagging)' }
			]}
			value={settings.m}
			onchange={(v) => onsettings({ m: v as 1 | 2 })}
		/>
	</DataControls>
	<p class="status" aria-live="polite">
		{#if busy}Growing trees… {Math.round(progress * 100)}%{:else if result}Done.{/if}
	</p>

	{#if result}
		<div class={['body', { stale: busy }]}>
			<div class="pair">
				<Panel title="One unpruned tree" subtitle="test error {pct(result.treeError)}" level={3}>
					<GridPlot
						grid={result.tree}
						data={result.data}
						ariaLabel="Decision regions of one tree on X1 and X2: test error {pct(
							result.treeError
						)}."
					/>
				</Panel>
				<Panel
					title="Forest of {settings.trees} trees"
					subtitle="test error {pct(result.forestError)}"
					level={3}
				>
					<GridPlot
						grid={result.forest}
						data={result.data}
						ariaLabel="Decision regions of the forest’s majority vote: test error {pct(
							result.forestError
						)}."
					/>
				</Panel>
			</div>
			<ul class="legend" aria-hidden="true">
				{#each result.data.classes as c, k (c)}
					<li>
						<svg viewBox="0 0 12 12" width="12" height="12" style="--c: var(--tok-{classTone(k)})">
							{#if k === 0}
								<path d="M6 1 l5.5 9.5 h-11 z" />
							{:else}
								<circle cx="6" cy="6" r="4.5" />
							{/if}
						</svg>
						{c}: training point, and the region predicted {c}
					</li>
				{/each}
			</ul>
			<p class="facts">
				X1 across, X2 up, both from −2 to 2; a {GRID} × {GRID} grid of cells, each in the color of the
				class the tree or the vote predicts at its centre, fainter where the forest’s vote is close. The
				tree’s regions are axis-parallel boxes that follow single points; the vote smooths them.
			</p>
			<Panel title="Four more training sets" subtitle="variance" level={3}>
				<div class="multiples">
					<p class="row-label">
						One tree: the regions differ on {pct(result.treeSpread)} of the cells
					</p>
					<div class="row">
						{#each result.samples as s, i (i)}
							<GridPlot
								grid={s.tree}
								data={s.data}
								points={false}
								size={160}
								ariaLabel="One tree learned from training set {i + 1}."
							/>
						{/each}
					</div>
					<p class="row-label">
						Forest: the regions differ on {pct(result.forestSpread)} of the cells
					</p>
					<div class="row">
						{#each result.samples as s, i (i)}
							<GridPlot
								grid={s.forest}
								data={s.data}
								points={false}
								size={160}
								ariaLabel="Forest learned from training set {i + 1}."
							/>
						{/each}
					</div>
				</div>
				<p class="facts">
					{SAMPLES} training sets drawn from the same boundary with other seeds. Decision trees are unstable
					classifiers with high variability; the vote of many trees changes less from one training set
					to another (bagging helps to reduce variance). The share of cells where the
					{SAMPLES} regions disagree is not on the slides.
				</p>
				<CitationTag cite={{ deck: 'ensembles', slide: [16, 24] }} />
			</Panel>
			<p class="facts">
				On 24 classic data sets (Table 5.5, slide 45), random forests average 85.36% accuracy
				against 81.65% for a single decision tree.
				{#if tableLink}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
					<a href={tableLink}>Table 5.5 with bagging and boosting</a>
				{/if}
			</p>
		</div>
	{/if}
</div>

<style>
	.compare,
	.body {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.body {
		transition: opacity var(--duration) var(--ease);
	}
	.body.stale {
		opacity: 0.55;
	}
	.status {
		min-height: 1.4em;
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
	}
	@media (min-width: 700px) {
		.pair {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.pair :global(svg) {
		max-width: 420px;
	}
	.facts {
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
	.legend svg {
		fill: var(--c);
	}
	.multiples {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin-bottom: var(--space-3);
	}
	.row-label {
		margin: 0;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.row {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 160px));
		gap: var(--space-2);
	}
</style>
