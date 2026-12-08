<!--
@component
The Classify view: apply a tree to a record step by step with its path
highlighted (Decision Trees, slides 8–13), the tree's rules (slide 59), and
its error rates and confusion matrix on the data (slides 62–64, 75–78).
-->
<script lang="ts">
	import { CitationTag, Callout, Panel, StepControls, type Stepper } from '$lib/components/ui';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import {
		type Dataset,
		type DecisionTree,
		type Example,
		classTone,
		classify,
		confusionMatrix,
		errorRate,
		ruleText,
		treeRules
	} from '$lib/theory/trees';
	import { type WalkStep, recordValues, walkAt } from './classify';
	import ConfusionMatrix from './ConfusionMatrix.svelte';
	import { describeWalkStep } from './describe';
	import ExamplesTable from './ExamplesTable.svelte';
	import RecordForm from './RecordForm.svelte';
	import type { TreeSource } from './state';
	import TreeDiagram from './TreeDiagram.svelte';
	import TreeSourcePanel from './TreeSourcePanel.svelte';

	interface Props {
		data: Dataset;
		source: TreeSource;
		onsource: (s: TreeSource) => void;
		treeText: string;
		treeDiagnostics: readonly Diagnostic[];
		ontree: (text: string) => void;
		oncopy: () => void;
		learnedNote: string;
		tree: DecisionTree | null;
		record: readonly string[];
		onrecord: (r: string[]) => void;
		walk: readonly WalkStep[];
		stepper: Stepper;
	}

	let {
		data,
		source,
		onsource,
		treeText,
		treeDiagnostics,
		ontree,
		oncopy,
		learnedNote,
		tree,
		record,
		onrecord,
		walk,
		stepper
	}: Props = $props();

	const at = $derived(walkAt(walk, stepper.index));
	const done = $derived(stepper.total > 0 && stepper.atEnd);
	const leaf = $derived(done ? walk[walk.length - 1]?.node : null);
	const rules = $derived(tree ? treeRules(tree) : []);
	const recordExample = $derived<Example>({
		id: 'Record',
		values: recordValues(record, data.attributes),
		label: null
	});

	const sets = $derived(
		tree
			? (
					[
						['Training', data.training],
						['Validation', data.validation],
						['Test', data.test]
					] as const
				)
					.filter(([, xs]) => xs.some((e) => e.label !== null))
					.map(([name, xs]) => ({ name, xs, err: errorRate(tree, data.attributes, xs) }))
			: []
	);
	const matrixSet = $derived(sets.find((s) => s.name === 'Test') ?? sets[0]);
	const matrix = $derived(tree && matrixSet ? confusionMatrix(tree, data, matrixSet.xs) : null);
	const predictions = $derived((xs: readonly Example[]) =>
		tree ? xs.map((e) => classify(tree, data.attributes, e).label) : []
	);
	const pct = (x: number) => `${Math.round(x * 1000) / 10}%`;
</script>

<div class="classify">
	<div class="setup">
		<TreeSourcePanel
			{source}
			{onsource}
			text={treeText}
			diagnostics={treeDiagnostics}
			classes={data.classes}
			attributes={data.attributes}
			ontext={ontree}
			{oncopy}
			{tree}
			{learnedNote}
		/>
		<Panel title="Record to classify">
			<RecordForm {data} {record} onchange={onrecord} />
		</Panel>
	</div>

	{#if !tree}
		<Callout tone="warn"
			>The tree text has errors (listed under the editor); fix them to apply the tree.</Callout
		>
	{:else}
		<section class="run" aria-label="Applying the tree">
			<div class="step-bar">
				<StepControls {stepper} ariaLabel="Classification steps">
					{#snippet label(i)}{describeWalkStep(tree, data, walk, i)}{/snippet}
				</StepControls>
			</div>
			<div class="views">
				<Panel title="Applying the tree" padding="none">
					<div class="figure">
						<TreeDiagram
							{tree}
							attributes={data.attributes}
							counts={false}
							current={at.current}
							path={at.visited}
							pathDone={done && walk[walk.length - 1]?.kind === 'leaf'}
							ariaLabel="The tree; the path so far: {at.visited.length} nodes from the root."
						/>
						<ExamplesTable
							{data}
							examples={[recordExample]}
							caption="The record; the attribute being read highlighted"
							column={at.attribute}
							maxHeight={120}
						/>
						<p class="cite">
							Start from the root; at each node follow the branch matching the record’s value.
							<CitationTag cite={{ deck: 'decision-trees', slide: [8, 13] }} />
						</p>
					</div>
				</Panel>
				<Panel title="Rules" subtitle="one per root-to-leaf path">
					<ol class="rules">
						{#each rules as r (r.leaf)}
							{@const k = r.label === null ? -1 : data.classes.indexOf(r.label)}
							<li
								class={{ current: leaf === r.leaf }}
								style={k >= 0 ? `--c: var(--tok-${classTone(k)})` : ''}
							>
								{ruleText(r, data.attributes)}
							</li>
						{/each}
					</ol>
					<p class="cite"><CitationTag cite={{ deck: 'decision-trees', slide: 59 }} /></p>
				</Panel>
			</div>
		</section>

		{#if sets.length}
			<Panel title="Error rates" subtitle="(1/n) Σ I(yᵢ ≠ ŷᵢ)">
				<div class="errors">
					<ul class="rates">
						{#each sets as s (s.name)}
							<li>
								<strong>{s.name} error rate: {pct(s.err.rate)}</strong>
								({s.err.wrong.length} of {s.err.total})
								{#if s.err.wrong.length}
									<span class="wrong">misclassified: {s.err.wrong.map((e) => e.id).join(', ')}</span
									>
								{/if}
							</li>
						{/each}
					</ul>
					{#if matrix && matrixSet}
						<div class="matrix">
							<ConfusionMatrix
								classes={data.classes}
								matrix={matrix.matrix}
								caption="Confusion matrix, {matrixSet.name.toLowerCase()} set"
							/>
							{#if matrix.unclassified}
								<p class="hint">{matrix.unclassified} records get no class.</p>
							{/if}
							<p class="hint">
								Accuracy = correct / all = {pct(1 - matrixSet.err.rate)}; error rate = wrong / all = {pct(
									matrixSet.err.rate
								)}.
								<CitationTag cite={{ deck: 'decision-trees', slide: [62, 64] }} />
							</p>
						</div>
					{/if}
				</div>
				{#each sets.filter((s) => s.name !== 'Training') as s (s.name)}
					<div class="set">
						<ExamplesTable
							{data}
							examples={s.xs}
							caption="{s.name} records with the tree’s prediction"
							predicted={predictions(s.xs)}
							maxHeight={300}
						/>
					</div>
				{/each}
			</Panel>
		{/if}
	{/if}
</div>

<style>
	.classify {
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
			grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		}
	}
	.figure {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		padding: 0 var(--space-3) var(--space-3);
	}
	.rules {
		margin: 0;
		padding-left: 1.4rem;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.rules li {
		padding: 2px 4px;
		border-left: 3px solid var(--c, var(--border));
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
	}
	.rules li + li {
		margin-top: var(--space-1);
	}
	.rules li.current {
		background: var(--accept-soft);
		font-weight: 600;
	}
	.cite,
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.cite {
		margin-top: var(--space-2);
	}
	.errors {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-4) var(--space-6);
		align-items: flex-start;
	}
	.rates {
		flex: 1 1 18rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
		line-height: 1.6;
	}
	.wrong {
		display: block;
		color: var(--reject);
	}
	.matrix {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}
	.set {
		margin-top: var(--space-4);
	}
</style>
