<!--
@component
The forward-pass tab: the slide 9 network neuron by neuron for one input or
all four (the truth table), the slide's rounding or full precision, other
activations (none shows the collapse into one weighted sum), editable
weights, and the weight count of a network with given layer sizes (slide 7).
-->
<script lang="ts">
	import {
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
		TextField,
		Toggle,
		type Stepper
	} from '$lib/components/ui';
	import {
		factor,
		formatSlide,
		inputName,
		neuronName,
		parameterCount,
		parseLayerSizes,
		type Network
	} from '$lib/theory/neural';
	import NetworkDiagram from './NetworkDiagram.svelte';
	import { layoutNetwork } from './diagram';
	import {
		SLIDE_WEIGHTS,
		WEIGHT_NAMES,
		collapseOf,
		computedAt,
		computesXor,
		describeForwardStep,
		longName,
		neuronFormula,
		rowsDoneAt,
		truthRows,
		valueText,
		type ForwardStep,
		type InputChoice,
		type NetActivation
	} from './forward';
	import { WEIGHT_LIMIT, type NetworkScenario } from './state';

	interface Props {
		cfg: NetworkScenario;
		net: Network;
		steps: ForwardStep[];
		stepper: Stepper;
		/** Applies a change; a pass shown at its end stays at its end. */
		change: (apply: () => void) => void;
	}

	let { cfg = $bindable(), net, steps, stepper, change }: Props = $props();

	const index = $derived(stepper.index);
	const step = $derived(steps[index]);
	const trace = $derived(step?.trace);
	const known = $derived(computedAt(steps, index));
	const active = $derived(
		step?.kind === 'neuron' ? new Set([`${step.layer + 1}:${step.index}`]) : new Set<string>()
	);
	const current = $derived(
		step?.kind === 'neuron' ? step.trace.layers[step.layer][step.index] : null
	);
	const rows = $derived(truthRows(net, cfg.round));
	const done = $derived(cfg.input === 'all' ? rowsDoneAt(steps, index) : null);
	const xor = $derived(computesXor(rows));
	const collapse = $derived(cfg.activation === 'linear' ? collapseOf(cfg.weights) : null);
	const slideWeights = $derived(cfg.weights.every((w, i) => w === SLIDE_WEIGHTS[i]));

	const layout = layoutNetwork([2, 2, 1], {
		bias: true,
		width: 400,
		spacing: 80,
		radius: 24,
		side: 40
	});

	/** The weight of an edge of the 2-2-1 diagram (WEIGHT_NAMES order). */
	function weightOf(layer: number, from: number, to: number): number {
		if (layer === 1) return cfg.weights[to * 3 + (from === -1 ? 2 : from)];
		return cfg.weights[6 + (from === -1 ? 2 : from)];
	}

	/** Where each weight label sits along its edge, so the labels of crossing edges stay apart. */
	function labelT(e: { layer: number; from: number; to: number }): number {
		if (e.layer === 2) return 0.45;
		if (e.from === -1) return e.to === 0 ? 0.14 : 0.5;
		return e.from === e.to ? 0.45 : 0.2;
	}

	const inputOptions: { value: InputChoice; label: string }[] = [
		{ value: 'x00', label: '(0,0)' },
		{ value: 'x01', label: '(0,1)' },
		{ value: 'x10', label: '(1,0)' },
		{ value: 'x11', label: '(1,1)' },
		{ value: 'all', label: 'All four' }
	];
	const activationOptions: { value: NetActivation; label: string }[] = [
		{ value: 'sigmoid', label: 'Sigmoid (slide 9)' },
		{ value: 'relu', label: 'ReLU' },
		{ value: 'linear', label: 'None (linear)' }
	];

	const diagramLabel = $derived(
		`The 2-2-1 network of slide 9 on input (${trace?.input.join(', ')}). ${
			trace
				? trace.layers
						.flat()
						.filter((t) => known.has(`${t.layer + 1}:${t.index}`))
						.map((t) => `${t.name} = ${valueText(t.passed, cfg.round)}`)
						.join(', ') || 'No neuron computed yet.'
				: ''
		}`
	);

	// Layer sizes (slide 7)
	// The text as typed; it follows the saved sizes when they change from elsewhere.
	let sizesText = $derived(cfg.sizes);
	const sizesParsed = $derived(parseLayerSizes(sizesText));
	const sizes = $derived(parseLayerSizes(cfg.sizes).sizes ?? [3, 4, 4, 1]);
	const counts = $derived(parameterCount(sizes));
	const bigLayout = $derived(
		layoutNetwork(sizes, {
			width: 460,
			spacing: Math.max(22, Math.min(56, 300 / Math.max(...sizes))),
			radius: 10,
			pad: 18
		})
	);
	function editSizes(value: string) {
		sizesText = value;
		if (parseLayerSizes(value).sizes) cfg.sizes = value;
	}
	const columnTitles = $derived(
		sizes.map((_, l) => (l === 0 ? 'Input' : l === sizes.length - 1 ? 'Output' : `Hidden ${l}`))
	);
