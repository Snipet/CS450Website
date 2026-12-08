<!--
@component
The training tab (slides 13–16): a small network trained with
backpropagation and gradient descent on two-input data. Settings for the
data, the network, the learning rate, batch size, and epochs; snapshots of
the run with the decision regions and the loss curve; and the forward and
backward pass for one example.
-->
<script lang="ts">
	import {
		Button,
		Callout,
		CitationTag,
		CodeEditor,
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
		DATASETS,
		DATASET_IDS,
		MAX_HIDDEN_LAYERS,
		MAX_HIDDEN_WIDTH,
		MAX_LEARNING_RATE,
		MAX_TRAIN_EPOCHS,
		MIN_LEARNING_RATE,
		formatFixed,
		formatNumber,
		formatPointsText,
		formatVector,
		highlightPointsText,
		paramCount,
		parsePointsText,
		type Dataset,
		type MlpShape,
		type TrainingRun
	} from '$lib/theory/neural';
	import CurveChart from './CurveChart.svelte';
	import DecisionPlot from './DecisionPlot.svelte';
	import NetworkDiagram from './NetworkDiagram.svelte';
	import { niceTicks } from './chart';
	import { layoutNetwork } from './diagram';
	import { MAX_SEED, type NetworkScenario } from './state';
	import {
		dataName,
		decisionGrid,
		describeFrame,
		layerNames,
		passView,
		plotBounds,
		shapeText,
		sizesOf,
		updatesText,
		wrongPoints,
		type DataChoice,
		type TrainActivation
	} from './training';

	interface Props {
		cfg: NetworkScenario;
		data: { dataset: Dataset | null; diagnostics: Diagnostic[] };
		shape: MlpShape | null;
		run: TrainingRun | null;
		stepper: Stepper;
		change: (apply: () => void) => void;
	}

	let { cfg = $bindable(), data, shape, run, stepper, change }: Props = $props();

	const GRID = 36;
	const points = $derived(data.dataset?.points ?? []);
	const n = $derived(points.length);
	const frameIndex = $derived(stepper.index);
	const frame = $derived(run?.frames[frameIndex] ?? null);
	const bounds = $derived(plotBounds(points));
	const cells = $derived(shape && frame ? decisionGrid(shape, frame.params, bounds, GRID) : []);
	const wrong = $derived(shape && frame ? wrongPoints(shape, frame.params, points) : []);
	const example = $derived(Math.min(cfg.example, Math.max(0, n - 1)));
	const pass = $derived(
		shape && frame && points[example] ? passView(shape, frame.params, points[example]) : null
	);
	const lossMax = $derived(run ? Math.max(0.1, ...run.losses) : 1);
	const lossTicks = $derived(niceTicks(0, lossMax, 4));
	const classes = $derived(data.dataset?.classes ?? 2);

	// Typed points: the text as typed; cfg.points holds the last text without errors.
	let pointsText = $derived(cfg.points);
	const parsed = $derived(parsePointsText(pointsText));
	function editPoints(value: string) {
		pointsText = value;
		if (parsePointsText(value).dataset && value !== cfg.points)
			change(() => {
				cfg.points = value;
				cfg.dataset = 'custom';
			});
	}
	function editCurrentPoints() {
		const text = formatPointsText(points);
		change(() => {
			cfg.points = text;
			cfg.dataset = 'custom';
		});
		pointsText = text;
	}

	const dataOptions = $derived<{ value: DataChoice; label: string; disabled?: boolean }[]>([
		...DATASET_IDS.map((id) => ({ value: id as DataChoice, label: DATASETS[id].name })),
		{ value: 'custom', label: 'Typed points', disabled: !cfg.points }
	]);
	const activationOptions: { value: TrainActivation; label: string }[] = [
		{ value: 'sigmoid', label: 'Sigmoid' },
		{ value: 'relu', label: 'ReLU' },
		{ value: 'linear', label: 'None (linear)' }
	];
	const passOptions: { value: 'forward' | 'backward'; label: string }[] = [
		{ value: 'forward', label: 'Forward' },
		{ value: 'backward', label: 'Backward' }
	];

	/** Layers of more than 4 neurons are drawn tighter, without neuron names. */
	const wide = $derived(shape ? sizesOf(shape).some((x) => x > 4) : false);
	const layout = $derived(
		shape
			? layoutNetwork(sizesOf(shape), {
					width: 400,
					spacing: wide ? 44 : 62,
					radius: wide ? 18 : 20,
					side: 40,
					pad: 44
				})
			: null
	);
	const names = $derived(shape ? layerNames(shape) : []);
	const edgeCount = $derived(layout?.edges.length ?? 0);
	const neuronLabel = (layer: number, i: number) =>
		layer === 0
			? `x${i + 1}`
			: layer === names.length - 1
				? shape && shape.classes > 2
					? `O${i + 1}`
					: 'O'
				: shape && shape.hidden.length > 1
					? `H${layer}.${i + 1}`
					: `H${i + 1}`;
	/** A value inside a neuron: two decimals; an exact 0 (a ReLU with slope 0) as 0. */
	const short = (v: number) =>
		v === 0 ? '0' : Math.abs(v) >= 100 ? formatNumber(v, 0) : formatFixed(v, 2);
	const color = (c: number) => `var(--tok-${classes === 2 ? (c === 0 ? 0 : 2) : c % 6})`;
	const pointText = (i: number) =>
		points[i] ? `${formatVector(points[i].x)}, class ${points[i].label}` : '';
