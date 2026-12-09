<!--
@component
k-fold cross-validation practice (Decision Trees, slides 90–92; Machine
Learning, slide 24): n training examples, numbered 1 to n, cut into k folds
in order. The answers are the examples one round holds out and how many its
model trains on, the models the cross-validation and a grid search train,
what is averaged and the cross-validation score from a table of round
accuracies, and which set (training, validation, test) each of four steps
uses. "Show answer" draws the fold diagram with every round's score, works
each count out, and links to the evaluation tool.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Select from '$lib/components/ui/Select.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import { toolLink } from '$lib/tools/links';
	import RichText from '$lib/components/ui/RichText.svelte';
	import { plainText } from '$lib/components/ui/rich-text';
	import { formatNumber } from '$lib/theory/learning';
	import FoldDiagram from './FoldDiagram.svelte';
	import { feedbackTone } from './answers';
	import {
		AVERAGED_CHOICES,
		DATA_SETS,
		DATA_SET_NAMES,
		SCORE_TOLERANCE,
		averageWork,
		blankCvAnswer,
		combinationsWork,
		cvDrill,
		cvFeedback,
		cvLinkState,
		gradeCv,
		meanText,
		rangeText,
		scoreText,
		trainingRanges,
		type Averaged,
		type CvGrade,
		type DataSet
	} from './cross-validation-drill';

	const FIRST_SEED = 1;

	let seed = $state(FIRST_SEED);
	let first = $state('');
	let last = $state('');
	let trainCount = $state('');
	let models = $state('');
	let gridModels = $state('');
	let averaged = $state<Averaged | ''>('');
	let cvScore = $state('');
	let sets = $state<(DataSet | '')[]>(blankCvAnswer(cvDrill(FIRST_SEED)).sets.map(() => ''));
	let grade = $state<CvGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(cvDrill(seed));
	const held = $derived(drill.ranges[drill.round - 1]);
	const lines = $derived(grade ? cvFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const href = $derived(toolLink('evaluation', cvLinkState(drill)));
	const wrongSteps = $derived(new Set(grade?.sets.wrong ?? []));
	const sizes = $derived([...new Set(drill.ranges.map((r) => r.size))].sort((a, b) => b - a));
	const gridText = $derived(
		drill.grid.axes.map((a) => `\`${a.name}\` ∈ {${a.values.join(', ')}}`).join(' and ')
	);

	const averagedOptions = [
		{ value: '' as const, label: '—' },
		...AVERAGED_CHOICES.map((c) => ({ value: c.value, label: c.label }))
	];
	const setOptions = [
		{ value: '' as const, label: '—' },
		...DATA_SETS.map((s) => ({ value: s, label: DATA_SET_NAMES[s] }))
	];

	function next() {
		seed++;
		first = '';
		last = '';
		trainCount = '';
		models = '';
		gridModels = '';
		averaged = '';
		cvScore = '';
		sets = cvDrill(seed).steps.map(() => '');
		grade = null;
		revealed = false;
	}

	function changed() {
		grade = null;
	}

	function submit() {
		grade = gradeCv(drill, {
			first,
			last,
			trainCount,
			models,
			gridModels,
			averaged: averaged === '' ? null : averaged,
			cvScore,
			sets: sets.map((s) => (s === '' ? null : s))
		});
	}

	const invalid = (wrong: boolean | undefined) => (wrong ? 'true' : undefined);
	const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
</script>

<div class="drill">
	<div class="controls">
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">
		k-fold cross-validation with k = {drill.k} on a training set of n = {drill.n} examples, numbered 1
		to {drill.n}. Each round holds out one fold, trains a model on the other k − 1 folds and scores
		it on the held-out fold; round r holds out fold r.
	</p>
	<p class="rules">
		The examples are cut into folds in order, without shuffling: fold 1 holds the first examples,
		fold 2 the next ones, and so on.{drill.even
			? ''
			: ` ${drill.k} does not divide ${drill.n}: the first ${drill.n % drill.k} folds hold one example more than the others.`}
		The cross-validation score within {formatNumber(SCORE_TOLERANCE, 3)} counts.
	</p>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<fieldset>
			<legend>1. Round {drill.round}</legend>
			<div class="range">
				<span class="label" aria-hidden="true">Examples held out: from</span>
				<TextField
					label="Round {drill.round}: first example held out"
					hideLabel
					size="sm"
					mono
					inputmode="numeric"
					bind:value={first}
					aria-invalid={invalid(grade?.heldOut.wrong.includes(0))}
					oninput={changed}
				/>
				<span class="label" aria-hidden="true">to</span>
				<TextField
					label="Round {drill.round}: last example held out"
					hideLabel
					size="sm"
					mono
					inputmode="numeric"
					bind:value={last}
					aria-invalid={invalid(grade?.heldOut.wrong.includes(1))}
					oninput={changed}
				/>
			</div>
			<div class="pairs">
				<span class="label" aria-hidden="true"
					>Examples the round {drill.round} model trains on</span
				>
				<TextField
					label="Examples the round {drill.round} model trains on"
					hideLabel
					size="sm"
					mono
					inputmode="numeric"
					bind:value={trainCount}
					aria-invalid={invalid(grade?.trainCount.status === 'wrong')}
					oninput={changed}
				/>
			</div>
		</fieldset>

		<fieldset>
			<legend>2. Models trained</legend>
			<div class="pairs">
				<span class="label" aria-hidden="true"
					>Models the {drill.k}-fold cross-validation trains</span
				>
				<TextField
					label="Models the {drill.k}-fold cross-validation trains"
					hideLabel
					size="sm"
					mono
					inputmode="numeric"
					bind:value={models}
					aria-invalid={invalid(grade?.models.status === 'wrong')}
					oninput={changed}
				/>
			</div>
			<p class="sub">
				A grid search for a decision tree tries every {drill.grid.axes.length === 2
					? 'combination'
					: 'value'} of <RichText text={gridText} /> and scores each one with this {drill.k}-fold
				cross-validation.
			</p>
			<div class="pairs">
				<span class="label" aria-hidden="true">
					Models it trains (not counting a final model trained after the search)
				</span>
				<TextField
					label="Models the grid search trains, not counting a final model trained after the search"
					hideLabel
					size="sm"
					mono
					inputmode="numeric"
					bind:value={gridModels}
					aria-invalid={invalid(grade?.gridModels.status === 'wrong')}
					oninput={changed}
				/>
			</div>
		</fieldset>

		<fieldset>
			<legend>3. The cross-validation score</legend>
			<p class="sub">Accuracy of each round’s model:</p>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-wrap" role="region" tabindex="0" aria-label="Round accuracies (scrolls)">
				<table>
					<caption class="visually-hidden">
						Accuracy of each round’s model on its training folds and on its held-out fold
					</caption>
					<thead>
						<tr>
							<th scope="col">Round</th>
							<th scope="col" class="n">On its k − 1 training folds</th>
							<th scope="col" class="n">On its held-out fold</th>
						</tr>
					</thead>
					<tbody>
						{#each drill.heldOutScores as h, r (r)}
							<tr>
								<th scope="row">{r + 1}</th>
								<td class="n">{scoreText(drill.trainScores[r])}</td>
								<td class="n">{scoreText(h)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="sub" aria-hidden="true">The cross-validation score is the average of:</p>
			<div class="choice">
				<Select
					label="The cross-validation score is the average of"
					hideLabel
					size="sm"
					options={averagedOptions}
					bind:value={averaged}
					onchange={changed}
				/>
			</div>
			<div class="pairs">
				<span class="label" aria-hidden="true">Cross-validation score</span>
				<TextField
					label="Cross-validation score"
					hideLabel
					size="sm"
					mono
					inputmode="decimal"
					bind:value={cvScore}
					aria-invalid={invalid(grade?.cvScore.status === 'wrong')}
					oninput={changed}
				/>
			</div>
		</fieldset>

		<fieldset>
			<legend>4. Training, validation or test set?</legend>
			<p class="sub">Which set does each step use?</p>
			<ol class="steps">
				{#each drill.steps as step, i (step.id)}
					<li class={{ bad: wrongSteps.has(i) }}>
						<span class="step-text"><RichText text={step.text} /></span>
						<Select
							label="Step {i + 1}: {plainText(step.text)}"
							hideLabel
							size="sm"
							options={setOptions}
							bind:value={sets[i]}
							onchange={changed}
						/>
					</li>
				{/each}
			</ol>
		</fieldset>

		<div class="buttons">
			<Button type="submit" variant="primary" size="sm">Check</Button>
			<Button size="sm" onclick={() => (revealed = !revealed)}>
				{revealed ? 'Hide answer' : 'Show answer'}
			</Button>
		</div>
	</form>

	<div aria-live="polite">
		{#if lines}
			<Callout {tone}>
				{#each lines as l, i (i)}<span class="line">{l.text}</span>{/each}
			</Callout>
		{/if}
	</div>

	{#if revealed}
		<div class="reveal">
			<h4>1. Round {drill.round}</h4>
			<p>
				{drill.n} examples in {drill.k} folds: {drill.even
					? `${drill.n} / ${drill.k} = ${sizes[0]} examples each`
					: `${drill.n} = ${drill.k} × ${Math.floor(drill.n / drill.k)} + ${drill.n % drill.k}, so the first ${drill.n % drill.k} folds hold ${sizes[0]} examples and the others ${sizes[1]}`}.
			</p>
			<ul class="fold-list">
				{#each drill.ranges as r, j (j)}
					<li class={{ asked: j === drill.round - 1 }}>
						Fold {j + 1}: <span class="mono">{rangeText(r)}</span>
					</li>
				{/each}
			</ul>
			<p>
				Round {drill.round} holds out fold {drill.round}: examples
				<strong class="mono">{rangeText(held)}</strong> ({plural(held.size, 'example')}). Its model
				trains on the other k − 1 = {drill.k - 1} folds, examples {trainingRanges(
					drill,
					drill.round
				)}: {drill.n} − {held.size} = <strong>{drill.trainCount}</strong> examples.
				<CitationTag cite={{ deck: 'decision-trees', slide: 91 }} />
			</p>
			<FoldDiagram k={drill.k} scores={drill.heldOutScores.map(scoreText)} round={drill.round} />

			<h4>2. Models trained</h4>
			<p>
				One model per round: k = <strong>{drill.k}</strong> models, each trained on k − 1 folds and scored
				on the fold it held out.
			</p>
			<p>
				Grid search: <RichText text={combinationsWork(drill.grid)} />, each scored with {drill.k}-fold
				cross-validation: {drill.grid.combinations} × {drill.k} =
				<strong>{drill.grid.models}</strong> models.
				<CitationTag cite={{ deck: 'decision-trees', slide: 92 }} />
			</p>

			<h4>3. The cross-validation score</h4>
			<p>
				“Average the k scores”: the scores on the held-out folds, each from a model that did not see
				those examples.
				<CitationTag cite={{ deck: 'decision-trees', slide: 91 }} />
			</p>
			<p class="mono formula">{averageWork(drill.heldOutScores)}</p>
			<p>
				The accuracies on the training folds (average {meanText(drill.trainAverage)}) are not part
				of the score: each model was trained on those examples.
			</p>

			<h4>4. Training, validation or test set</h4>
			<ul class="work">
				{#each drill.steps as step (step.id)}
					<li>
						<RichText text={step.text} /> <strong>{DATA_SET_NAMES[step.set]}</strong>.
						<CitationTag cite={step.cite} />
					</li>
				{/each}
			</ul>
			<p>
				Parameters are learned on the training set, hyperparameters tuned on the held-out validation
				set (in k-fold cross-validation, the held-out folds), and performance evaluated on the test
				set: “do not peek at the test set!”
				<CitationTag cite={{ deck: 'ml-intro', slide: 24 }} />
				<CitationTag cite={{ deck: 'decision-trees', slide: 90 }} />
			</p>
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" {href}>
					Run {drill.k}-fold cross-validation on {drill.n} training examples in the evaluation
					<span class="last">tool <Icon name="arrow-right" size={15} /></span>
				</a>
			{/if}
		</div>
	{/if}
</div>

<style>
	.drill {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
	}
	.prompt,
	.rules,
	.sub {
		margin: 0;
	}
	.rules {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.sub {
		font-size: var(--text-sm);
	}
	.answers {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	fieldset {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
		margin: 0;
		padding: var(--space-2) var(--space-3) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	fieldset > :global(*) {
		max-width: 100%;
	}
	legend {
		padding: 0 var(--space-1);
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.range {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px var(--space-2);
	}
	.range :global(.field) {
		width: 5rem;
	}
	.pairs {
		display: grid;
		grid-template-columns: minmax(0, auto) 5rem;
		align-items: center;
		gap: 4px var(--space-3);
	}
	.label {
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.table-wrap {
		max-width: 100%;
		overflow-x: auto;
	}
	.table-wrap:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	table {
		border-collapse: collapse;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 2px 10px;
		border-bottom: 1px solid var(--border);
		text-align: left;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		border-bottom-color: var(--border-strong);
	}
	tbody th {
		font-weight: 500;
	}
	th.n,
	td.n {
		text-align: right;
	}
	tbody td.n {
		font-family: var(--font-mono);
	}
	.steps {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		width: 100%;
		margin: 0;
		padding-left: var(--space-5);
	}
	.steps li {
		padding: 4px 8px;
		border: 1px solid transparent;
		border-radius: var(--radius-sm);
	}
	.steps li.bad {
		border-color: var(--reject);
		background: var(--reject-soft);
	}
	.choice,
	.steps :global(.field) {
		width: 100%;
		max-width: 22rem;
	}
	.step-text {
		display: block;
		margin-bottom: 4px;
		font-size: var(--text-sm);
	}
	.buttons {
		display: flex;
		gap: var(--space-2);
	}
	.line {
		display: block;
	}
	.reveal {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
		padding: var(--space-3) var(--space-4);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.reveal > :global(*) {
		max-width: 100%;
	}
	.reveal p {
		margin: 0;
	}
	@media (max-width: 480px) {
		.reveal {
			padding: var(--space-3);
		}
	}
	.reveal h4 {
		margin: var(--space-2) 0 0;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	ul.fold-list {
		display: flex;
		flex-wrap: wrap;
		gap: 2px var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	ul.fold-list li {
		white-space: nowrap;
	}
	ul.fold-list li.asked {
		font-weight: 700;
	}
	.work {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding-left: var(--space-5);
		font-size: var(--text-sm);
	}
	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-variant-ligatures: none;
		overflow-wrap: anywhere;
	}
	.tool-link {
		display: inline;
		font-weight: 500;
	}
	.tool-link .last {
		white-space: nowrap;
	}
	.tool-link :global(svg) {
		vertical-align: -2px;
	}
</style>
