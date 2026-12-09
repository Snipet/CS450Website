<!--
@component
Neuron practice in two parts. 1: a neuron's inputs, weights, bias and
activation (sgn, sigmoid or ReLU); the answers are the total w·x + b and the
output. 2: either a Boolean function's truth table (is it linearly
separable, and which weights make a sgn neuron compute it) or a sgn neuron's
weights (its output for each input, and whether it computes AND, OR, or
neither). "Show answer" works out every part and links to the neuron tool.
-->
<script lang="ts">
	import RichText from '$lib/components/ui/RichText.svelte';
	import { plainText } from '$lib/components/ui/rich-text';
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import Select from '$lib/components/ui/Select.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import LinePlot from '$lib/tools/neuron/LinePlot.svelte';
	import NeuronDiagram from '$lib/tools/neuron/NeuronDiagram.svelte';
	import { neuronFormula, neuronVerdict } from '$lib/tools/neuron/describe';
	import { toolLink } from '$lib/tools/links';
	import { ACTIVATIONS, BOOLEAN_INPUTS, formatSlide } from '$lib/theory/neural';
	import { feedbackTone } from './answers';
	import BooleanPoints from './BooleanPoints.svelte';
	import {
		DRILL_ACTIVATIONS,
		functionRows,
		functionText,
		gradeNeuron,
		inputText,
		neuronDrill,
		neuronFeedback,
		pointsByOutput,
		productTexts,
		sigmoidWork,
		totalWork,
		weightsText,
		type DrillActivation,
		type FunctionChoice,
		type NeuronAnswer,
		type NeuronGrade
	} from './neuron-drill';

	type YesNo = '' | 'yes' | 'no';
	type Sign = '' | '+1' | '-1';

	let choice = $state<'any' | DrillActivation>('any');
	let seed = $state(1);
	let total = $state('');
	let output = $state('');
	let separable = $state<YesNo>('');
	let w1 = $state('');
	let w2 = $state('');
	let b = $state('');
	let outputs = $state<Sign[]>(['', '', '', '']);
	let fn = $state<FunctionChoice | ''>('');
	let grade = $state<NeuronGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(neuronDrill(seed, choice === 'any' ? undefined : choice));
	const out = $derived(drill.output);
	const part = $derived(drill.line);
	const name = $derived(ACTIVATIONS[out.activation].name);

	const activationOptions = [
		{ value: 'any' as const, label: 'Any' },
		...DRILL_ACTIVATIONS.map((a) => ({ value: a, label: ACTIVATIONS[a].label }))
	];
	const yesNo = [
		{ value: 'yes' as const, label: 'Yes' },
		{ value: 'no' as const, label: 'No' }
	];
	const signs = [
		{ value: '+1' as const, label: '+1' },
		{ value: '-1' as const, label: '−1' }
	];
	const functions = [
		{ value: 'and' as const, label: 'x₁ AND x₂' },
		{ value: 'or' as const, label: 'x₁ OR x₂' },
		{ value: 'neither' as const, label: 'Neither' }
	];

	const rule = $derived(
		out.activation === 'sgn'
			? 'sgn gives +1 if the total is above 0, else −1, so a total of exactly 0 gives −1.'
			: out.activation === 'sigmoid'
				? 'sigmoid(z) = 1 / (1 + e^{−z}); write the output with two decimals.'
				: 'ReLU(z) = max(0, z).'
	);

	const outputHref = $derived(
		toolLink('neuron', { x: out.x, w: out.w, b: out.b, activation: out.activation })
	);
	const lineHref = $derived.by(() => {
		if (part.kind === 'function')
			return toolLink('neuron', {
				table: part.table,
				lineW1: part.w[0],
				lineW2: part.w[1],
				lineB: part.b
			});
		if (part.line)
			return toolLink('neuron', {
				table: part.table,
				lineW1: part.line.w[0],
				lineW2: part.line.w[1],
				lineB: part.line.b
			});
		return toolLink('neuron', { table: part.table });
	});

	function answer(): NeuronAnswer {
		return {
			total,
			output,
			separable: separable === '' ? null : separable === 'yes',
			w1,
			w2,
			b,
			outputs: outputs.map((o) => (o === '' ? null : o === '+1' ? 1 : -1)),
			fn: fn === '' ? null : fn
		};
	}

	function changed() {
		grade = null;
	}

	function reset() {
		total = '';
		output = '';
		separable = '';
		w1 = '';
		w2 = '';
		b = '';
		outputs = ['', '', '', ''];
		fn = '';
		grade = null;
		revealed = false;
	}

	const lines = $derived(grade ? neuronFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const weightsWrong = $derived(grade?.weights?.status === 'wrong');
	const wrongOutputs = $derived(new Set(grade?.outputs?.wrong ?? []));
	const invalid = (wrong: boolean) => (wrong ? ('true' as const) : undefined);

	/** Function part: the rows and the inputs whose total is exactly 0. */
	const rows = $derived(part.kind === 'function' ? functionRows(part.w, part.b) : []);
	const ties = $derived(rows.filter((r) => r.total === 0).map((r) => r.input));
	const lineRows = $derived(
		part.kind === 'separable' && part.line ? functionRows(part.line.w, part.line.b) : []
	);
</script>

<div class="drill">
	<div class="controls">
		<Select
			label="Activation"
			options={activationOptions}
			bind:value={choice}
			size="sm"
			inline
			onchange={reset}
		/>
		<Button
			size="sm"
			onclick={() => {
				seed++;
				reset();
			}}
		>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			grade = gradeNeuron(drill, answer());
		}}
	>
		<fieldset>
			<legend>1. Neuron output</legend>
			<p class="prompt">
				A neuron with these inputs, weights and bias computes Output = {name}(w·x + b), the bias
				being a weight on the constant input 1. What is the total w·x + b, and what does the neuron
				output?
			</p>
			<p class="rules">
				<RichText text={rule} />
				{out.activation === 'sgn'
					? 'The total counts within 0.005 of the exact value.'
					: 'Each answer counts within 0.005 of the exact value.'}
			</p>
			<div class="table-wrap">
				<table class="given">
					<caption class="visually-hidden">Inputs, weights and bias of the neuron</caption>
					<thead>
						<tr>
							<td></td>
							<th scope="col">input x<sub>i</sub></th>
							<th scope="col">weight w<sub>i</sub></th>
						</tr>
					</thead>
					<tbody>
						{#each out.x as v, i (i)}
							<tr>
								<th scope="row">x<sub>{i + 1}</sub></th>
								<td>{formatSlide(v)}</td>
								<td>{formatSlide(out.w[i])}</td>
							</tr>
						{/each}
						<tr>
							<th scope="row">bias b</th>
							<td class="muted">1</td>
							<td>{formatSlide(out.b)}</td>
						</tr>
					</tbody>
				</table>
			</div>
			<div class="fields">
				<div class="num">
					<TextField
						label="w·x + b"
						bind:value={total}
						size="sm"
						mono
						inputmode="decimal"
						aria-invalid={invalid(grade?.total.status === 'wrong')}
						oninput={changed}
					/>
				</div>
				<div class="num">
					<TextField
						label="Output ({name})"
						bind:value={output}
						size="sm"
						mono
						inputmode="decimal"
						aria-invalid={invalid(grade?.output.status === 'wrong')}
						oninput={changed}
					/>
				</div>
			</div>
		</fieldset>

		<fieldset>
			<legend>2. One straight line</legend>
			{#if part.kind === 'separable'}
				<p class="prompt">
					A Boolean function of x<sub>1</sub> and x<sub>2</sub> has this truth table. Can a single neuron
					compute it: is it linearly separable? If it is, give weights and a bias for a sgn neuron that
					outputs +1 where the function is 1 and −1 where it is 0.
				</p>
				<p class="rules">
					The plot puts x<sub>2</sub> across and x<sub>1</sub> up, as on slide 5: a filled dot is output
					1, an open dot output 0. sgn gives +1 only for a total above 0. Any weights that give every
					output count.
				</p>
				<div class="pair">
					<table class="truth">
						<caption class="visually-hidden">Truth table of the function</caption>
						<thead>
							<tr>
								<th scope="col">x<sub>1</sub></th>
								<th scope="col">x<sub>2</sub></th>
								<th scope="col">output</th>
							</tr>
						</thead>
						<tbody>
							{#each BOOLEAN_INPUTS as p, i (i)}
								<tr><td>{p[0]}</td><td>{p[1]}</td><td class="strong">{part.table[i]}</td></tr>
							{/each}
						</tbody>
					</table>
					<BooleanPoints
						table={part.table}
						label="The four inputs on the slide 5 axes: {BOOLEAN_INPUTS.map(
							(p, i) => `(${p[0]}, ${p[1]}) output ${part.table[i]}`
						).join(', ')}"
					/>
				</div>
				<SegmentedControl
					label="Linearly separable?"
					showLabel
					options={yesNo}
					bind:value={separable}
					size="sm"
					onchange={changed}
				/>
				<div class="fields" role="group" aria-label="Weights and bias of a sgn neuron">
					<div class="num short">
						<TextField
							label="w₁"
							bind:value={w1}
							size="sm"
							mono
							inputmode="decimal"
							aria-invalid={invalid(weightsWrong)}
							oninput={changed}
						/>
					</div>
					<div class="num short">
						<TextField
							label="w₂"
							bind:value={w2}
							size="sm"
							mono
							inputmode="decimal"
							aria-invalid={invalid(weightsWrong)}
							oninput={changed}
						/>
					</div>
					<div class="num short">
						<TextField
							label="b"
							bind:value={b}
							size="sm"
							mono
							inputmode="decimal"
							aria-invalid={invalid(weightsWrong)}
							oninput={changed}
						/>
					</div>
				</div>
			{:else}
				<p class="prompt">
					A sgn neuron with w<sub>1</sub> = {formatSlide(part.w[0])}, w<sub>2</sub> = {formatSlide(
						part.w[1]
					)} and b = {formatSlide(part.b)}. What does it output for each input, and which function
					is it: x<sub>1</sub> AND x<sub>2</sub>, x<sub>1</sub> OR x<sub>2</sub>, or neither?
				</p>
				<p class="rules">
					sgn gives +1 if w<sub>1</sub>·x<sub>1</sub> + w<sub>2</sub>·x<sub>2</sub> + b is above 0, else
					−1 (a total of exactly 0 gives −1). Output +1 stands for 1 (true), −1 for 0 (false).
				</p>
				<div class="outputs">
					{#each BOOLEAN_INPUTS as p, i (i)}
						<div class={['output-row', { wrong: wrongOutputs.has(i) }]}>
							<span class="mono">x<sub>1</sub> = {p[0]}, x<sub>2</sub> = {p[1]}</span>
							<SegmentedControl
								label="Output for {inputText(i)}"
								options={signs}
								bind:value={outputs[i]}
								size="sm"
								onchange={changed}
							/>
						</div>
					{/each}
				</div>
				<SegmentedControl
					label="Function"
					showLabel
					options={functions}
					bind:value={fn}
					size="sm"
					onchange={changed}
				/>
			{/if}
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
			<h4>1. Neuron output</h4>
			<NeuronDiagram
				x={out.x}
				w={out.w}
				b={out.b}
				activation={out.activation}
				total={out.result.total}
				output={out.result.output}
			/>
			<p>
				Each input times its weight, and the bias as a weight on the constant input 1:
				<span class="mono">{productTexts(out).join(', ')}</span>.
				<CitationTag cite={{ deck: 'neural-nets', slide: 9 }} />
			</p>
			<p>Total: <span class="mono">w·x + b = {totalWork(out)}</span>.</p>
			<p class="mono formula">{neuronFormula(out, out.x, out.result)}</p>
			{#if out.activation === 'sigmoid'}
				{@const work = sigmoidWork(out.result.total)}
				<p>
					<span class="mono"
						>sigmoid({work.z}) = 1 / (1 + e<sup>{work.power}</sup>) = 1 / (1 + {work.exp}) = {work.output}</span
					>, written with two decimals.
				</p>
			{/if}
			<p>
				{neuronVerdict(out, out.result)}
				<CitationTag cite={ACTIVATIONS[out.activation].cite} />
			</p>
			{#if outputHref}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" href={outputHref}>
					Open this neuron in the neuron <span class="last"
						>tool <Icon name="arrow-right" size={15} /></span
					>
				</a>
			{/if}

			<h4>2. One straight line</h4>
			{#if part.kind === 'separable'}
				{@const groups = pointsByOutput(part.table)}
				{#if part.line}
					<p>
						<strong>Yes.</strong> The function is <RichText text={functionText(part.table)} />. One
						straight line separates its 1s from its 0s; for example
						<span class="mono"><RichText text={weightsText(part.line.w, part.line.b)} /></span>, the
						line halfway between the two groups of points:
						<CitationTag cite={{ deck: 'neural-nets', slide: 5 }} />
					</p>
					<div class="pair">
						<div class="table-wrap">
							<table>
								<caption class="visually-hidden">The neuron on each input</caption>
								<thead>
									<tr>
										<th scope="col">Input</th>
										<th scope="col">w·x + b</th>
										<th scope="col">sgn</th>
										<th scope="col">Value</th>
									</tr>
								</thead>
								<tbody>
									{#each lineRows as r, i (i)}
										<tr>
											<th scope="row">{r.input}</th>
											<td class="mono work">{r.work}</td>
											<td>{r.output}</td>
											<td>{part.table[i]}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
						<LinePlot
							table={part.table}
							w1={part.line.w[0]}
							w2={part.line.w[1]}
							b={part.line.b}
							label="The line {plainText(
								weightsText(part.line.w, part.line.b)
							)} separates the inputs with output 1 ({groups.ones}) from those with output 0 ({groups.zeros})."
						/>
					</div>
				{:else}
					<p>
						<strong>No.</strong> The function is <RichText text={functionText(part.table)} />. Its
						1s at {groups.ones}
						sit on opposite corners from its 0s at {groups.zeros}, and no single straight line
						splits them, so no weights work. The fix is to combine neurons into layers: {part.table ===
						'0110'
							? 'the slide 9 network computes XOR with one hidden layer.'
							: 'one hidden layer is enough, as the slide 9 network shows for XOR.'}
						<CitationTag cite={{ deck: 'neural-nets', slide: 5 }} />
						<CitationTag cite={{ deck: 'neural-nets', slide: 9 }} />
					</p>
				{/if}
			{:else}
				<div class="pair">
					<div class="table-wrap">
						<table>
							<caption class="visually-hidden">The neuron on each input</caption>
							<thead>
								<tr>
									<th scope="col">Input</th>
									<th scope="col">w·x + b</th>
									<th scope="col">sgn</th>
									<th scope="col">Value</th>
								</tr>
							</thead>
							<tbody>
								{#each rows as r, i (i)}
									<tr>
										<th scope="row">{r.input}</th>
										<td class="mono work">{r.work}</td>
										<td>{r.output}</td>
										<td>{r.value}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					<LinePlot
						table={part.table}
						w1={part.w[0]}
						w2={part.w[1]}
						b={part.b}
						label="The neuron's line {plainText(
							weightsText(part.w, part.b)
						)}; the shaded side gives +1."
					/>
				</div>
				<p>
					{#if ties.length}
						At {ties.join(' and ')} the total is exactly 0, which is not above 0, so the output is −1.
						<CitationTag cite={{ deck: 'neural-nets', slide: 3 }} />
					{/if}
					The outputs for (0, 0), (0, 1), (1, 0), (1, 1) are {part.table.split('').join(', ')}:
					{#if part.answer === 'neither'}
						the neuron computes <RichText text={functionText(part.table)} />, which is neither AND
						(0, 0, 0, 1) nor OR (0, 1, 1, 1).
					{:else}
						the neuron computes <RichText text={functionText(part.table)} />.
					{/if}
					<CitationTag cite={{ deck: 'neural-nets', slide: 5 }} />
				</p>
			{/if}
			{#if lineHref}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" href={lineHref}>
					Open the function and the line in the neuron <span class="last"
						>tool <Icon name="arrow-right" size={15} /></span
					>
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
	legend {
		padding: 0 var(--space-1);
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.prompt,
	.rules {
		margin: 0;
	}
	.rules {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
	}
	.num {
		width: 9rem;
	}
	.num.short {
		width: 5.5rem;
	}
	.pair {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3) var(--space-5);
		max-width: 100%;
	}
	.outputs {
		display: grid;
		gap: 4px;
	}
	.output-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-3);
		padding: 2px 6px;
		border: 1px solid transparent;
		border-radius: var(--radius);
	}
	.output-row.wrong {
		border-color: var(--reject);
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
	.reveal p {
		margin: 0;
	}
	.reveal h4 {
		margin: var(--space-1) 0 0;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.reveal :global(.diagram) {
		margin: 0;
	}
	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-variant-ligatures: none;
	}
	.formula {
		overflow-wrap: anywhere;
	}
	.table-wrap {
		max-width: 100%;
		overflow-x: auto;
	}
	table {
		border-collapse: collapse;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 4px 8px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	@media (max-width: 480px) {
		.reveal {
			padding: var(--space-3);
		}
		table {
			font-size: var(--text-xs);
		}
		th,
		td {
			padding: 3px 5px;
		}
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	tbody th {
		font-weight: 500;
	}
	.given td {
		font-family: var(--font-mono);
		font-variant-ligatures: none;
		text-align: right;
	}
	.given thead th {
		text-align: right;
	}
	.truth td,
	.truth th {
		text-align: center;
	}
	.strong {
		font-weight: 700;
	}
	.muted {
		color: var(--text-3);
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
	td.work {
		white-space: normal;
	}
</style>