</script>

<div class="tab">
	<Panel title="Forward pass" subtitle="slide 9 · 2-2-1 network">
		<div class="controls">
			<SegmentedControl
				label="Input (x1, x2)"
				showLabel
				size="sm"
				options={inputOptions}
				value={cfg.input}
				onchange={(v) => {
					cfg.input = v;
					stepper.set(0);
				}}
			/>
			<div class="row">
				<Select
					label="Activation"
					size="sm"
					options={activationOptions}
					value={cfg.activation}
					onchange={(v) => change(() => (cfg.activation = v))}
				/>
				<Toggle
					label="Round hidden outputs to 2 decimals (as on the slide)"
					checked={cfg.round}
					onchange={(v) => change(() => (cfg.round = v))}
				/>
			</div>
		</div>

		<div class="step-bar">
			<StepControls {stepper} ariaLabel="Forward pass steps" speeds={[0.5, 1, 2, 4]}>
				{#snippet label(i)}{steps[i]
						? describeForwardStep(steps[i], net, cfg.activation, cfg.round)
						: ''}{/snippet}
			</StepControls>
		</div>

		<div class="forward">
			<figure class="diagram">
				<NetworkDiagram
					{layout}
					columnTitles={['inputs', 'hidden', 'output']}
					ariaLabel={diagramLabel}
					{active}
					{known}
					nodeName={(n) =>
						n.layer === 0 ? inputName(net, n.index) : neuronName(net, n.layer - 1, n.index)}
					nodeText={(n) => {
						if (!trace) return null;
						if (n.layer === 0) return formatSlide(trace.input[n.index]);
						if (!known.has(n.key)) return '?';
						const t = trace.layers[n.layer - 1][n.index];
						return valueText(n.layer === 2 ? t.output : t.passed, cfg.round);
					}}
					edgeText={(e) => formatSlide(weightOf(e.layer, e.from, e.to))}
					edgeWeight={(e) => weightOf(e.layer, e.from, e.to)}
					labelAt={labelT}
				/>
				<figcaption>1 = constant input that carries each neuron’s bias</figcaption>
			</figure>
			<div class="side">
				{#if current}
					<p class="formula mono" aria-hidden="true">
						{longName(current, net)}: {neuronFormula(current, cfg.activation, cfg.round)}
					</p>
				{:else if trace}
					<p class="formula mono" aria-hidden="true">
						x1 = {formatSlide(trace.input[0])}, x2 = {formatSlide(trace.input[1])}
					</p>
				{/if}
				{#if cfg.round && slideWeights && cfg.activation === 'sigmoid'}
					<p class="hint">
						The slide rounds H1 and H2 to two decimals before the output layer: 0.90×4.5 +
						0.17×(−5.2) − 2.0 = 1.166, printed 1.17. Without rounding the total is 1.1776; the
						output is 0.76 either way (0.7624 and 0.7645).
						<CitationTag cite={{ deck: 'neural-nets', slide: 9 }} />
					</p>
				{:else if cfg.round}
					<p class="hint">
						H1 and H2 are rounded to two decimals before the output layer uses them, as on the
						slide.
					</p>
				{:else}
					<p class="hint">
						Full precision: every value is passed on unrounded and printed with four decimals.
					</p>
				{/if}
				<Disclosure summary="Edit weights" openSummary="Hide weights" variant="boxed">
					<div class="weights">
						{#each WEIGHT_NAMES as name, i (i)}
							<NumberField
								label={name}
								size="sm"
								value={cfg.weights[i]}
								min={-WEIGHT_LIMIT}
								max={WEIGHT_LIMIT}
								step={0.1}
								onchange={(v) => change(() => (cfg.weights[i] = v))}
							/>
						{/each}
					</div>
					<Button
						size="sm"
						variant="ghost"
						disabled={slideWeights}
						onclick={() => change(() => (cfg.weights = [...SLIDE_WEIGHTS]))}
					>
						{#snippet icon()}<Icon name="reset" />{/snippet}
						The slide’s weights
					</Button>
				</Disclosure>
			</div>
		</div>
	</Panel>

	<Panel
		title="Truth table"
		subtitle={cfg.input === 'all' ? 'filled in as the pass reaches each input' : 'all four inputs'}
	>
		<div class="scroll">
			<table class="truth">
				<thead>
					<tr>
						<th scope="col">x1</th>
						<th scope="col">x2</th>
						<th scope="col">H1</th>
						<th scope="col">H2</th>
						<th scope="col">Output</th>
						<th scope="col">Above 0.5?</th>
						<th scope="col">x1 xor x2</th>
					</tr>
				</thead>
				<tbody>
					{#each rows as r, i (i)}
						{@const show = !done || done.has(i)}
						<tr
							class={{ current: step?.input === i }}
							aria-current={step?.input === i ? 'true' : undefined}
						>
							<td class="mono">{r.x[0]}</td>
							<td class="mono">{r.x[1]}</td>
							<td class="mono">{show ? valueText(r.hidden[0], cfg.round) : '…'}</td>
							<td class="mono">{show ? valueText(r.hidden[1], cfg.round) : '…'}</td>
							<td class="mono strong">{show ? valueText(r.output, cfg.round) : '…'}</td>
							<td>{show ? (r.yes ? 'yes' : 'no') : '…'}</td>
							<td class="mono">{r.xor ? 1 : 0}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if !done || done.size === 4}
			{#if xor}
				<Callout tone="success">
					“Yes” exactly for (0, 1) and (1, 0): the network computes XOR, which no single neuron can
					(slide 5).
				</Callout>
			{:else}
				<Callout tone="warn">
					The yes/no answers are not XOR: the network answers {rows
						.map((r) => (r.yes ? 'yes' : 'no'))
						.join(', ')}
					for (0, 0), (0, 1), (1, 0), (1, 1).
				</Callout>
			{/if}
		{/if}
		<p class="hint">
			Output above 0.5 means “yes” (slide notes). Inputs in the order (0, 0), (0, 1), (1, 0), (1,
			1).
		</p>
	</Panel>

	{#if collapse}
		<Panel title="Without an activation function" subtitle="slide 8">
			<p>
				Each layer is a weighted sum, and a weighted sum of weighted sums is another weighted sum.
				These two layers compute exactly
			</p>
			<p class="formula mono">
				{formatSlide(collapse.w[0], 4)}·x1 + {formatSlide(collapse.w[1], 4)}·x2 + {factor(
					formatSlide(collapse.b, 4)
				)}
			</p>
			<ul class="terms mono">
				<li>w1 = {collapse.wTerms[0]} = {formatSlide(collapse.w[0], 4)}</li>
				<li>w2 = {collapse.wTerms[1]} = {formatSlide(collapse.w[1], 4)}</li>
				<li>b = {collapse.bTerm} = {formatSlide(collapse.b, 4)}</li>
			</ul>
			<p class="hint">
				One weighted sum draws one straight line, so stacking linear layers adds nothing: without an
				activation function the network cannot compute XOR. <CitationTag
					cite={{ deck: 'neural-nets', slide: 8 }}
				/>
			</p>
		</Panel>
	{/if}

	<Panel title="Layers and weights" subtitle="slide 7">
		<div class="sizes">
			<div class="sizes-field">
				<TextField
					label="Layer sizes, input to output"
					value={sizesText}
					mono
					size="sm"
					error={sizesParsed.sizes ? undefined : sizesParsed.diagnostics[0]?.message}
					oninput={(e) => editSizes(e.currentTarget.value)}
				/>
				<p class="count">
					{counts.terms.map(([a, b]) => `${a}×${b}`).join(' + ')} =
					<strong>{counts.weights.toLocaleString('en-US')} weights</strong>, plus {counts.biases} biases
					({(counts.weights + counts.biases).toLocaleString('en-US')} numbers to learn).
				</p>
				<p class="hint">
					Every line in the picture is a weight; each hidden neuron takes all the outputs of the
					layer before it. “Deep” learning = many hidden layers.
				</p>
			</div>
			<NetworkDiagram
				layout={bigLayout}
				{columnTitles}
				ariaLabel="A fully connected network with layer sizes {sizes.join(
					', '
				)}: {counts.weights} weights."
				maxWidth={460}
			/>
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
		gap: var(--space-3) var(--space-5);
	}
	.step-bar {
		margin: var(--space-4) 0;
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
	.forward {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 960px) {
		.forward {
			grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		}
	}
	.diagram {
		margin: 0;
	}
	figcaption {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-style: italic;
		text-align: center;
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.formula {
		margin: 0;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.weights {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
		gap: var(--space-2) var(--space-3);
		margin-bottom: var(--space-2);
	}
	.scroll {
		overflow-x: auto;
		margin-bottom: var(--space-3);
	}
	.truth {
		font-size: var(--text-sm);
	}
	.truth th,
	.truth td {
		padding: 4px 14px 4px 0;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	.truth th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.truth tr.current td {
		background: var(--active-soft);
	}
	.strong {
		font-weight: 700;
	}
	.terms {
		margin: var(--space-2) 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.sizes {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 900px) {
		.sizes {
			grid-template-columns: minmax(0, 4fr) minmax(0, 5fr);
		}
	}
	.sizes-field {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		max-width: 28rem;
	}
	.count {
		margin: 0;
		font-size: var(--text-sm);
	}
</style>
