<!--
@component
The Build view: the data, the algorithm settings, and the tree grown node by
node (ID3, slide 44; Hunt's algorithm, slide 16) with the examples and the
gain table at the current node.
-->
<script lang="ts">
	import {
		Badge,
		Button,
		Callout,
		CitationTag,
		Disclosure,
		Icon,
		NumberField,
		Panel,
		SegmentedControl,
		Select,
		StepControls,
		type Stepper
	} from '$lib/components/ui';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import {
		type Criterion,
		type Dataset,
		type ImpurityMeasure,
		type LearnResult,
		type NominalSplit,
		type ThresholdMode,
		type TreeAlgorithm,
		MEASURE_NAMES,
		classCounts,
		classTone,
		countsText,
		nodesAtStep
	} from '$lib/theory/trees';
	import { type BuildSettings, gainRows, nodeName, rowsAt } from './build';
	import DataEditor from './DataEditor.svelte';
	import { describeBuildResult, describeBuildStep } from './describe';
	import ExamplesTable from './ExamplesTable.svelte';
	import { impurityFormula } from './formulas';
	import GainTable from './GainTable.svelte';
	import { MAX_DEPTH_LIMIT, MAX_MIN_EXAMPLES, MAX_MIN_GAIN, numberIn, wholeIn } from './state';
	import TreeDiagram from './TreeDiagram.svelte';

	interface Props {
		data: Dataset;
		dataText: string;
		dataDiagnostics: readonly Diagnostic[];
		dataHasErrors: boolean;
		ondata: (text: string) => void;
		settings: BuildSettings;
		onsettings: (patch: Partial<BuildSettings>) => void;
		result: LearnResult;
		stepper: Stepper;
		decimals: 3 | 4;
		ondecimals: (d: 3 | 4) => void;
		open: readonly string[];
		ontoggle: (name: string) => void;
		/** Choose the split at the current node by key (null: automatic). */
		onchoose: (key: string | null) => void;
		choiceCount: number;
		onresetchoices: () => void;
	}

	let {
		data,
		dataText,
		dataDiagnostics,
		dataHasErrors,
		ondata,
		settings,
		onsettings,
		result,
		stepper,
		decimals,
		ondecimals,
		open,
		ontoggle,
		onchoose,
		choiceCount,
		onresetchoices
	}: Props = $props();

	const step = $derived(result.steps[stepper.index] ?? result.steps[0]);
	const shown = $derived(nodesAtStep(result, stepper.index));
	const visible = $derived(new Set([...shown.decided, ...shown.pending]));
	const pending = $derived(new Set(shown.pending));
	const rows = $derived(gainRows(step, data, settings.criterion));
	const here = $derived(nodeName(result.tree, step.node, data.attributes));
	const atRows = $derived(rowsAt(step));
	const atSet = $derived(new Set(atRows.map((r) => r.row)));
	const times = $derived(new Map(atRows.map((r) => [r.row, r.times])));
	const totals = $derived(classCounts(data.classes, data.training));
	const numeric = $derived(data.attributes.filter((a) => a.kind === 'numeric').map((a) => a.name));
	const atEnd = $derived(stepper.total > 0 && stepper.atEnd);

	const algorithmOptions: { value: TreeAlgorithm; label: string; title: string }[] = [
		{
			value: 'id3',
			label: 'ID3',
			title: 'ID3 (slide 44): a branch per value seen; stop when the best gain is 0'
		},
		{
			value: 'hunt',
			label: 'Hunt’s algorithm',
			title: 'Hunt’s algorithm (slide 16): a branch per value, empty ones too; split while possible'
		}
	];
	const measureOptions: { value: ImpurityMeasure; label: string }[] = [
		{ value: 'entropy', label: 'Entropy (information gain)' },
		{ value: 'gini', label: 'Gini' },
		{ value: 'misclassification', label: 'Misclassification error' }
	];
	const criterionOptions: { value: Criterion; label: string }[] = [
		{ value: 'gain', label: 'Gain' },
		{ value: 'gain-ratio', label: 'Gain ratio' }
	];
	const nominalOptions: { value: NominalSplit; label: string; title: string }[] = [
		{ value: 'multiway', label: 'Multiway', title: 'One branch per value (slide 22)' },
		{
			value: 'binary',
			label: 'Binary',
			title: 'The best grouping of the values into two (CART, slide 22)'
		}
	];
	const thresholdOptions: { value: ThresholdMode; label: string }[] = [
		{ value: 'all', label: 'Every midpoint' },
		{ value: 'class-change', label: 'Class changes only' }
	];
	const depthOptions = [
		{ value: -1, label: 'None' },
		...Array.from({ length: MAX_DEPTH_LIMIT + 1 }, (_, d) => ({ value: d, label: String(d) }))
	];
	const decimalOptions: { value: 3 | 4; label: string }[] = [
		{ value: 3, label: '3' },
		{ value: 4, label: '4' }
	];
</script>

<div class="build">
	<div class="setup">
		<Panel
			title="Data"
			subtitle="{data.training.length} training examples · {data.attributes.length} attributes"
		>
			<dl class="facts">
				<div class="fact">
					<dt>Class ({data.className})</dt>
					<dd>
						{#each data.classes as c, k (c)}
							<span class="cls" style="--c: var(--tok-{classTone(k)})">{totals[k]} {c}</span
							>{#if k < data.classes.length - 1},&nbsp;{/if}
						{/each}
					</dd>
				</div>
				<div class="fact">
					<dt>Attributes (in tie order)</dt>
					<dd>
						{data.order
							.map((j) => {
								const a = data.attributes[j];
								return a.kind === 'numeric' ? `${a.name} (numeric)` : a.name;
							})
							.join(', ')}
					</dd>
				</div>
				{#if data.validation.length || data.test.length}
					<div class="fact">
						<dt>Held out</dt>
						<dd>
							{[
								data.validation.length ? `${data.validation.length} validation` : '',
								data.test.length ? `${data.test.length} test` : ''
							]
								.filter(Boolean)
								.join(', ')}
						</dd>
					</div>
				{/if}
			</dl>
			<div class="disclosures">
				<Disclosure
					summary="Training examples"
					openSummary="Hide training examples"
					variant="boxed"
				>
					<ExamplesTable {data} examples={data.training} caption="Training examples" />
				</Disclosure>
				<Disclosure summary="Edit data" openSummary="Hide data text" variant="boxed">
					<DataEditor text={dataText} diagnostics={dataDiagnostics} oninput={ondata} />
				</Disclosure>
			</div>
			{#if dataHasErrors}
				<Callout tone="warn">
					The data text has errors (listed under the editor). The tool uses the last table without
					errors.
				</Callout>
			{/if}
		</Panel>

		<Panel title="Algorithm">
			<div class="controls">
				<SegmentedControl
					label="Algorithm"
					showLabel
					size="sm"
					options={algorithmOptions}
					value={settings.algorithm}
					onchange={(v) => onsettings({ algorithm: v })}
				/>
				<div class="row">
					<Select
						label="Impurity measure"
						size="sm"
						options={measureOptions}
						value={settings.measure}
						onchange={(v) => onsettings({ measure: v })}
					/>
					<SegmentedControl
						label="Choose by"
						showLabel
						size="sm"
						options={criterionOptions}
						value={settings.criterion}
						onchange={(v) => onsettings({ criterion: v })}
					/>
				</div>
				<div class="row">
					<SegmentedControl
						label="Categorical splits"
						showLabel
						size="sm"
						options={nominalOptions}
						value={settings.nominal}
						onchange={(v) => onsettings({ nominal: v })}
					/>
					{#if numeric.length}
						<SegmentedControl
							label="Threshold candidates"
							showLabel
							size="sm"
							options={thresholdOptions}
							value={settings.thresholds}
							onchange={(v) => onsettings({ thresholds: v })}
						/>
					{/if}
				</div>
				{#if numeric.length && settings.algorithm === 'id3'}
					<p class="hint">
						ID3 handles categorical attributes only; {numeric.join(', ')}
						{numeric.length === 1 ? 'is' : 'are'} split at a threshold, as C4.5 does.
						<CitationTag cite={{ deck: 'decision-trees', slide: 45 }} />
					</p>
				{/if}
				<fieldset class="prepruning">
					<legend
						>Pre-pruning <CitationTag cite={{ deck: 'decision-trees', slide: [81, 82] }} /></legend
					>
					<div class="fields">
						<Select
							label="Depth limit"
							size="sm"
							options={depthOptions}
							value={settings.maxDepth ?? -1}
							onchange={(v) => onsettings({ maxDepth: v < 0 ? null : v })}
						/>
						<NumberField
							label="Fewest examples to split"
							size="sm"
							min={2}
							max={MAX_MIN_EXAMPLES}
							value={settings.minSplit}
							onchange={(v) => onsettings({ minSplit: wholeIn(v, 2, MAX_MIN_EXAMPLES) })}
						/>
						<NumberField
							label="Fewest examples per branch"
							size="sm"
							min={1}
							max={MAX_MIN_EXAMPLES}
							value={settings.minLeaf}
							onchange={(v) => onsettings({ minLeaf: wholeIn(v, 1, MAX_MIN_EXAMPLES) })}
						/>
						<NumberField
							label="Smallest gain to split"
							size="sm"
							min={0}
							max={MAX_MIN_GAIN}
							step={0.01}
							value={settings.minGain}
							onchange={(v) => onsettings({ minGain: numberIn(v, 0, MAX_MIN_GAIN) })}
						/>
					</div>
				</fieldset>
				<div class="row">
					<SegmentedControl
						label="Decimals"
						showLabel
						size="sm"
						options={decimalOptions}
						value={decimals}
						onchange={ondecimals}
					/>
					{#if choiceCount}
						<div class="choices">
							<Badge tone="active">{choiceCount} chosen by hand</Badge>
							<Button size="sm" variant="ghost" onclick={onresetchoices}>
								{#snippet icon()}<Icon name="reset" />{/snippet}
								Use the best splits
							</Button>
						</div>
					{/if}
				</div>
				<p class="hint">
					Ties go to the attribute listed first; majority ties to the class listed first.
					<CitationTag cite={{ deck: 'decision-trees', slide: 45 }} />
				</p>
			</div>
		</Panel>
	</div>

	<section class="run" aria-label="Building the tree">
		<div class="step-bar">
			<StepControls {stepper} ariaLabel="Build steps" noun="Step">
				{#snippet label(i)}{describeBuildStep(result, i, data, decimals)}{/snippet}
			</StepControls>
		</div>
		{#each result.diagnostics as d, i (i)}
			<Callout tone="warn">{d.message}</Callout>
		{/each}

		<div class="views">
			<Panel title="Tree" subtitle="nodes decided so far; ? not yet" padding="none">
				<div class="figure">
					<TreeDiagram
						tree={result.tree}
						attributes={data.attributes}
						counts
						{visible}
						{pending}
						current={step.node}
						onnodeclick={(id) => stepper.set(id)}
						ariaLabel="Tree after step {stepper.index + 1}: {shown.decided
							.length} nodes decided, {shown.pending.length} to go. Current node: {here}."
					/>
					<p class="hint">Select a node to go to its step.</p>
				</div>
			</Panel>

			<Panel title="At this node" subtitle={here}>
				<div class="node">
					<p class="summary">
						<strong>{step.rows.length}</strong>
						{step.rows.length === 1 ? 'example' : 'examples'}{#if step.rows.length}: {countsText(
								data.classes,
								step.counts
							)}{/if}.
						{#if step.rows.length}
							<span class="formula">
								{MEASURE_NAMES[settings.measure]} = {impurityFormula(
									settings.measure,
									step.counts,
									decimals
								)}
							</span>
						{/if}
					</p>
					{#if step.candidates.length}
						<GainTable
							{rows}
							{step}
							{data}
							measure={settings.measure}
							criterion={settings.criterion}
							{decimals}
							{open}
							{ontoggle}
							{onchoose}
						/>
					{:else}
						<p class="hint">
							No split is evaluated here: {step.reason === 'pure'
								? 'all examples are in one class.'
								: step.reason === 'empty'
									? 'no examples reach this node.'
									: 'the node stops before choosing a split.'}
						</p>
					{/if}
					<Disclosure
						summary="Examples at this node ({step.rows.length})"
						openSummary="Hide examples"
						variant="boxed"
					>
						<ExamplesTable
							{data}
							examples={data.training}
							caption="Training examples; those at this node highlighted"
							highlight={atSet}
							{times}
						/>
					</Disclosure>
				</div>
			</Panel>
		</div>
		{#if atEnd}
			<p class="result" role="status">{describeBuildResult(result, data)}</p>
		{/if}
	</section>
</div>

<style>
	.build {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.setup {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.facts {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
	}
	.fact dt {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.fact dd {
		margin: 0;
		font-size: var(--text-sm);
	}
	.cls {
		color: var(--c);
		font-weight: 700;
	}
	.disclosures {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: var(--space-3) 0;
	}
	.controls {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-3) var(--space-4);
	}
	.prepruning {
		margin: 0;
		padding: var(--space-2) var(--space-3) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		min-width: 0;
		align-self: stretch;
	}
	.prepruning legend {
		padding: 0 var(--space-1);
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12.5rem, 1fr));
		gap: var(--space-2) var(--space-3);
	}
	.choices {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.run {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.step-bar {
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
		box-shadow: var(--shadow-sm);
	}
	@media (min-width: 720px) {
		.step-bar {
			position: sticky;
			top: calc(56px + var(--space-2));
			z-index: 20;
			box-shadow: var(--shadow);
		}
	}
	.views {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 1100px) {
		.views {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		}
	}
	.figure {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		padding: 0 var(--space-3) var(--space-3);
	}
	.node {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.summary {
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.6;
	}
	.formula {
		display: block;
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		color: var(--text-2);
		overflow-wrap: anywhere;
	}
	.result {
		margin: 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
		font-size: var(--text-sm);
	}
</style>
