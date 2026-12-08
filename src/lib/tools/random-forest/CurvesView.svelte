<!--
@component
The effect of the number of trees and of m (Ensemble Methods, slides 41–42):
test and out-of-bag error of forests on generated points, against the
number of trees (n_estimators) and against the features per split
(max_features), with one unpruned tree for reference. Computed in slices.
-->
<script lang="ts">
	import { CitationTag, NumberField, Panel } from '$lib/components/ui';
	import { subsetSize } from '$lib/theory/trees';
	import { pct } from '$lib/tools/ensembles/format';
	import { type CurvesResult, SUBSET_CURVE_TREES, curvesJob } from './curves';
	import DataControls from './DataControls.svelte';
	import { runSliced } from './jobs';
	import LineChart from './LineChart.svelte';
	import { type CurveSettings, MAX_CURVE_POINTS, MAX_CURVE_TREES, MAX_EXTRA } from './state';

	interface Props {
		settings: CurveSettings;
		onsettings: (patch: Partial<CurveSettings>) => void;
	}

	let { settings, onsettings }: Props = $props();

	let result = $state<CurvesResult | null>(null);
	let progress = $state(0);
	let busy = $state(true);

	$effect(() => {
		const s: CurveSettings = { ...settings };
		busy = true;
		progress = 0;
		return runSliced(curvesJob(s), {
			onProgress: (p) => (progress = p),
			onDone: (r) => {
				result = r;
				busy = false;
			}
		});
	});

	const d = $derived(2 + settings.extra);
	const last = $derived(result?.trees[result.trees.length - 1] ?? null);
	const bestM = $derived(
		result
			? result.subset.reduce((b, p) => ((p.test ?? 1) < (b.test ?? 1) ? p : b), result.subset[0])
			: null
	);
</script>

<div class="curves">
	<DataControls
		source={settings.source}
		n={settings.n}
		maxN={MAX_CURVE_POINTS}
		noise={settings.noise}
		seed={settings.seed}
		onchange={onsettings}
	>
		<NumberField
			label="Noise features"
			size="sm"
			value={settings.extra}
			min={0}
			max={MAX_EXTRA}
			onchange={(v) => onsettings({ extra: v })}
		/>
		<NumberField
			label="Trees"
			size="sm"
			value={settings.trees}
			min={1}
			max={MAX_CURVE_TREES}
			onchange={(v) => onsettings({ trees: v })}
		/>
	</DataControls>
	<p class="facts">
		Features: X1 and X2 decide the class{settings.extra
			? `; N1 … N${settings.extra} are uniform noise`
			: ''} (d = {d}). Test error is on {settings.n} more points from the same boundary. Generated data,
		not from the slides.
	</p>
	<p class="status" aria-live="polite">
		{#if busy}Growing trees… {Math.round(progress * 100)}%{:else if result}Done: {result.grown}
			trees grown.{/if}
	</p>

	{#if result}
		<div class={['charts', { stale: busy }]}>
			<Panel
				title="Error against the number of trees"
				subtitle="n_estimators; m = ⌊√d⌋ = {result.m}"
				level={3}
			>
				<LineChart
					xLabel="Trees"
					series={[
						{
							name: 'Test error',
							tone: 3,
							points: result.trees.map((p) => ({ x: p.trees, y: p.test }))
						},
						{
							name: 'Out-of-bag error',
							tone: 0,
							points: result.trees.map((p) => ({ x: p.trees, y: p.oob }))
						}
					]}
					references={[{ name: 'One unpruned tree, test error', y: result.single }]}
					ariaLabel="Test and out-of-bag error of the vote of the first t trees, t = 1 to {result
						.trees.length}; one tree’s test error {pct(result.single)}."
				/>
				{#if last}
					<p class="facts">
						With {last.trees} trees: test error {pct(last.test ?? 0)}, out-of-bag {pct(
							last.oob ?? 0
						)}; one tree {pct(result.single)}. More trees rarely hurt, but cost time.
					</p>
				{/if}
				<CitationTag cite={{ deck: 'ensembles', slide: [42, 43] }} />
			</Panel>
			<Panel
				title="Error against m"
				subtitle="max_features; {Math.min(settings.trees, SUBSET_CURVE_TREES)} trees each"
				level={3}
			>
				<LineChart
					xLabel="Features per split m"
					series={[
						{
							name: 'Test error',
							tone: 3,
							points: result.subset.map((p) => ({ x: p.m, y: p.test }))
						},
						{
							name: 'Out-of-bag error',
							tone: 0,
							points: result.subset.map((p) => ({ x: p.m, y: p.oob }))
						}
					]}
					references={[{ name: 'One unpruned tree, test error', y: result.single }]}
					marks={[
						{ x: subsetSize(d, 'sqrt'), label: '√d' },
						...(subsetSize(d, 'log2') !== subsetSize(d, 'sqrt')
							? [{ x: subsetSize(d, 'log2'), label: 'log₂d+1' }]
							: []),
						{ x: d, label: 'bagging' }
					]}
					ariaLabel="Test and out-of-bag error of forests with m = 1 to {d} features per split."
				/>
				{#if bestM}
					<p class="facts">
						Lowest test error at m = {bestM.m} ({pct(bestM.test ?? 0)}). m = d = {d} considers every feature:
						bagging with decision trees. Small m makes the trees differ more; with noise features it also
						draws useless ones more often.
					</p>
				{/if}
				<CitationTag cite={{ deck: 'ensembles', slide: [39, 42] }} />
			</Panel>
		</div>
	{/if}
</div>

<style>
	.curves {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.facts {
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.status {
		min-height: 1.4em;
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.charts {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
		transition: opacity var(--duration) var(--ease);
	}
	.charts.stale {
		opacity: 0.55;
	}
	@media (min-width: 1000px) {
		.charts {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.charts .facts {
		margin-top: var(--space-2);
	}
</style>
