<!--
@component
The Regions view: a tree's axis-parallel decision regions on two numeric
attributes against a straight boundary (Decision Trees, slides 93–95), and
training and test error as the tree grows (slide 73).
-->
<script lang="ts">
	import {
		Button,
		Callout,
		CitationTag,
		Icon,
		NumberField,
		Panel,
		SegmentedControl,
		Select,
		Toggle
	} from '$lib/components/ui';
	import {
		type Dataset,
		type DecisionTree,
		type ImpurityMeasure,
		MAX_SAMPLE,
		clipLine,
		treeFacts
	} from '$lib/theory/trees';
	import ErrorCurve from './ErrorCurve.svelte';
	import RegionPlot from './RegionPlot.svelte';
	import { runRegions } from './regions-view';
	import {
		MAX_DEPTH_LIMIT,
		MAX_NOISE,
		MAX_SEED,
		MIN_POINTS,
		type RegionSettings,
		type RegionSource,
		numberIn,
		wholeIn
	} from './state';
	import TreeDiagram from './TreeDiagram.svelte';

	interface Props {
		settings: RegionSettings;
		onsettings: (patch: Partial<RegionSettings>) => void;
		table: Dataset;
		measure: ImpurityMeasure;
		onmeasure: (m: ImpurityMeasure) => void;
		/** The tree written as text, when that is the tree source and it is valid. */
		given: DecisionTree | null;
	}

	let { settings, onsettings, table, measure, onmeasure, given }: Props = $props();

	const run = $derived(runRegions(settings, table, { measure, given }));
	const facts = $derived(run.tree ? treeFacts(run.tree) : null);
	const generated = $derived(settings.source !== 'data');

	const sourceOptions: { value: RegionSource; label: string; title: string }[] = [
		{ value: 'data', label: 'Data table', title: 'Two numeric attributes of the data table' },
		{
			value: 'linear',
			label: 'Straight boundary',
			title: 'Points drawn from the boundary of slide 93'
		},
		{ value: 'box', label: 'Box boundary', title: 'Points drawn from the regions of slide 94' }
	];
	const measureOptions: { value: ImpurityMeasure; label: string }[] = [
		{ value: 'entropy', label: 'Entropy' },
		{ value: 'gini', label: 'Gini' },
		{ value: 'misclassification', label: 'Misclassification error' }
	];
	const depthOptions = [
		{ value: -1, label: 'None' },
		...Array.from({ length: MAX_DEPTH_LIMIT + 1 }, (_, d) => ({ value: d, label: String(d) }))
	];
	const axisOptions = $derived(run.numeric.map((n) => ({ value: n, label: n })));
	const pct = (wrong: number, n: number) => (n ? `${Math.round((wrong / n) * 1000) / 10}%` : '–');

	function newSeed() {
		let next = settings.seed;
		while (next === settings.seed) next = 1 + Math.floor(Math.random() * 9999);
		onsettings({ seed: next });
	}
</script>

