<!--
@component
The softmax tab (slides 11–13): raw scores per class, softmax at a
temperature as the slide 12 table (score, e^z, total, probabilities), bar
charts of the scores and the probabilities, and the cross-entropy loss for
the correct class on the −ln p curve.
-->
<script lang="ts">
	import {
		Button,
		CitationTag,
		Icon,
		IconButton,
		NumberField,
		Panel,
		Select,
		TextField
	} from '$lib/components/ui';
	import {
		MAX_CLASSES,
		MAX_TEMPERATURE,
		MIN_TEMPERATURE,
		SCORE_LIMIT,
		crossEntropy,
		formatFixed,
		formatNumber
	} from '$lib/theory/neural';
	import BarChart from './BarChart.svelte';
	import CurveChart from './CurveChart.svelte';
	import { lossCurve, lossText, softmaxView } from './softmax-view';
	import { MAX_NAME_LENGTH, type NetworkScenario } from './state';

	interface Props {
		cfg: NetworkScenario;
	}

	let { cfg = $bindable() }: Props = $props();

	const view = $derived(softmaxView(cfg.names, cfg.scores, cfg.temperature));
	const scaled = $derived(cfg.temperature !== 1);
	const pCorrect = $derived(view.result.rows[cfg.correct]?.probability ?? 0);
	const loss = $derived(crossEntropy(pCorrect));
	const curve = lossCurve();
	const classOptions = $derived(
		cfg.names.map((n, i) => ({ value: i, label: n || `Class ${i + 1}` }))
	);
	const slideScores = $derived(
		cfg.temperature === 1 &&
			cfg.scores.length === 3 &&
			cfg.scores[0] === 2 &&
			cfg.scores[1] === 1 &&
			cfg.scores[2] === -1 &&
			cfg.names[0] === 'Cat'
	);

	function addClass() {
		if (cfg.scores.length >= MAX_CLASSES) return;
		cfg.names.push(`Class ${cfg.names.length + 1}`);
		cfg.scores.push(0);
	}

	function removeClass(i: number) {
		if (cfg.scores.length <= 2) return;
		cfg.names.splice(i, 1);
		cfg.scores.splice(i, 1);
		if (cfg.correct >= cfg.scores.length || cfg.correct === i) cfg.correct = 0;
		else if (cfg.correct > i) cfg.correct -= 1;
	}
</script>

