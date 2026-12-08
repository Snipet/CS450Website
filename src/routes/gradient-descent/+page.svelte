<script lang="ts">
	import { tick } from 'svelte';
	import {
		CitationTag,
		Kbd,
		NumberField,
		Panel,
		PresetMenu,
		StepControls,
		Stepper,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import {
		MAX_ALPHA_1D,
		MAX_START,
		MAX_STEPS,
		formatNumber,
		gradientDescent1D
	} from '$lib/theory/neural';
	import { tool } from '$lib/tools/catalog/gradient-descent';
	import { toolLink } from '$lib/tools/links';
	import DescentChart from '$lib/tools/gradient-descent/DescentChart.svelte';
	import { NOTES } from '$lib/tools/gradient-descent/content';
	import { behaviorText, describeDescentStep, sgdText } from '$lib/tools/gradient-descent/describe';
	import {
		DESCENT_PRESETS,
		matchSection,
		matchesPreset,
		presetById,
		type DescentPreset
	} from '$lib/tools/gradient-descent/presets';
	import {
		MAX_EXAMPLES,
		MAX_SGD_EPOCHS,
		completeDescentState,
		defaultDescentState,
		isSavedDescentState,
		type DescentScenario,
		type SavedDescentState
	} from '$lib/tools/gradient-descent/state';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultDescentState();

	let start = $state(initial.start);
	let alpha = $state(initial.alpha);
	let steps = $state(initial.steps);
	let examples = $state(initial.examples);
	let batch = $state(initial.batch);
	let epochs = $state(initial.epochs);
	let loaded = $state<string | null>(null);

	const scenario = $derived<DescentScenario>({ start, alpha, steps, examples, batch, epochs });
	const points = $derived(gradientDescent1D(start, alpha, steps));
	const stepper = new Stepper(() => points.length, { speed: 1.5 });
	const step = $derived(stepper.index);
	const behavior = $derived(behaviorText(alpha));
	const effectiveBatch = $derived(Math.min(batch, examples));

	syncToHash<SavedDescentState>(() => ({ ...scenario, step }), {
		validate: isSavedDescentState,
		onLoad(saved) {
			const s = completeDescentState(saved);
			load(s);
			stepper.set(s.step);
			loaded = saved.preset ?? null;
		}
	});

	function load(s: DescentScenario) {
		stepper.pause();
		start = s.start;
		alpha = s.alpha;
		steps = s.steps;
		examples = s.examples;
		batch = s.batch;
		epochs = s.epochs;
	}

	/** Applies a change to the run; a run shown at its last step stays at its last step. */
	function change(apply: () => void) {
		const end = stepper.total > 1 && stepper.atEnd;
		apply();
		if (end) stepper.last();
	}

	const selected = $derived.by(() => {
		const p = presetById(loaded);
		return p && matchesPreset(p, scenario) ? p.id : null;
	});
	const descentPreset = $derived(matchSection('descent', scenario) ?? null);
	const sgdPreset = $derived(matchSection('sgd', scenario) ?? null);

	let sgdArea = $state<HTMLElement>();
	let runArea = $state<HTMLElement>();

	async function loadPreset(p: Preset<Partial<DescentScenario>>) {
		const preset = p as DescentPreset;
		load({ ...scenario, ...preset.value });
		loaded = preset.id;
		stepper.set(preset.section === 'descent' ? 0 : step);
		await tick();
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		(preset.section === 'sgd' ? sgdArea : runArea)?.scrollIntoView({
			block: 'start',
			behavior: reduce ? 'auto' : 'smooth'
		});
	}

	const num = (v: number) => formatNumber(v, 6);
	const chartLabel = $derived(
		`The loss curve loss = w² and the dots of steps 0 to ${step}: w = ${points
			.slice(0, step + 1)
			.map((p) => num(p.w))
			.join(', ')}.`
	);
	const networkLink = $derived(toolLink('neural-network', { preset: 'train-xor' }));
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={DESCENT_PRESETS} {selected} onselect={loadPreset} align="end" />
	{/snippet}

	<div class="tool">
		<div class="anchor" bind:this={runArea} tabindex="-1" {@attach stepperKeys(stepper)}>
			<Panel title="Each step moves downhill" subtitle="slide 14 · loss = w²">
				<p class="lead">
					The gradient points uphill; step the other way: <span class="mono"
						>w ← w − α · gradient</span
					>. For loss = w² the gradient is 2w, so each step multiplies w by 1 − 2α.
				</p>
				<div class="fields">
					<NumberField
						label="Start w"
						size="sm"
						value={start}
						min={-MAX_START}
						max={MAX_START}
						step={0.1}
						onchange={(v) => change(() => (start = v))}
					/>
					<NumberField
						label="Learning rate α"
						size="sm"
						value={alpha}
						min={0}
						max={MAX_ALPHA_1D}
						step={0.01}
						onchange={(v) => change(() => (alpha = v))}
					/>
					<NumberField
						label="Steps"
						size="sm"
						value={steps}
						min={1}
						max={MAX_STEPS}
						onchange={(v) => change(() => (steps = v))}
					/>
				</div>

				<div class="step-bar">
					<StepControls {stepper} ariaLabel="Gradient descent steps" speeds={[0.5, 1, 2, 4]}>
						{#snippet label(i)}{describeDescentStep(points, alpha, i)}{/snippet}
					</StepControls>
				</div>

				<div class="views">
					<figure class="chart">
						<DescentChart {points} current={step} ariaLabel={chartLabel} />
					</figure>
					<div class="side">
						<p class={['behavior', behavior.kind]}>
							<strong>α = {num(alpha)}</strong>, factor 1 − 2α = {behavior.factor}. {behavior.text}
						</p>
						<div class="scroll">
							<table>
								<thead>
									<tr>
										<th scope="col">Step</th>
										<th scope="col">w</th>
										<th scope="col">loss = w²</th>
										<th scope="col">gradient 2w</th>
									</tr>
								</thead>
								<tbody>
									{#each points as p, i (i)}
										{#if i <= step}
											<tr class={{ current: i === step }}>
												<td>{p.step}</td>
												<td class="mono">{num(p.w)}</td>
												<td class="mono">{num(p.loss)}</td>
												<td class="mono">{num(p.gradient)}</td>
											</tr>
										{/if}
									{/each}
								</tbody>
							</table>
						</div>
					</div>
				</div>
				{#if descentPreset}
					<div class="preset-note">
						<p><strong>{descentPreset.label}.</strong> {descentPreset.description}</p>
						{#if descentPreset.cite}<CitationTag cite={descentPreset.cite} />{/if}
					</div>
				{/if}
				<p class="hint">
					The slide’s chart starts at w = −2.5 (its data) with α = 0.15 (slide notes); the other
					learning rates are computed here.
				</p>
				<p class="keys">
					With focus in this panel: <Kbd>←</Kbd>
					<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
					<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
				</p>
			</Panel>
		</div>

		<div class="anchor" bind:this={sgdArea}>
			<Panel title="Batches and epochs" subtitle="slide 16">
				<dl class="cards">
					<div>
						<dt>Batch</dt>
						<dd>
							A small random chunk of the training data used for one weight update (e.g. 32–256
							examples).
						</dd>
					</div>
					<div>
						<dt>Epoch</dt>
						<dd>One full pass through the training set; training repeats for many epochs.</dd>
					</div>
					<div>
						<dt>Learning rate</dt>
						<dd>How big each step is; chosen by us, not learned (a “hyperparameter”).</dd>
					</div>
				</dl>
				<div class="fields">
					<NumberField
						label="Training examples"
						size="sm"
						bind:value={examples}
						min={1}
						max={MAX_EXAMPLES}
						step={100}
					/>
					<NumberField
						label="Batch size"
						size="sm"
						value={effectiveBatch}
						min={1}
						max={examples}
						onchange={(v) => (batch = v)}
					/>
					<NumberField label="Epochs" size="sm" bind:value={epochs} min={1} max={MAX_SGD_EPOCHS} />
				</div>
				<p class="result" aria-live="polite">{sgdText(examples, effectiveBatch, epochs)}</p>
				<p class="hint">
					Updates per epoch = ⌈examples ÷ batch size⌉. Updating on small random batches instead of
					all the data is noisy, but cheap and fast.
				</p>
				{#if sgdPreset}
					<div class="preset-note">
						<p><strong>{sgdPreset.label}.</strong> {sgdPreset.description}</p>
						{#if sgdPreset.cite}<CitationTag cite={sgdPreset.cite} />{/if}
					</div>
				{/if}
				{#if networkLink}
					<p class="link">
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
						<a href={networkLink}>Train a small network with backpropagation and mini-batches</a>
					</p>
				{/if}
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
					</section>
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
	.anchor:focus {
		outline: none;
	}
	.lead {
		margin: 0 0 var(--space-3);
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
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
	.views {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 900px) {
		.views {
			grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		}
	}
	.chart {
		margin: 0;
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.behavior {
		margin: 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
		font-size: var(--text-sm);
	}
	.behavior.crawls,
	.behavior.oscillates,
	.behavior.stuck {
		border-left-color: var(--active);
		background: var(--active-soft);
	}
	.behavior.bounces,
	.behavior.diverges {
		border-left-color: var(--reject);
		background: var(--reject-soft);
	}
	.scroll {
		overflow-x: auto;
		max-height: 22rem;
		overflow-y: auto;
	}
	table {
		font-size: var(--text-sm);
	}
	th,
	td {
		padding: 3px 14px 3px 0;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	tr.current td {
		background: var(--active-soft);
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
	.hint {
		margin: var(--space-3) 0 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.keys {
		margin: var(--space-2) 0 0;
		color: var(--text-3);
		font-size: var(--text-sm);
		line-height: 1.8;
	}
	@media (hover: none) {
		.keys {
			display: none;
		}
	}
	.cards {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-2);
		margin: 0 0 var(--space-4);
	}
	@media (min-width: 760px) {
		.cards {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.cards div {
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--border);
		border-top: 3px solid var(--info);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	dt {
		font-weight: 700;
	}
	dd {
		margin: 0;
		font-size: var(--text-sm);
	}
	.result {
		margin: var(--space-3) 0 0;
		font-weight: 600;
	}
	.link {
		margin: var(--space-3) 0 0;
		font-size: var(--text-sm);
	}
	.notes {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
	}
	@media (min-width: 900px) {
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
</style>
