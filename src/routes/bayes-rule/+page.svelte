<script lang="ts">
	import {
		Button,
		Callout,
		CitationTag,
		Disclosure,
		Icon,
		Kbd,
		NumberField,
		Panel,
		PresetMenu,
		SegmentedControl,
		StepControls,
		Stepper,
		TextField,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { MAX_POPULATION } from '$lib/theory/probability';
	import { tool } from '$lib/tools/catalog/bayes-rule';
	import Derivation from '$lib/tools/bayes-rule/Derivation.svelte';
	import ProbabilityTree from '$lib/tools/bayes-rule/ProbabilityTree.svelte';
	import { NOTES, QUESTIONS } from '$lib/tools/bayes-rule/content';
	import {
		describeFrequencies,
		describeResult,
		describeStep
	} from '$lib/tools/bayes-rule/describe';
	import {
		BAYES_PRESETS,
		matchPreset,
		presetById,
		type BayesScenario
	} from '$lib/tools/bayes-rule/presets';
	import {
		MAX_NAME_TEXT,
		MAX_NUMBER_TEXT,
		completeBayesRuleState,
		defaultBayesRuleState,
		isEventName,
		isSavedBayesRuleState,
		type SavedBayesRuleState,
		type TreeView
	} from '$lib/tools/bayes-rule/state';
	import { treeScene } from '$lib/tools/bayes-rule/tree';
	import { STEPS, analyze, fmt, type InputKey } from '$lib/tools/bayes-rule/view';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultBayesRuleState();

	let h = $state(initial.h);
	let e = $state(initial.e);
	let prior = $state(initial.prior);
	let likelihood = $state(initial.likelihood);
	let falseAlarm = $state(initial.falseAlarm);
	let population = $state<number | null>(initial.population);
	let view = $state<TreeView>(initial.view);

	// Name fields keep what is typed; only valid names reach the state.
	let hText = $state(initial.h);
	let eText = $state(initial.e);

	const scenario = $derived<BayesScenario>({ h, e, prior, likelihood, falseAlarm, population });
	const a = $derived(analyze(scenario));
	const stepper = new Stepper(() => STEPS, { speed: 0.8, index: initial.step });
	const step = $derived(stepper.index);

	const preset = $derived(matchPreset(scenario) ?? null);
	const cases = $derived(preset?.cases ?? 'cases');
	const scene = $derived(treeScene(a, view, cases));

	syncToHash<SavedBayesRuleState>(
		() => ({ h, e, prior, likelihood, falseAlarm, population, view, step }),
		{
			validate: isSavedBayesRuleState,
			onLoad(saved) {
				const s = completeBayesRuleState(saved);
				load(s);
				view = s.view;
				stepper.set(s.step);
			}
		}
	);

	function load(s: BayesScenario) {
		stepper.pause();
		h = s.h;
		e = s.e;
		hText = s.h;
		eText = s.e;
		prior = s.prior;
		likelihood = s.likelihood;
		falseAlarm = s.falseAlarm;
		population = s.population;
	}

	function loadPreset(p: Preset<BayesScenario>) {
		load(p.value);
		stepper.last();
	}

	function openPreset(id: string) {
		const p = presetById(id);
		if (p) loadPreset(p);
	}

	const nameError = (text: string) =>
		isEventName(text as unknown)
			? undefined
			: text.trim()
				? `Letters, digits, spaces and = _ - . ' only, at most ${MAX_NAME_TEXT} characters.`
				: 'Give the event a name.';

	function editName(which: 'h' | 'e', text: string) {
		if (which === 'h') hText = text;
		else eText = text;
		if (!isEventName(text)) return;
		if (which === 'h') h = text;
		else e = text;
	}

	function editNumber(key: InputKey, text: string) {
		const t = text.slice(0, MAX_NUMBER_TEXT);
		if (key === 'prior') prior = t;
		else if (key === 'likelihood') likelihood = t;
		else falseAlarm = t;
	}

	const fields = $derived<{ key: InputKey; label: string; role: string; value: string }[]>([
		{ key: 'prior', label: a.sym.prior, role: 'Prior', value: prior },
		{ key: 'likelihood', label: a.sym.likelihood, role: 'Likelihood (causal)', value: likelihood },
		{
			key: 'falseAlarm',
			label: a.sym.falseAlarm,
			role: `Likelihood without ${a.sym.h}`,
			value: falseAlarm
		}
	]);

	const viewOptions: { value: TreeView; label: string }[] = [
		{ value: 'probabilities', label: 'Probabilities' },
		{ value: 'counts', label: 'Counts' }
	];

	// Follows the population in use; typing a new one sets it.
	let populationInput = $derived(a.population);
	function setPopulation(n: number) {
		population = n;
	}

	const r = $derived(a.result);
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu
			presets={BAYES_PRESETS}
			selected={preset?.id ?? null}
			onselect={loadPreset}
			align="end"
		/>
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<div class="setup">
			<Panel title="Problem" subtitle={preset?.label ?? 'Your numbers'}>
				{#if preset}
					<div class="problem">
						<p class="statement">{preset.statement}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
						{#if preset.note}
							<Callout tone="info" title="On the slide">{preset.note}</Callout>
						{/if}
					</div>
				{:else}
					<p class="statement">
						What is {a.sym.posterior}, the probability of {a.sym.h} after observing {a.sym.e}? Load
						a preset to start from a problem on the slides.
					</p>
				{/if}
			</Panel>

			<Panel title="Numbers" subtitle="decimals, fractions (5/365) or percentages (9.6%)">
				<div class="inputs">
					<div class="names">
						<TextField
							label="Hypothesis h"
							description="The query: an unobservable aspect of the world"
							value={hText}
							size="sm"
							maxlength={MAX_NAME_TEXT}
							error={nameError(hText)}
							oninput={(ev) => editName('h', ev.currentTarget.value)}
						/>
						<TextField
							label="Evidence e"
							description="What is observed"
							value={eText}
							size="sm"
							maxlength={MAX_NAME_TEXT}
							error={nameError(eText)}
							oninput={(ev) => editName('e', ev.currentTarget.value)}
						/>
					</div>
					<div class="probabilities">
						{#each fields as f (f.key)}
							<TextField
								label={f.label}
								description={f.role}
								value={f.value}
								mono
								size="sm"
								maxlength={MAX_NUMBER_TEXT}
								inputmode="decimal"
								error={a.fieldDiagnostics[f.key][0]?.message}
								oninput={(ev) => editNumber(f.key, ev.currentTarget.value)}
							/>
						{/each}
					</div>
					{#each a.diagnostics as d, i (i)}
						<Callout tone="error">{d.message}</Callout>
					{/each}
				</div>
			</Panel>
		</div>

		<section class="run" aria-label="Derivation">
			<div class="step-bar">
				<StepControls {stepper} ariaLabel="Derivation steps" speeds={[0.5, 1, 2]}>
					{#snippet label(i)}{describeStep(a, i)}{/snippet}
				</StepControls>
			</div>

			<div class="views">
				<Panel title="Bayes’ rule" subtitle={a.lines[step]?.title}>
					<Derivation lines={a.lines} {step} />
					{#if r && step === STEPS - 1}
						<p class="result" role="status">{describeResult(a)}</p>
					{/if}
					<p class="cite">
						<CitationTag cite={{ deck: 'bayes-inference', slide: 7 }} />
						<CitationTag cite={{ deck: 'bayes-inference', slide: 5 }} />
					</p>
				</Panel>

				<Panel title="Probability tree" subtitle={view === 'counts' ? 'natural frequencies' : ''}>
					{#snippet actions()}
						<SegmentedControl
							label="Show"
							size="sm"
							options={viewOptions}
							value={view}
							onchange={(v) => (view = v)}
						/>
					{/snippet}
					{#if scene && r}
						<ProbabilityTree
							{scene}
							ariaLabel="Probability tree: {a.sym.h} then {a.sym.e}. {describeFrequencies(
								a,
								cases
							)}"
						/>
						<p class="legend">
							<span class="key evidence"></span> leaves with {a.sym.e}: they add up to {a.sym
								.evidence} = {fmt(r.evidence)}.
							<span class="key numerator"></span> the {a.sym.h}, {a.sym.e} leaf: the numerator.
						</p>
						{#if view === 'counts'}
							<p class="frequencies">{describeFrequencies(a, cases)}</p>
							<div class="population">
								<NumberField
									label="Population"
									bind:value={populationInput}
									min={1}
									max={MAX_POPULATION}
									size="sm"
									onchange={setPopulation}
								/>
								<Button
									size="sm"
									variant="ghost"
									disabled={population === null}
									onclick={() => (population = null)}
								>
									{#snippet icon()}<Icon name="reset" />{/snippet}
									Automatic
								</Button>
							</div>
							<p class="hint">
								{#if a.automatic && a.frequencies?.whole}
									The smallest population in which every count is a whole number.
								{:else if a.frequencies && !a.frequencies.whole}
									Some counts are not whole numbers in this population.
								{/if}
							</p>
						{/if}
					{:else}
						<p class="hint">Fix the numbers to see the tree.</p>
					{/if}
				</Panel>
			</div>

			{#if r}
				<Panel title="Prior, likelihood, posterior">
					<dl class="terms">
						<div>
							<dt>Prior</dt>
							<dd><span class="sym">{a.sym.prior}</span> = {fmt(r.prior)}</dd>
						</div>
						<div>
							<dt>Likelihood (causal: from {a.sym.h} to {a.sym.e})</dt>
							<dd><span class="sym">{a.sym.likelihood}</span> = {fmt(r.likelihood)}</dd>
						</div>
						<div>
							<dt>Evidence (law of total probability)</dt>
							<dd><span class="sym">{a.sym.evidence}</span> = {fmt(r.evidence)}</dd>
						</div>
						<div class="posterior">
							<dt>Posterior (diagnostic: from {a.sym.e} to {a.sym.h})</dt>
							<dd><span class="sym">{a.sym.posterior}</span> = {fmt(r.posterior)}</dd>
						</div>
						<div>
							<dt>The other hypothesis</dt>
							<dd><span class="sym">{a.sym.posteriorNot}</span> = {fmt(r.posteriorNot)}</dd>
						</div>
						<div>
							<dt>Posterior odds against {a.sym.h}</dt>
							<dd>
								<span class="sym">{a.sym.posteriorNot} / {a.sym.posterior}</span> = {fmt(
									r.oddsAgainst
								)}
							</dd>
						</div>
					</dl>
				</Panel>
			{/if}

			<p class="keys">
				With focus in the tool: <Kbd>←</Kbd>
				<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
				<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
			</p>
		</section>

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
	.tool:focus {
		outline: none;
	}
	.setup {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup {
			grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		}
	}
	.problem {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
	}
	.statement {
		margin: 0;
		font-family: var(--font-serif);
		font-size: var(--text-lg);
		line-height: 1.55;
	}
	.inputs {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}
	.names,
	.probabilities {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
		gap: var(--space-3);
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
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.result {
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
		font-size: var(--text-sm);
	}
	.cite {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: var(--space-3) 0 0;
	}
	.legend,
	.frequencies,
	.hint {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.6;
	}
	.frequencies {
		color: var(--text);
	}
	.hint:empty {
		display: none;
	}
	.key {
		display: inline-block;
		width: 0.9em;
		height: 0.9em;
		margin-right: 2px;
		border-radius: 3px;
		vertical-align: -0.1em;
	}
	.key.evidence {
		border: 2px solid var(--accent);
	}
	.key.numerator {
		margin-left: var(--space-2);
		border: 2px solid var(--accept);
		background: var(--accept-soft);
	}
	.population {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2);
		margin-top: var(--space-3);
		max-width: 22rem;
	}
	.terms {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: var(--space-3) var(--space-4);
		margin: 0;
	}
	.terms div {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.terms dt {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		letter-spacing: 0.03em;
	}
	.terms dd {
		margin: 0;
		font-size: var(--text-base);
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
	}
	.terms .posterior dd {
		font-weight: 600;
		color: var(--accept);
	}
	.sym {
		font-family: var(--font-serif);
	}
	.keys {
		margin: 0;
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