<div class="regions">
	<div class="setup">
		<Panel title="Points">
			<div class="controls">
				<SegmentedControl
					label="Points"
					showLabel
					size="sm"
					options={sourceOptions}
					value={settings.source}
					onchange={(v) => onsettings({ source: v })}
				/>
				{#if generated}
					<div class="fields">
						<NumberField
							label="Points per set"
							size="sm"
							min={MIN_POINTS}
							max={MAX_SAMPLE}
							value={settings.n}
							onchange={(v) => onsettings({ n: wholeIn(v, MIN_POINTS, MAX_SAMPLE) })}
						/>
						<NumberField
							label="Seed"
							size="sm"
							min={0}
							max={MAX_SEED}
							value={settings.seed}
							onchange={(v) => onsettings({ seed: wholeIn(v, 0, MAX_SEED) })}
						/>
						<NumberField
							label="Labels flipped (noise)"
							size="sm"
							min={0}
							max={MAX_NOISE}
							step={0.05}
							value={settings.noise}
							onchange={(v) => onsettings({ noise: numberIn(v, 0, MAX_NOISE) })}
						/>
					</div>
					<Button size="sm" onclick={newSeed}>
						{#snippet icon()}<Icon name="shuffle" />{/snippet}
						New points
					</Button>
					<p class="hint">
						{settings.n} training and {settings.n} test points drawn uniformly from the square;
						{settings.source === 'linear'
							? 'green above the line X2 = 0.55·X1 − 0.5 (read from the slide 93 plot), yellow below.'
							: 'yellow where X1 ≥ −1 and X2 < 1, green elsewhere (slide 94).'}
						<CitationTag
							cite={{ deck: 'decision-trees', slide: settings.source === 'linear' ? 93 : 94 }}
						/>
					</p>
				{:else if run.numeric.length >= 2}
					<div class="fields">
						<Select
							label="x axis"
							size="sm"
							options={axisOptions}
							value={run.x}
							onchange={(v) => onsettings({ x: v })}
						/>
						<Select
							label="y axis"
							size="sm"
							options={axisOptions}
							value={run.y}
							onchange={(v) => onsettings({ y: v })}
						/>
					</div>
					<p class="hint">
						{run.given
							? 'The tree is the one written as text (Classify view).'
							: 'The tree is learned from these two attributes.'}
					</p>
				{/if}
			</div>
		</Panel>
		<Panel title="Models">
			<div class="controls">
				{#if !run.given}
					<div class="fields">
						<Select
							label="Depth limit"
							size="sm"
							options={depthOptions}
							value={settings.depth ?? -1}
							onchange={(v) => onsettings({ depth: v < 0 ? null : v })}
						/>
						<Select
							label="Impurity measure"
							size="sm"
							options={measureOptions}
							value={measure}
							onchange={onmeasure}
						/>
					</div>
					<p class="hint">
						The tree is grown by Hunt’s algorithm with thresholds on the two attributes until its
						leaves are pure or the depth limit is reached.
					</p>
				{/if}
				<Toggle
					label="Least-squares line (a linear model)"
					checked={settings.line}
					onchange={(v) => onsettings({ line: v })}
				/>
				<dl class="stats">
					{#if facts}
						<div>
							<dt>Tree</dt>
							<dd>
								{facts.leaves}
								{facts.leaves === 1 ? 'box' : 'boxes'} ({facts.nodes} nodes, depth {facts.depth});
								training error {pct(
									run.errors.tree.training,
									run.errors.training
								)}{#if run.errors.tree.test !== null}, test error {pct(
										run.errors.tree.test,
										run.errors.test
									)}{/if}
							</dd>
						</div>
					{/if}
					{#if run.errors.line}
						<div>
							<dt>Line</dt>
							<dd>
								training error {pct(
									run.errors.line.training,
									run.errors.training
								)}{#if run.errors.line.test !== null}, test error {pct(
										run.errors.line.test,
										run.errors.test
									)}{/if}
							</dd>
						</div>
					{/if}
				</dl>
			</div>
		</Panel>
	</div>

	{#each run.diagnostics as d, i (i)}
		<Callout tone={d.severity === 'error' ? 'warn' : 'info'}>{d.message}</Callout>
	{/each}

	{#if run.tree && run.x && run.y}
		<div class="views">
			<Panel title="Decision regions" subtitle="{run.x} and {run.y}">
				<RegionPlot
					bounds={run.bounds}
					regions={run.regions}
					points={run.points}
					testPoints={generated ? [] : run.testPoints}
					classes={run.data.classes}
					xName={run.x}
					yName={run.y}
					line={settings.line ? run.line : null}
					rule={run.rule}
					ariaLabel="{run.points.length} points in {run.regions
						.length} tree regions{settings.line && run.line ? ' with the least-squares line' : ''}."
				/>
				{#if settings.line && run.line && !clipLine(run.line, run.bounds)}
					<p class="hint">
						The least-squares line lies outside the plotted square: it puts every point on one side.
					</p>
				{/if}
				<p class="hint">
					Each leaf owns an axis-parallel box. <CitationTag
						cite={{ deck: 'decision-trees', slide: [93, 95] }}
					/>
				</p>
			</Panel>
			<div class="side">
				<Panel title="The tree" padding="none">
					<div class="figure">
						<TreeDiagram
							tree={run.tree}
							attributes={run.data.attributes}
							counts
							ariaLabel="The tree whose leaves are the boxes: {facts?.leaves} leaves."
							maxHeight={360}
						/>
					</div>
				</Panel>
				{#if run.curve}
					<Panel
						title="Error and tree size"
						subtitle="depth limits 0 to {run.curve[run.curve.length - 1].maxDepth}"
					>
						<ErrorCurve points={run.curve} depth={settings.depth} />
						<p class="hint">
							A small tree underfits; a large one fits the training points (noise included) while
							test error rises. <CitationTag cite={{ deck: 'decision-trees', slide: 73 }} />
						</p>
					</Panel>
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	.regions {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.setup,
	.views {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup,
		.views {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.controls {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
		gap: var(--space-2) var(--space-3);
		align-self: stretch;
	}
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.stats {
		display: grid;
		gap: var(--space-1);
		margin: 0;
		font-size: var(--text-sm);
	}
	.stats div {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--space-2);
	}
	.stats dt {
		font-weight: 600;
	}
	.stats dd {
		margin: 0;
		color: var(--text-2);
	}
	.figure {
		padding: 0 var(--space-3) var(--space-3);
	}
</style>