</script>

<div class="tab">
	<Panel
		title="Data and network"
		subtitle={shape
			? `${dataName(cfg.dataset)} · ${shapeText(shape)} network · ${paramCount(shape)} weights and biases`
			: dataName(cfg.dataset)}
	>
		<div class="settings">
			<fieldset>
				<legend>Data</legend>
				<Select
					label="Training data"
					size="sm"
					options={dataOptions}
					value={cfg.dataset}
					onchange={(v) => change(() => (cfg.dataset = v))}
				/>
				{#if cfg.dataset !== 'custom' && DATASETS[cfg.dataset].random}
					<NumberField
						label="Data seed"
						size="sm"
						value={cfg.dataSeed}
						min={0}
						max={MAX_SEED}
						onchange={(v) => change(() => (cfg.dataSeed = v))}
					/>
				{/if}
				<p class="hint">
					{cfg.dataset === 'custom'
						? `${n} typed points, ${classes} classes.`
						: DATASETS[cfg.dataset].description}
				</p>
			</fieldset>
			<fieldset>
				<legend>Network</legend>
				<div class="pair">
					<NumberField
						label="Hidden layers"
						size="sm"
						value={cfg.hidden}
						min={0}
						max={MAX_HIDDEN_LAYERS}
						onchange={(v) => change(() => (cfg.hidden = v))}
					/>
					<NumberField
						label="Neurons per layer"
						size="sm"
						value={cfg.width}
						min={1}
						max={MAX_HIDDEN_WIDTH}
						disabled={cfg.hidden === 0}
						onchange={(v) => change(() => (cfg.width = v))}
					/>
				</div>
				<Select
					label="Hidden activation"
					size="sm"
					options={activationOptions}
					value={cfg.trainActivation}
					disabled={cfg.hidden === 0}
					onchange={(v) => change(() => (cfg.trainActivation = v))}
				/>
				<p class="hint">
					{classes <= 2
						? 'Two classes: one sigmoid output neuron gives the probability of class 1.'
						: `${classes} classes: one output neuron per class and a softmax.`}
				</p>
			</fieldset>
			<fieldset>
				<legend>Gradient descent</legend>
				<div class="pair">
					<NumberField
						label="Learning rate α"
						size="sm"
						value={cfg.alpha}
						min={MIN_LEARNING_RATE}
						max={MAX_LEARNING_RATE}
						step={0.1}
						onchange={(v) => change(() => (cfg.alpha = v))}
					/>
					<NumberField
						label="Batch size"
						size="sm"
						value={Math.min(cfg.batch, Math.max(1, n))}
						min={1}
						max={Math.max(1, n)}
						onchange={(v) => change(() => (cfg.batch = v))}
					/>
				</div>
				<div class="pair">
					<NumberField
						label="Epochs"
						size="sm"
						value={cfg.epochs}
						min={1}
						max={MAX_TRAIN_EPOCHS}
						step={100}
						onchange={(v) => change(() => (cfg.epochs = v))}
					/>
					<NumberField
						label="Weights seed"
						size="sm"
						value={cfg.seed}
						min={0}
						max={MAX_SEED}
						onchange={(v) => change(() => (cfg.seed = v))}
					/>
				</div>
				{#if n}
					<p class="hint">
						{n} examples: {updatesText(n, Math.min(cfg.batch, n), cfg.epochs)}.
					</p>
				{/if}
			</fieldset>
		</div>
		<div class="disclosures">
			<Disclosure summary="Edit points" openSummary="Hide points" variant="boxed">
				{#if cfg.dataset === 'custom'}
					<CodeEditor
						label="Points: x1 x2 class, one per line"
						value={pointsText}
						highlight={highlightPointsText}
						diagnostics={parsed.diagnostics}
						language="points"
						maxRows={14}
						oninput={editPoints}
					/>
					<p class="hint">
						One point per line: x1, x2, and the class (0 to 5); # starts a comment. At most 300
						points.
					</p>
				{:else}
					<p class="hint">
						The points of the chosen data set can be copied into a text editor here.
					</p>
					<Button size="sm" onclick={editCurrentPoints}>
						{#snippet icon()}<Icon name="pencil" />{/snippet}
						Edit these {n} points
					</Button>
				{/if}
			</Disclosure>
			<Disclosure summary="Conventions" openSummary="Hide conventions" variant="boxed">
				<ul class="conventions">
					<li>
						The loss is the cross-entropy −ln(probability given to the correct class) (slide 13),
						averaged over a batch; the training loss of an epoch is its average over all the
						examples after that epoch.
					</li>
					<li>
						Weights start random from the weights seed (uniform, scaled to the layer sizes); biases
						start at 0. Each epoch visits the examples in a new random order and cuts them into
						batches; one weight update per batch: w ← w − α · gradient (slide 14).
					</li>
					<li>
						The gradients come from backpropagation: one forward pass and one backward pass per
						example (slide 15). ReLU’s slope at exactly 0 is taken as 0.
					</li>
					<li>
						A run stops early if the weights stop being finite numbers, or at a work limit for large
						networks and data sets. At most 200 snapshots are kept for stepping.
					</li>
				</ul>
			</Disclosure>
		</div>
	</Panel>

	{#each data.diagnostics.filter((d) => d.severity === 'error').slice(0, 1) as d, i (i)}
		<Callout tone="error">The typed points have errors: {d.message}</Callout>
	{/each}
	{#each run?.diagnostics ?? [] as d, i (i)}
		<Callout tone={d.severity === 'error' ? 'error' : 'warn'}>{d.message}</Callout>
	{/each}

	{#if run && shape && frame}
		<div class="step-bar">
			<StepControls
				{stepper}
				ariaLabel="Training snapshots"
				noun="Snapshot"
				speeds={[0.5, 1, 2, 4, 8]}
			>
				{#snippet label(i)}{describeFrame(run, i, n)}{/snippet}
			</StepControls>
		</div>

		<div class="views">
			<Panel title="Decision regions" subtitle="epoch {frame.epoch.toLocaleString('en-US')}">
				<DecisionPlot
					{points}
					{cells}
					grid={GRID}
					{bounds}
					{wrong}
					{classes}
					selected={example}
					ariaLabel="Training points and the class the network picks everywhere, after epoch {frame.epoch}: {wrong.filter(
						(w) => !w
					).length} of {n} points right."
					onselect={(i) => (cfg.example = i)}
				/>
				<p class="legend">
					{#each Array.from({ length: classes }, (_, c) => c) as c (c)}
						<span class="key"
							><span class="dot" style="background: {color(c)}"></span> class {c}</span
						>
					{/each}
					<span class="key"><span class="ring"></span> wrong</span>
					<span class="key"><span class="ring sel"></span> example</span>
				</p>
				<p class="hint">
					x2 across, x1 up (as on slide 5). Shading: the class the network picks there, stronger
					where it is more sure.
				</p>
			</Panel>
			<Panel
				title="Training loss"
				subtitle="{formatFixed(frame.loss, 3)} · {Math.round(frame.accuracy * n)} of {n} right"
			>
				<CurveChart
					points={run.losses.map((l, e) => [e, l] as [number, number])}
					x={[0, Math.max(1, run.epochs)]}
					y={[0, lossTicks[lossTicks.length - 1]]}
					xLabel="epoch"
					yLabel="loss"
					marker={{ x: frame.epoch, y: frame.loss }}
					ariaLabel="Training loss per epoch from {formatFixed(run.losses[0], 3)} to {formatFixed(
						run.losses[run.losses.length - 1],
						3
					)}; at epoch {frame.epoch} it is {formatFixed(frame.loss, 3)}."
				/>
				<p class="hint">
					Each step moves downhill on the loss: w ← w − α · gradient. α too big overshoots, too
					small crawls. <CitationTag cite={{ deck: 'neural-nets', slide: 14 }} />
				</p>
			</Panel>
		</div>

		{#if pass && layout}
			<Panel
				title="Forward and backward pass"
				subtitle="example {example + 1}: {pointText(example)}"
			>
				<div class="pass-controls">
					<NumberField
						label="Example"
						size="sm"
						value={example + 1}
						min={1}
						max={n}
						onchange={(v) => (cfg.example = v - 1)}
					/>
					<SegmentedControl
						label="Pass"
						showLabel
						size="sm"
						options={passOptions}
						value={cfg.pass}
						onchange={(v) => (cfg.pass = v)}
					/>
				</div>
				<p class="flow">
					{#if cfg.pass === 'forward'}
						<strong>Forward:</strong> compute the prediction and the loss. Each neuron shows its
						output with the weights of epoch {frame.epoch.toLocaleString('en-US')}.
					{:else}
						<strong>Backward:</strong> send the blame back, getting every weight’s gradient. Each neuron
						shows δ = ∂loss/∂total: at the output δ = p − y; a hidden neuron gets the δs of the layer
						after it, weighted, times its activation’s slope.
					{/if}
					<CitationTag cite={{ deck: 'neural-nets', slide: 15 }} />
				</p>
				<div class="pass">
					<NetworkDiagram
						{layout}
						columnTitles={names}
						ariaLabel={cfg.pass === 'forward'
							? `Forward pass of example ${example + 1}: ${pass.forward.map((l) => `${l.name} ${l.values.map(short).join(', ')}`).join('; ')}.`
							: `Backward pass of example ${example + 1}: δ ${pass.backward.map((l) => `${l.name} ${l.values.map(short).join(', ')}`).join('; ')}.`}
						nodeName={wide ? undefined : (nd) => neuronLabel(nd.layer, nd.index)}
						nodeText={(nd) =>
							nd.layer === 0
								? formatNumber(pass.forward[0].values[nd.index], 2)
								: cfg.pass === 'forward'
									? short(pass.forward[nd.layer].values[nd.index])
									: short(pass.backward[nd.layer - 1].values[nd.index])}
						nodeTone={(nd) =>
							cfg.pass === 'backward' && nd.layer > 0
								? pass.backward[nd.layer - 1].values[nd.index] > 0
									? 'neg'
									: 'pos'
								: null}
						edgeWeight={(e) => frame.params[e.layer - 1].weights[e.to][e.from]}
						edgeText={edgeCount <= 12
							? (e) => short(frame.params[e.layer - 1].weights[e.to][e.from])
							: undefined}
						labelAt={(e) => (e.from === e.to ? 0.5 : 0.2)}
						maxWidth={480}
					/>
					<div class="pass-text">
						<p>
							Probabilities: {pass.probs
								.map((p, c) => `class ${c} ${formatFixed(p, 3)}`)
								.join(', ')}. The correct class is {pass.point.label}: loss = −ln({formatFixed(
								pass.probs[pass.point.label],
								3
							)}) =
							<strong>{formatFixed(pass.loss, 3)}</strong>.
						</p>
						{#if cfg.pass === 'backward' && pass.steepest}
							{@const s = pass.steepest}
							<p>
								Largest gradient: the weight {neuronLabel(s.layer - 1, s.from)} → {neuronLabel(
									s.layer,
									s.to
								)},
								{formatNumber(s.gradient, 4)}. For this example alone, w ← w − α · gradient would
								change it by {formatNumber(-cfg.alpha * s.gradient, 4)}.
							</p>
							<p class="hint">
								Neurons with δ above 0 are tinted red (a bigger total would raise the loss), below 0
								blue (it would lower the loss). Edges: thicker for larger weights, dashed when
								negative. The biases are not drawn.
							</p>
						{:else}
							<p class="hint">
								Edges: thicker for larger weights, dashed when negative. The biases are not drawn.
							</p>
						{/if}
					</div>
				</div>
			</Panel>
		{/if}
	{/if}
</div>

<style>
	.tab {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.settings {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
	}
	@media (min-width: 900px) {
		.settings {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	fieldset {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
		margin: 0;
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	legend {
		padding: 0 var(--space-1);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.pair {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-3);
	}
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.disclosures {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin-top: var(--space-3);
	}
	.conventions {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.55;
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
	@media (min-width: 900px) {
		.views {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		}
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--space-1) var(--space-3);
		margin: var(--space-2) 0;
		font-size: var(--text-xs);
		color: var(--text-2);
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
	}
	.ring {
		width: 12px;
		height: 12px;
		border: 2px dashed var(--reject);
		border-radius: 50%;
	}
	.ring.sel {
		border: 3px solid var(--active);
	}
	.pass-controls {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-3) var(--space-5);
	}
	.flow {
		margin: var(--space-3) 0;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.pass {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 900px) {
		.pass {
			grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		}
	}
	.pass-text {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		font-size: var(--text-sm);
	}
	.pass-text p {
		margin: 0;
	}
</style>