<div class="tab">
	<Panel title="Softmax: scores → probabilities" subtitle="slides 11–12">
		<p class="lead">
			The output layer has one neuron per class; each gives a raw score (a “logit”). Raw scores can
			be negative and don’t sum to anything. Softmax turns them into probabilities:
			<span class="mono"
				>softmax(z<sub>i</sub>) = e<sup>z<sub>i</sub></sup> / Σ<sub>j</sub> e<sup>z<sub>j</sub></sup
				></span
			>.
		</p>
		<div class="editor">
			<div class="classes" role="group" aria-label="Classes and raw scores">
				{#each cfg.scores.map((_, i) => i) as i (i)}
					<div class="class-row">
						<span class="swatch" style="background: var(--tok-{i % 6})"></span>
						<TextField
							label="Name of class {i + 1}"
							hideLabel
							size="sm"
							maxlength={MAX_NAME_LENGTH}
							bind:value={cfg.names[i]}
						/>
						<NumberField
							label="Score z of {cfg.names[i] || `class ${i + 1}`}"
							hideLabel
							size="sm"
							bind:value={cfg.scores[i]}
							min={-SCORE_LIMIT}
							max={SCORE_LIMIT}
							step={0.1}
						/>
						<IconButton
							icon="x"
							label="Remove {cfg.names[i] || `class ${i + 1}`}"
							size="sm"
							disabled={cfg.scores.length <= 2}
							onclick={() => removeClass(i)}
						/>
					</div>
				{/each}
				<Button
					size="sm"
					variant="ghost"
					disabled={cfg.scores.length >= MAX_CLASSES}
					onclick={addClass}
				>
					{#snippet icon()}<Icon name="plus" />{/snippet}
					Add class
				</Button>
			</div>
			<div class="settings">
				<NumberField
					label="Temperature T"
					size="sm"
					bind:value={cfg.temperature}
					min={MIN_TEMPERATURE}
					max={MAX_TEMPERATURE}
					step={0.1}
				/>
				<p class="hint">
					Temperature divides the scores by T before softmax: T below 1 makes the winner even more
					dominant, T above 1 flattens the probabilities (slide notes). The order never changes.
				</p>
			</div>
		</div>

		<div class="scroll">
			<table class="softmax">
				<thead>
					<tr>
						<th scope="col">Class</th>
						<th scope="col">Score z</th>
						{#if scaled}<th scope="col">z / T</th>{/if}
						<th scope="col">e<sup>{scaled ? 'z/T' : 'z'}</sup></th>
						<th scope="col">Softmax</th>
					</tr>
				</thead>
				<tbody>
					{#each view.rows as r, i (i)}
						<tr class={{ best: i === view.result.argmax }}>
							<th scope="row">{r.name}</th>
							<td class="mono">{r.score}</td>
							{#if scaled}<td class="mono">{r.scaled}</td>{/if}
							<td class="mono">{r.exp}</td>
							<td class="mono strong">{r.probability}</td>
						</tr>
					{/each}
				</tbody>
				<tfoot>
					<tr>
						<th scope="row">Total</th>
						<td></td>
						{#if scaled}<td></td>{/if}
						<td class="mono">{view.total}</td>
						<td class="mono">1.000</td>
					</tr>
				</tfoot>
			</table>
		</div>
		<p class="hint">
			<strong>Step 1:</strong> exponentiate (positive, widens gaps). <strong>Step 2:</strong> divide
			by the total (sums to 1). Probabilities are printed with three decimals; rounded, they add to {view.roundedSum}{view.roundedSum !==
			'1.000'
				? ', while the exact values add to 1 (the slide’s Total row prints 1.000)'
				: ''}.
		</p>
		{#if slideScores}
			<p class="hint">
				About 70 % sure it is a cat. <CitationTag cite={{ deck: 'neural-nets', slide: 12 }} />
			</p>
		{/if}
		<div class="charts">
			<BarChart
				title="Raw scores"
				names={view.rows.map((r) => r.name)}
				values={cfg.scores}
				labels={view.rows.map((r) => r.score)}
				ariaLabel="Raw scores: {view.rows.map((r) => `${r.name} ${r.score}`).join(', ')}."
			/>
			<BarChart
				title="Probabilities{scaled ? ` (T = ${formatNumber(cfg.temperature, 2)})` : ''}"
				names={view.rows.map((r) => r.name)}
				values={view.result.rows.map((r) => r.probability)}
				labels={view.rows.map((r) => r.chart)}
				range={[0, 1]}
				highlight={cfg.correct}
				ariaLabel="Probabilities: {view.rows.map((r) => `${r.name} ${r.chart}`).join(', ')}."
			/>
		</div>
	</Panel>

	<Panel title="Loss: how wrong was the network?" subtitle="slide 13">
		<div class="loss">
			<div class="loss-text">
				<p>
					The loss is one number scoring how bad the prediction is; training makes it small.
					Cross-entropy: <span class="mono">loss = −ln(probability given to the correct class)</span
					>.
				</p>
				<Select
					label="Correct class"
					size="sm"
					options={classOptions}
					value={cfg.correct}
					onchange={(v) => (cfg.correct = v)}
				/>
				<p class="big mono" aria-live="polite">loss = {lossText(pCorrect)}</p>
				<p class="hint">
					Confident and right → near 0; confident and wrong → huge. With p = 0.99 the loss is 0.01,
					with p = 0.70 it is 0.36, with p = 0.01 it is 4.6 (slide notes).
				</p>
			</div>
			<figure class="curve">
				<figcaption>Loss when the correct class gets probability p</figcaption>
				<CurveChart
					points={curve}
					x={[0, 1]}
					y={[0, 4]}
					xTicks={[0, 0.25, 0.5, 0.75, 1]}
					xLabel="p (probability of correct class)"
					yLabel="loss"
					marker={{ x: pCorrect, y: loss }}
					ariaLabel="The curve −ln p for p from 0.02 to 1; the correct class has p = {formatFixed(
						pCorrect,
						3
					)}, loss {Number.isFinite(loss) ? formatFixed(loss, 2) : 'infinite'}."
				/>
			</figure>
		</div>
	</Panel>
</div>

<style>
	.tab {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.lead {
		margin: 0 0 var(--space-3);
	}
	.editor {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
		margin-bottom: var(--space-4);
	}
	@media (min-width: 860px) {
		.editor {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.classes {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
	}
	.class-row {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
	.class-row :global(.field) {
		max-width: 9rem;
	}
	.swatch {
		flex: none;
		width: 10px;
		height: 10px;
		border-radius: 2px;
	}
	.settings {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}
	.hint {
		margin: 0 0 var(--space-2);
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.scroll {
		overflow-x: auto;
		margin-bottom: var(--space-3);
	}
	.softmax {
		font-size: var(--text-sm);
	}
	.softmax th,
	.softmax td {
		padding: 4px 18px 4px 0;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	.softmax thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.softmax tbody th,
	.softmax tfoot th {
		font-weight: 600;
	}
	.softmax tfoot td,
	.softmax tfoot th {
		border-top: 2px solid var(--border-strong);
	}
	tr.best th {
		color: var(--accent);
	}
	.strong {
		font-weight: 700;
	}
	.charts {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		margin-top: var(--space-3);
	}
	@media (min-width: 700px) {
		.charts {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.loss {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 860px) {
		.loss {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.loss-text {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
	}
	.loss-text p {
		margin: 0;
	}
	.big {
		font-size: var(--text-lg);
		font-weight: 700;
	}
	.curve {
		margin: 0;
	}
	.curve figcaption {
		font-size: var(--text-sm);
		font-weight: 600;
		text-align: center;
	}
</style>
