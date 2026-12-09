<script lang="ts">
	import { tick } from 'svelte';
	import {
		Badge,
		Button,
		Callout,
		CitationTag,
		Disclosure,
		Icon,
		Kbd,
		NumberField,
		Panel,
		PresetMenu,
		RichText,
		SegmentedControl,
		Select,
		StepControls,
		Stepper,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import {
		ACTIVATIONS,
		BOOLEAN_FUNCTIONS,
		BOOLEAN_INPUTS,
		MAX_ALPHA,
		MIN_ALPHA,
		booleanExamples,
		checkNeuron,
		checkPoints,
		expressionOf,
		formatNumber,
		formatSign,
		formatVector,
		functionOf,
		neuronOutput,
		separatingLine,
		toggleOutput,
		trainPerceptron
	} from '$lib/theory/neural';
	import { tool } from '$lib/tools/catalog/neuron';
	import { toolLink } from '$lib/tools/links';
	import EpochTable from '$lib/tools/neuron/EpochTable.svelte';
	import LinePlot from '$lib/tools/neuron/LinePlot.svelte';
	import NeuronDiagram from '$lib/tools/neuron/NeuronDiagram.svelte';
	import NeuronTable from '$lib/tools/neuron/NeuronTable.svelte';
	import RuleBoxes from '$lib/tools/neuron/RuleBoxes.svelte';
	import { NOTES, QUESTIONS } from '$lib/tools/neuron/content';
	import {
		describePerceptronRun,
		describePerceptronStep,
		neuronFormula,
		neuronVerdict,
		outputText
	} from '$lib/tools/neuron/describe';
	import {
		NEURON_PRESETS,
		matchSection,
		matchesPreset,
		presetById,
		type NeuronPreset,
		type NeuronSection
	} from '$lib/tools/neuron/presets';
	import {
		LINE_LIMIT,
		completeNeuronState,
		defaultNeuronState,
		isSavedNeuronState,
		type NeuronActivation,
		type SavedNeuronState,
		type NeuronScenario
	} from '$lib/tools/neuron/state';
	import {
		lineText,
		perceptronStepCount,
		perceptronView,
		subscriptNames
	} from '$lib/tools/neuron/view';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultNeuronState();

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	let x = $state([...initial.x]);
	let w = $state([...initial.w]);
	let b = $state(initial.b);
	let activation = $state<NeuronActivation>(initial.activation);
	let table = $state(initial.table);
	let lineW1 = $state(initial.lineW1);
	let lineW2 = $state(initial.lineW2);
	let lineB = $state(initial.lineB);
	let alpha = $state(initial.alpha);
	let startW1 = $state(initial.startW1);
	let startW2 = $state(initial.startW2);
	let startB = $state(initial.startB);
	/** The preset last loaded, for the check mark in the menu while it still matches. */
	let loaded = $state<string | null>(null);

	const scenario = $derived<NeuronScenario>({
		x: [...x],
		w: [...w],
		b,
		activation,
		table,
		lineW1,
		lineW2,
		lineB,
		alpha,
		startW1,
		startW2,
		startB
	});

	// ------------------------------------------------------------------
	// A single neuron
	// ------------------------------------------------------------------

	const neuron = $derived({ w: [...w], b, activation });
	const neuronProblems = $derived(checkNeuron(neuron, x));
	const result = $derived(neuronOutput(neuron, x));
	const formula = $derived(neuronFormula(neuron, x, result));
	const verdict = $derived(neuronVerdict(neuron, result));

	// ------------------------------------------------------------------
	// One straight line
	// ------------------------------------------------------------------

	const examples = $derived(booleanExamples(table));
	const named = $derived(functionOf(table));
	const fnName = $derived(named ? named.name : subscriptNames(expressionOf(table)));
	const lineChecks = $derived(checkPoints(examples, [lineW1, lineW2], lineB));
	const lineRight = $derived(lineChecks.filter((c) => c.correct).length);
	const separator = $derived(separatingLine(examples));

	// ------------------------------------------------------------------
	// Perceptron learning rule (recomputed when its inputs change, not per step)
	// ------------------------------------------------------------------

	const run = $derived(trainPerceptron({ examples, w: [startW1, startW2], b: startB, alpha }));
	const stepper = new Stepper(() => perceptronStepCount(run), { speed: 1.5 });
	const step = $derived(stepper.index);
	const view = $derived(perceptronView(run, { w: [startW1, startW2], b: startB }, step));
	const atEnd = $derived(stepper.total > 1 && stepper.atEnd);

	syncToHash<SavedNeuronState>(() => ({ ...scenario, step }), {
		validate: isSavedNeuronState,
		onLoad(saved) {
			const s = completeNeuronState(saved);
			load(s);
			stepper.set(s.step);
			loaded = saved.preset ?? null;
		}
	});

	function load(s: NeuronScenario) {
		stepper.pause();
		x = [...s.x];
		w = [...s.w];
		b = s.b;
		activation = s.activation;
		table = s.table;
		lineW1 = s.lineW1;
		lineW2 = s.lineW2;
		lineB = s.lineB;
		alpha = s.alpha;
		startW1 = s.startW1;
		startW2 = s.startW2;
		startB = s.startB;
	}

	/** Applies a change to the perceptron's inputs; a run shown at its end stays at its end. */
	function change(apply: () => void) {
		const end = stepper.total > 1 && stepper.atEnd;
		apply();
		if (end) stepper.last();
	}

	const sectionPreset = (section: NeuronSection) => matchSection(section, scenario) ?? null;
	const neuronPreset = $derived(sectionPreset('neuron'));
	const linePreset = $derived(sectionPreset('line'));
	const learnPreset = $derived(sectionPreset('learn'));
	const selected = $derived.by(() => {
		const p = presetById(loaded);
		return p && matchesPreset(p, scenario) ? p.id : null;
	});

	let sections: Record<NeuronSection, HTMLElement | undefined> = $state({
		neuron: undefined,
		line: undefined,
		learn: undefined
	});

	async function loadPreset(p: Preset<Partial<NeuronScenario>>) {
		const preset = p as NeuronPreset;
		load({ ...scenario, ...preset.value });
		stepper.set(0);
		loaded = preset.id;
		await tick();
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		sections[preset.section]?.scrollIntoView({
			block: 'start',
			behavior: reduce ? 'auto' : 'smooth'
		});
	}

	function openPreset(id: string) {
		const p = presetById(id);
		if (p) void loadPreset(p);
	}

	// ------------------------------------------------------------------
	// Controls
	// ------------------------------------------------------------------

	const activationOptions: { value: NeuronActivation; label: string; title: string }[] = [
		{ value: 'sgn', label: 'sgn', title: ACTIVATIONS.sgn.formulaLabel },
		{ value: 'sigmoid', label: 'Sigmoid', title: ACTIVATIONS.sigmoid.formulaLabel },
		{ value: 'relu', label: 'ReLU', title: ACTIVATIONS.relu.formulaLabel }
	];

	const functionOptions = $derived([
		...BOOLEAN_FUNCTIONS.map((f) => ({
			value: f.table,
			label: `${f.name} (${subscriptNames(f.expression)})`
		})),
		...(named
			? []
			: [{ value: table, label: `${subscriptNames(expressionOf(table))} (outputs ${table})` }])
	]);

	function setTable(next: string) {
		change(() => (table = next));
	}

	function useSeparator() {
		if (!separator) return;
		lineW1 = separator.w[0];
		lineW2 = separator.w[1];
		lineB = separator.b;
	}

	const lineLabel = $derived(
		`Plot of ${fnName}: x₂ across, x₁ up. ${BOOLEAN_INPUTS.map(
			(p, i) =>
				`(${p[0]}, ${p[1]}) output ${table[i]}, ${lineChecks[i].correct ? 'right' : 'wrong'}`
		).join('; ')}. Line ${lineText(lineW1, lineW2, lineB, (v) => formatNumber(v))}.`
	);
	const learnLabel = $derived(
		`The perceptron's line after this step: ${lineText(view.w[0], view.w[1], view.b, (v) =>
			formatNumber(v, 4)
		)}.`
	);

	const networkLink = $derived(toolLink('neural-network', { preset: 'slide-9' }));
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={NEURON_PRESETS} {selected} onselect={loadPreset} align="end" />
	{/snippet}

	<div class="tool">
		<div bind:this={sections.neuron} class="anchor">
			<Panel title="Neuron output" subtitle="activation(w·x + b)">
				<div class="neuron">
					<div class="col">
						<SegmentedControl
							label="Activation"
							showLabel
							size="sm"
							options={activationOptions}
							value={activation}
							onchange={(v) => (activation = v)}
						/>
						<p class="hint"><RichText text={ACTIVATIONS[activation].formula} />.</p>
						<NeuronTable
							bind:x
							bind:w
							bind:b
							{result}
							outputText={outputText(activation, result.output)}
						/>
					</div>
					<div class="col">
						<NeuronDiagram {x} {w} {b} {activation} total={result.total} output={result.output} />
						{#if neuronProblems.length}
							<Callout tone="error">{neuronProblems[0].message}</Callout>
						{:else}
							<p class="formula mono" aria-live="polite">{formula}</p>
							<p class="verdict">{verdict}</p>
						{/if}
						<p class="hint">
							Each input times its weight, plus the bias (a weight on the constant input 1), then
							the activation. Sigmoid outputs are printed with two decimals and totals with up to
							two, as on slide 9.
						</p>
					</div>
				</div>
				{#if neuronPreset}
					<div class="preset-note">
						<p><strong>{neuronPreset.label}.</strong> {neuronPreset.description}</p>
						{#if neuronPreset.cite}<CitationTag cite={neuronPreset.cite} />{/if}
					</div>
				{/if}
				{#if networkLink}
					<p class="link">
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
						<a href={networkLink}>The slide 9 network: H1, H2, and the output, neuron by neuron</a>
					</p>
				{/if}
			</Panel>
		</div>

		<div bind:this={sections.line} class="anchor">
			<Panel title="One straight line" subtitle="{fnName} · sgn(w₁·x₁ + w₂·x₂ + b)">
				<div class="line">
					<figure class="plot">
						<LinePlot
							{table}
							w1={lineW1}
							w2={lineW2}
							b={lineB}
							label={lineLabel}
							ontoggle={(i) => setTable(toggleOutput(table, i))}
						/>
						<figcaption>
							<span class="key"><span class="swatch fire"></span> sgn = +1 side</span>
							<span class="key"><span class="dot one"></span> output 1</span>
							<span class="key"><span class="dot zero"></span> output 0</span>
							<span class="key"><span class="ring right"></span> right</span>
							<span class="key"><span class="ring wrong"></span> wrong</span>
						</figcaption>
					</figure>
					<div class="col">
						<Select
							label="Boolean function"
							size="sm"
							options={functionOptions}
							value={table}
							onchange={setTable}
						/>
						<div class="scroll">
							<table class="truth">
								<caption class="visually-hidden"
									>Truth table of {fnName} and the neuron's answers</caption
								>
								<thead>
									<tr>
										<th scope="col">x₁</th>
										<th scope="col">x₂</th>
										<th scope="col">output</th>
										<th scope="col">w·x + b</th>
										<th scope="col">sgn</th>
										<th scope="col"><span class="visually-hidden">Result</span></th>
									</tr>
								</thead>
								<tbody>
									{#each BOOLEAN_INPUTS as p, i (i)}
										{@const c = lineChecks[i]}
										<tr>
											<td class="mono">{p[0]}</td>
											<td class="mono">{p[1]}</td>
											<td>
												<button
													type="button"
													class="flip mono"
													aria-label="Output for ({p[0]}, {p[1]}): {table[i]}. Change to {table[
														i
													] === '1'
														? 0
														: 1}"
													onclick={() => setTable(toggleOutput(table, i))}>{table[i]}</button
												>
											</td>
											<td class="mono">{formatNumber(c.total)}</td>
											<td class="mono">{formatSign(c.prediction)}</td>
											<td>
												<Badge tone={c.correct ? 'accept' : 'reject'}
													>{c.correct ? 'right' : 'wrong'}</Badge
												>
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
						<p class="hint">
							Output 1 is the label +1 and output 0 is −1. The outputs can be changed with the
							buttons or by clicking the points.
						</p>
						<div class="fields">
							<NumberField
								label="w₁"
								bind:value={lineW1}
								min={-LINE_LIMIT}
								max={LINE_LIMIT}
								step={0.1}
								size="sm"
							/>
							<NumberField
								label="w₂"
								bind:value={lineW2}
								min={-LINE_LIMIT}
								max={LINE_LIMIT}
								step={0.1}
								size="sm"
							/>
							<NumberField
								label="b"
								bind:value={lineB}
								min={-LINE_LIMIT}
								max={LINE_LIMIT}
								step={0.1}
								size="sm"
							/>
						</div>
						<p class="line-eq">
							Line: <span class="mono"
								>{lineText(lineW1, lineW2, lineB, (v) => formatNumber(v))}</span
							>. It gets {lineRight} of 4 points right.
						</p>
						{#if separator && separator.margin === Infinity}
							<Callout tone="success">
								{fnName} gives the same output for every input: no line is needed (w = (0, 0), b = {formatNumber(
									separator.b
								)}).
								<Button size="sm" variant="ghost" onclick={useSeparator}>
									{#snippet icon()}<Icon name="target" />{/snippet}
									Use these weights
								</Button>
							</Callout>
						{:else if separator}
							<Callout tone="success">
								{fnName} is linearly separable: for example
								<span class="mono"
									>{lineText(separator.w[0], separator.w[1], separator.b, (v) =>
										formatNumber(v)
									)}</span
								>.
								<Button size="sm" variant="ghost" onclick={useSeparator}>
									{#snippet icon()}<Icon name="target" />{/snippet}
									Use this line
								</Button>
							</Callout>
						{:else}
							<Callout tone="warn">
								No single straight line separates the 1s of {fnName} from its 0s, so one neuron cannot
								compute it. Two layers can: the XOR network of slide 9.
							</Callout>
						{/if}
					</div>
				</div>
				{#if linePreset}
					<div class="preset-note">
						<p><strong>{linePreset.label}.</strong> {linePreset.description}</p>
						{#if linePreset.cite}<CitationTag cite={linePreset.cite} />{/if}
					</div>
				{/if}
			</Panel>
		</div>

		<div
			bind:this={sections.learn}
			class="anchor learn"
			tabindex="-1"
			{@attach stepperKeys(stepper)}
		>
			<Panel title="Perceptron learning rule" subtitle="{fnName} · α = {formatNumber(alpha, 4)}">
				<div class="settings">
					<NumberField
						label="Learning rate α"
						value={alpha}
						min={MIN_ALPHA}
						max={MAX_ALPHA}
						step={0.1}
						size="sm"
						onchange={(v) => change(() => (alpha = v))}
					/>
					<NumberField
						label="Start w₁"
						value={startW1}
						min={-LINE_LIMIT}
						max={LINE_LIMIT}
						step={0.5}
						size="sm"
						onchange={(v) => change(() => (startW1 = v))}
					/>
					<NumberField
						label="Start w₂"
						value={startW2}
						min={-LINE_LIMIT}
						max={LINE_LIMIT}
						step={0.5}
						size="sm"
						onchange={(v) => change(() => (startW2 = v))}
					/>
					<NumberField
						label="Start b"
						value={startB}
						min={-LINE_LIMIT}
						max={LINE_LIMIT}
						step={0.5}
						size="sm"
						onchange={(v) => change(() => (startB = v))}
					/>
				</div>
				<Disclosure summary="Conventions" openSummary="Hide conventions">
					<ul class="conventions">
						<li>
							Training examples: the four rows of the truth table above ({fnName}), visited in the
							order (0, 0), (0, 1), (1, 0), (1, 1) in every epoch. Output 1 is the label y = +1,
							output 0 is y = −1.
						</li>
						<li>
							y′ = sgn(w·x + b) is +1 only when the total is above 0 (slide 3), so a total of 0
							gives −1.
						</li>
						<li>
							The weights start at the values set here (0 by default); the slide starts from random
							weights.
						</li>
						<li>
							The bias is nudged like a weight on the constant input 1: b ← b + α(y − y′). The slide
							shows only the update of w.
						</li>
						<li>
							Training stops after an epoch with no mistakes, when an epoch ends with weights an
							earlier epoch ended with (from then on the epochs repeat), or after 30 epochs.
						</li>
					</ul>
				</Disclosure>

				<div class="step-bar">
					<StepControls {stepper} ariaLabel="Perceptron steps" speeds={[0.5, 1, 2, 4, 8]}>
						{#snippet label(i)}{describePerceptronStep(run, i)}{/snippet}
					</StepControls>
				</div>

				{#each run.diagnostics as d, i (i)}
					<Callout tone="error">{d.message}</Callout>
				{/each}

				<RuleBoxes step={view.current} {alpha} />

				<div class="learn-views">
					<figure class="plot">
						<LinePlot
							{table}
							w1={view.w[0]}
							w2={view.w[1]}
							b={view.b}
							current={view.current?.example ?? null}
							label={learnLabel}
						/>
						<figcaption class="weights mono">
							w = {formatVector(view.w, 4)}, b = {formatNumber(view.b, 4)}
						</figcaption>
					</figure>
					<EpochTable {view} />
				</div>

				{#if atEnd}
					<p class={['result', run.stop === 'converged' ? 'ok' : 'bad']} role="status">
						{describePerceptronRun(run, fnName)}
					</p>
				{/if}
				{#if learnPreset}
					<div class="preset-note">
						<p><strong>{learnPreset.label}.</strong> {learnPreset.description}</p>
						{#if learnPreset.cite}<CitationTag cite={learnPreset.cite} />{/if}
					</div>
				{/if}
				<p class="keys">
					With focus in this panel: <Kbd>←</Kbd>
					<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
					<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
				</p>
			</Panel>
		</div>

		<Panel title="From the slides">
			<div class="notes">
				{#each NOTES as note (note.id)}
					<section class="note" aria-labelledby="note-{note.id}">
						<h3 id="note-{note.id}">{note.title}</h3>
						<CitationTag cite={note.cite} />
						<ul>
							{#each note.points as point, i (i)}
								<li>{point}</li>
							{/each}
						</ul>
						{#if note.preset}
							{@const p = note.preset}
							<Button size="sm" variant="ghost" onclick={() => openPreset(p.id)}>
								{#snippet icon()}<Icon name="play" />{/snippet}
								Load “{p.label}”
							</Button>
						{/if}
					</section>
				{/each}
			</div>
		</Panel>

		<Panel title="Questions from the slides">
			<div class="questions">
				{#each QUESTIONS as q (q.id)}
					<div class="question">
						<p class="q">{q.question}</p>
						<CitationTag cite={q.cite} />
						<Disclosure openSummary="Hide answer">
							<p>{q.answer}</p>
							{#if q.preset}
								{@const p = q.preset}
								<Button size="sm" onclick={() => openPreset(p.id)}>
									{#snippet icon()}<Icon name="play" />{/snippet}
									Load “{p.label}”
								</Button>
							{/if}
						</Disclosure>
					</div>
				{/each}
			</div>
		</Panel>
	</div>
</ToolPage>

<style>
	.tool {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.anchor {
		scroll-margin-top: calc(56px + var(--space-3));
		min-width: 0;
	}
	.learn:focus {
		outline: none;
	}
	.neuron,
	.line {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 900px) {
		.neuron {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		}
		.line {
			grid-template-columns: minmax(0, 320px) minmax(0, 1fr);
		}
	}
	.col {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.formula {
		margin: 0;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.verdict {
		margin: 0;
		font-size: var(--text-sm);
	}
	.preset-note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		margin-top: var(--space-4);
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accent);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accent-soft);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.preset-note p {
		margin: 0;
	}
	.link {
		margin: var(--space-3) 0 0;
		font-size: var(--text-sm);
	}
	.plot {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-2);
		margin: 0;
		min-width: 0;
	}
	figcaption {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--space-1) var(--space-3);
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.swatch {
		width: 14px;
		height: 10px;
		border: 1px solid var(--border-strong);
		background: var(--accent-soft);
	}
	.dot {
		width: 10px;
		height: 10px;
		border: 2px solid var(--text);
		border-radius: 50%;
	}
	.dot.one {
		background: var(--text);
	}
	.dot.zero {
		background: var(--surface);
	}
	.ring {
		width: 12px;
		height: 12px;
		border: 2px solid var(--accept);
		border-radius: 50%;
	}
	.ring.wrong {
		border: 2px dashed var(--reject);
	}
	.scroll {
		overflow-x: auto;
	}
	.truth {
		font-size: var(--text-sm);
	}
	.truth th,
	.truth td {
		padding: 3px 10px 3px 0;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	.truth th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.flip {
		min-width: 2.2rem;
		padding: 1px 8px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--text);
		font-weight: 700;
		cursor: pointer;
	}
	.flip:hover {
		background: var(--surface-2);
	}
	.fields,
	.settings {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-3);
	}
	.settings {
		margin-bottom: var(--space-3);
	}
	.line-eq {
		margin: 0;
		font-size: var(--text-sm);
	}
	.conventions {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.step-bar {
		margin: var(--space-3) 0;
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
	.learn-views {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
		margin-top: var(--space-4);
	}
	@media (min-width: 900px) {
		.learn-views {
			grid-template-columns: minmax(0, 320px) minmax(0, 1fr);
		}
	}
	.weights {
		font-size: var(--text-sm);
		color: var(--text);
	}
	.result {
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
		font-size: var(--text-sm);
	}
	.result.bad {
		border-left-color: var(--reject);
		background: var(--reject-soft);
	}
	.keys {
		margin: var(--space-3) 0 0;
		color: var(--text-3);
		font-size: var(--text-sm);
		line-height: 1.8;
	}
	@media (hover: none) {
		.keys {
			display: none;
		}
	}
	.notes {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
	}
	@media (min-width: 900px) {
		.notes {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (min-width: 1280px) {
		.notes {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
	}
	.note h3 {
		margin: 0;
		font-size: var(--text-lg);
	}
	.note ul {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.note li + li {
		margin-top: var(--space-1);
	}
	.questions {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4) var(--space-5);
	}
	@media (min-width: 900px) {
		.questions {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.question {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		min-width: 0;
	}
	.q {
		margin: 0;
		font-weight: 500;
	}
	.question :global(.disclosure) {
		align-self: stretch;
	}
	.question :global(.content) {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
	}
	.question :global(.content p) {
		margin: 0;
		font-size: var(--text-sm);
	}
</style>
