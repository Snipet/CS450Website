<!--
@component
Confusion-matrix practice (Decision Trees, slides 62–64): the actual and
predicted classes of 10–16 test records (the first two problems are trees M1
and M2 on the test set of slide 76), or a confusion matrix given as counts;
two or three classes. The answers are the confusion matrix (from records) or
the totals read off it (given a matrix), then accuracy and error rate. "Show
answer" tallies every record into its cell, writes out the slide 64 formulas
and slide 62's (1/n) Σ I(yᵢ ≠ ŷᵢ), and links to the evaluation tool.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import RichText from '$lib/components/ui/RichText.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import { toolLink } from '$lib/tools/links';
	import { formatNumber } from '$lib/theory/learning';
	import MatrixTable from './MatrixTable.svelte';
	import { feedbackTone } from './answers';
	import {
		RATE_TOLERANCE,
		accuracyWork,
		blankMatrixAnswer,
		cellName,
		cellTallies,
		classTitle,
		columnWork,
		errorWork,
		gradeMatrix,
		indicatorSum,
		matrixDrill,
		matrixFeedback,
		matrixLinkState,
		percentText,
		ratioText,
		rowWork,
		totalWork,
		type ClassCount,
		type MatrixGrade,
		type MatrixSource
	} from './confusion-matrix-drill';

	let source = $state<MatrixSource>('records');
	let classCount = $state<ClassCount>(2);
	let seed = $state(1);
	let cells = $state<string[][]>(blankMatrixAnswer({ classes: ['', ''] }).cells.map((r) => [...r]));
	let total = $state('');
	let correct = $state('');
	let rowTotal = $state('');
	let columnTotal = $state('');
	let accuracy = $state('');
	let errorRate = $state('');
	let grade = $state<MatrixGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(matrixDrill({ source, classCount, seed }));
	const records = $derived(drill.records);
	const lines = $derived(grade ? matrixFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const href = $derived(toolLink('evaluation', matrixLinkState(drill)));
	const binary = $derived(drill.classes.length === 2);
	const asked = $derived(classTitle(drill.classes, drill.asked));
	const classList = $derived(
		drill.classes.length === 2
			? `${drill.classes[0]} and ${drill.classes[1]}`
			: `${drill.classes.slice(0, -1).join(', ')} and ${drill.classes.at(-1)}`
	);
	/** The records in two columns when there are more than eight. */
	const chunks = $derived.by(() => {
		const all = records?.records.map((r, i) => ({ ...r, i: i + 1 })) ?? [];
		if (all.length <= 8) return [all];
		const half = Math.ceil(all.length / 2);
		return [all.slice(0, half), all.slice(half)];
	});
	const named = $derived(records?.records.some((r) => r.name !== undefined) ?? false);
	const indicator = $derived(indicatorSum(drill));
	const tallies = $derived(cellTallies(drill));
	const totals = $derived(totalWork(drill));

	const sourceOptions = [
		{ value: 'records' as const, label: 'Test records' },
		{ value: 'matrix' as const, label: 'A matrix' }
	];
	const classOptions = [
		{ value: 2 as const, label: '2 classes' },
		{ value: 3 as const, label: '3 classes' }
	];

	function clear() {
		cells = blankMatrixAnswer({ classes: Array(classCount).fill('') }).cells.map((r) => [...r]);
		total = '';
		correct = '';
		rowTotal = '';
		columnTotal = '';
		accuracy = '';
		errorRate = '';
		grade = null;
		revealed = false;
	}

	function next() {
		seed++;
		clear();
	}

	function changed() {
		grade = null;
	}

	function submit() {
		grade = gradeMatrix(drill, {
			cells,
			total,
			correct,
			row: rowTotal,
			column: columnTotal,
			accuracy,
			errorRate
		});
	}

	const invalid = (wrong: boolean | undefined) => (wrong ? 'true' : undefined);
	const recordList = (rs: readonly number[]) =>
		rs.length === 0 ? 'none' : `record${rs.length === 1 ? '' : 's'} ${rs.join(', ')}`;
</script>

{#snippet recordTables(indicator: boolean)}
	<div class="records">
		{#each chunks as chunk, c (c)}
			<table>
				<caption class="visually-hidden">
					Test records {chunk[0]?.i}–{chunk.at(-1)?.i}: actual and predicted class{indicator
						? ', and I(yᵢ ≠ ŷᵢ)'
						: ''}
				</caption>
				<thead>
					<tr>
						<th scope="col" class="n">i</th>
						{#if named}<th scope="col">Name</th>{/if}
						<th scope="col">y<sub>i</sub></th>
						<th scope="col">ŷ<sub>i</sub></th>
						{#if indicator}<th scope="col" class="n"><abbr title="I(yᵢ ≠ ŷᵢ)">I</abbr></th>{/if}
					</tr>
				</thead>
				<tbody>
					{#each chunk as r (r.i)}
						<tr class={{ miss: indicator && r.actual !== r.predicted }}>
							<td class="n">{r.i}</td>
							{#if named}<td class="name">{r.name}</td>{/if}
							<td>{r.actual}</td>
							<td>{r.predicted}</td>
							{#if indicator}<td class="n ind">{r.actual === r.predicted ? 0 : 1}</td>{/if}
						</tr>
					{/each}
				</tbody>
			</table>
		{/each}
	</div>
{/snippet}

<div class="drill">
	<div class="controls">
		<SegmentedControl
			label="Given"
			showLabel
			options={sourceOptions}
			bind:value={source}
			size="sm"
			onchange={clear}
		/>
		<SegmentedControl
			label="Classes"
			options={classOptions}
			bind:value={classCount}
			size="sm"
			onchange={clear}
		/>
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	{#if records}
		<p class="prompt">
			{#if drill.origin}
				{drill.origin.model} classified the {records.records.length} test records of the mammal data.
				y<sub>i</sub> is a record’s actual class (Mammal?), ŷ<sub>i</sub> the class the tree
				predicted.
				<CitationTag cite={drill.origin.cite} />
			{:else}
				A classifier predicted the class ({classList}) of {records.records.length} test records. y<sub
					>i</sub
				>
				is a record’s actual class, ŷ<sub>i</sub> the predicted class.
			{/if}
		</p>
		{@render recordTables(false)}
	{:else}
		<p class="prompt">
			A classifier’s confusion matrix on a test set, classes {classList}:
		</p>
		<MatrixTable classes={drill.classes} matrix={drill.matrix} label="The confusion matrix" />
	{/if}

	<p class="rules">
		Rows are the actual class, columns the predicted class{binary
			? `; Class = 1 is ${drill.classes[0]}`
			: ''}. Accuracy and error rate within {formatNumber(RATE_TOLERANCE, 3)} count (decimals, fractions
		or percentages).
	</p>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		{#if records}
			<fieldset>
				<legend>1. The confusion matrix</legend>
				<MatrixTable
					classes={drill.classes}
					bind:values={cells}
					wrong={grade?.cells?.wrong ?? []}
					label="Your confusion matrix"
					oninput={changed}
				/>
			</fieldset>
		{:else}
			<fieldset>
				<legend>1. Counts</legend>
				<div class="pairs">
					<span class="label" aria-hidden="true">Total number of predictions</span>
					<TextField
						label="Total number of predictions"
						hideLabel
						size="sm"
						mono
						inputmode="numeric"
						bind:value={total}
						aria-invalid={invalid(grade?.total?.status === 'wrong')}
						oninput={changed}
					/>
					<span class="label" aria-hidden="true">Number of correct predictions</span>
					<TextField
						label="Number of correct predictions"
						hideLabel
						size="sm"
						mono
						inputmode="numeric"
						bind:value={correct}
						aria-invalid={invalid(grade?.correct?.status === 'wrong')}
						oninput={changed}
					/>
					<span class="label" aria-hidden="true">Records of actual {asked}</span>
					<TextField
						label="Records of actual {asked}"
						hideLabel
						size="sm"
						mono
						inputmode="numeric"
						bind:value={rowTotal}
						aria-invalid={invalid(grade?.row?.status === 'wrong')}
						oninput={changed}
					/>
					<span class="label" aria-hidden="true">Records predicted as {asked}</span>
					<TextField
						label="Records predicted as {asked}"
						hideLabel
						size="sm"
						mono
						inputmode="numeric"
						bind:value={columnTotal}
						aria-invalid={invalid(grade?.column?.status === 'wrong')}
						oninput={changed}
					/>
				</div>
			</fieldset>
		{/if}

		<fieldset>
			<legend>2. Accuracy and error rate</legend>
			<div class="pairs">
				<span class="label" aria-hidden="true">Accuracy</span>
				<TextField
					label="Accuracy"
					hideLabel
					size="sm"
					mono
					inputmode="decimal"
					bind:value={accuracy}
					aria-invalid={invalid(grade?.accuracy.status === 'wrong')}
					oninput={changed}
				/>
				<span class="label" aria-hidden="true">Error rate</span>
				<TextField
					label="Error rate"
					hideLabel
					size="sm"
					mono
					inputmode="decimal"
					bind:value={errorRate}
					aria-invalid={invalid(grade?.errorRate.status === 'wrong')}
					oninput={changed}
				/>
			</div>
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
				{#each lines as l, i (i)}<span class="line"><RichText text={l.text} /></span>{/each}
			</Callout>
		{/if}
	</div>

	{#if revealed}
		<div class="reveal">
			{#if records}
				<h4>1. The confusion matrix</h4>
				<p>
					Each record adds 1 to the cell of its actual class (row) and predicted class (column).
					<CitationTag cite={{ deck: 'decision-trees', slide: 63 }} />
				</p>
				<ul class="work">
					{#each tallies as t (`${t.actual}-${t.predicted}`)}
						<li>
							{#if binary}<span class="mono"
									><RichText text={cellName(drill.classes, t.actual, t.predicted)} /></span
								>
								(actual {drill.classes[t.actual]}, predicted {drill.classes[t.predicted]}):
							{:else}
								Actual {drill.classes[t.actual]}, predicted {drill.classes[t.predicted]}:
							{/if}
							{recordList(t.records)} → <strong>{t.records.length}</strong>
						</li>
					{/each}
				</ul>
				<MatrixTable
					classes={drill.classes}
					matrix={drill.matrix}
					shade
					label="The answer: the confusion matrix"
				/>
			{:else}
				<h4>1. Counts</h4>
				<ul class="work">
					<li>
						Total number of predictions, every cell:
						<span class="mono"><RichText text={totals.total} /></span>
					</li>
					<li>
						Correct predictions, the diagonal:
						<span class="mono"><RichText text={totals.correct} /></span>
					</li>
					<li>
						Records of actual {asked}, its row:
						<span class="mono"><RichText text={rowWork(drill)} /></span>
					</li>
					<li>
						Records predicted as {asked}, its column:
						<span class="mono"><RichText text={columnWork(drill)} /></span>
					</li>
				</ul>
				<MatrixTable
					classes={drill.classes}
					matrix={drill.matrix}
					shade
					label="The confusion matrix with the correct predictions shaded"
				/>
			{/if}

			<h4>2. Accuracy and error rate</h4>
			<p>
				Accuracy = number of correct predictions / total number of predictions{binary
					? ''
					: ' (the diagonal over the total)'}:
				<CitationTag cite={{ deck: 'decision-trees', slide: 64 }} />
			</p>
			<p class="mono formula">Accuracy = <RichText text={accuracyWork(drill)} /></p>
			<p>Error rate = number of wrong predictions / total number of predictions:</p>
			<p class="mono formula">Error rate = <RichText text={errorWork(drill)} /></p>
			<p>
				Accuracy + error rate = 1; the error rate is {percentText(drill.summary.errorRate)}.
			</p>
			{#if records}
				<p>
					The same error rate as slide 62 writes it, (1/n) Σ I(y<sub>i</sub> ≠ ŷ<sub>i</sub>): the
					column I is I(y<sub>i</sub> ≠ ŷ<sub>i</sub>), 1 for a wrong prediction and 0 for a right
					one.
					<CitationTag cite={{ deck: 'decision-trees', slide: 62 }} />
				</p>
				{@render recordTables(true)}
				<p class="mono formula">
					(1/{records.records.length}) × {indicator.wrong.length} = {ratioText(
						indicator.wrong.length,
						records.records.length
					)}
				</p>
				{#if drill.origin}
					<p>
						Slide 78 prints the test error rate of {drill.origin.model.replace('Tree ', '')} as {drill
							.origin.slideError}.
						<CitationTag cite={{ deck: 'decision-trees', slide: 78 }} />
					</p>
				{/if}
			{/if}
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" {href}>
					{records ? 'Tally these records step by step' : 'Open this matrix'} in the evaluation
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
	.rules {
		margin: 0;
	}
	.rules {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.records {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: var(--space-2) var(--space-5);
	}
	.records table {
		border-collapse: collapse;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	.records th,
	.records td {
		padding: 2px 10px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	.records td.name {
		white-space: normal;
	}
	.records abbr {
		text-decoration: none;
	}
	@media (max-width: 480px) {
		.records th,
		.records td {
			padding: 2px 5px;
		}
	}
	.records thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		border-bottom-color: var(--border-strong);
	}
	.records .n {
		color: var(--text-3);
		text-align: right;
	}
	.records td.ind {
		color: var(--text);
		font-weight: 600;
	}
	.records tr.miss td {
		background: var(--reject-soft);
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
	.pairs {
		display: grid;
		grid-template-columns: minmax(0, auto) 5.5rem;
		align-items: center;
		gap: 4px var(--space-3);
	}
	.label {
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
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
