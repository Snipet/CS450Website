<script lang="ts">
	import { tick } from 'svelte';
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
		Select,
		StepControls,
		Stepper,
		TextField,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { hasErrors } from '$lib/theory/diagnostics';
	import {
		MAX_GENERATED,
		MAX_TEMPERATURE,
		MAX_TOKENS,
		MIN_TEMPERATURE,
		OTHER,
		TOY_PROMPTS,
		crossEntropy,
		fixed,
		generate,
		isRandomMethod,
		joinWords,
		parseDistribution,
		predict,
		readWords,
		temperatureTable,
		toyPrompt,
		trim,
		trainingPairs,
		type DecodingMethod,
		type DistributionKind
	} from '$lib/theory/llm';
	import { tool } from '$lib/tools/catalog/decoding';
	import DecisionTable from '$lib/tools/decoding/DecisionTable.svelte';
	import DistributionEditor from '$lib/tools/decoding/DistributionEditor.svelte';
	import DrawStrip from '$lib/tools/decoding/DrawStrip.svelte';
	import LossCurve from '$lib/tools/decoding/LossCurve.svelte';
	import ProbBars from '$lib/tools/decoding/ProbBars.svelte';
	import {
		HALLUCINATION,
		ICL_CARDS,
		LOSS_TABLE,
		QUESTIONS,
		TRAINING_LOOP
	} from '$lib/tools/decoding/content';
	import { describePick, describeResult, describeStep, quote } from '$lib/tools/decoding/describe';
	import {
		DECODING_PRESETS,
		completeDecodingLink,
		isSavedDecodingLink,
		matchPreset
	} from '$lib/tools/decoding/presets';
	import {
		MAX_SEED,
		MIN_LOSS_P,
		SAMPLE_SIZES,
		clampTo,
		defaultDecodingState,
		type DecodingScenario,
		type SavedDecodingState,
		type Shots
	} from '$lib/tools/decoding/state';
	import {
		METHOD_NAMES,
		METHOD_TABLE,
		countsFor,
		decisionRows,
		distributionView,
		methodRule,
		passesAt,
		textPieces
	} from '$lib/tools/decoding/view';
	import { toolLink } from '$lib/tools/links';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultDecodingState();

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	let prompt = $state(initial.prompt);
	let maxTokens = $state(initial.maxTokens);
	let method = $state<DecodingMethod>(initial.method);
	let temperature = $state(initial.temperature);
	let k = $state(initial.k);
	let p = $state(initial.p);
	let seed = $state(initial.seed);
	/** The distribution text as typed, and the kind chosen. */
	let distText = $state(initial.dist);
	let kind = $state<DistributionKind>(initial.kind);
	/** The last distribution without errors and its kind: what the views show. */
	let validDist = $state(initial.dist);
	let validKind = $state<DistributionKind>(initial.kind);
	let samples = $state(initial.samples);
	let pairsText = $state(initial.pairs);
	let lossP = $state(initial.lossP);
	let shots = $state<Shots>(initial.shots);

	const settings = $derived({ method, temperature, k, p });
	const promptText = $derived(toyPrompt(prompt)?.text ?? TOY_PROMPTS[0].text);

	// ------------------------------------------------------------------
	// The run (recomputed when a setting changes, not per step)
	// ------------------------------------------------------------------

	const run = $derived(generate(promptText, { ...settings, seed, maxTokens }));
	const stepper = new Stepper(() => run.steps.length, { speed: 1 });
	const step = $derived(stepper.index);
	const current = $derived(run.steps[step]);
	const pieces = $derived(textPieces(run, step));
	const passes = $derived(passesAt(run, step));
	const atEnd = $derived(stepper.total > 0 && stepper.atEnd);
	/** The draw used other probabilities than the model's (temperature, top-k or top-p). */
	const showFinal = $derived(
		isRandomMethod(method) && (method !== 'sampling' || temperature !== 1)
	);

	syncToHash<SavedDecodingState>(
		() => ({
			prompt,
			maxTokens,
			method,
			temperature,
			k,
			p,
			seed,
			dist: validDist,
			kind: validKind,
			samples,
			pairs: pairsText,
			lossP,
			shots,
			step
		}),
		{
			validate: isSavedDecodingLink,
			onLoad(saved) {
				const s = completeDecodingLink(saved);
				load(s, s.step);
				samples = s.samples;
				pairsText = s.pairs;
				lossP = s.lossP;
				shots = s.shots;
			}
		}
	);

	const scenario = $derived<DecodingScenario>({
		prompt,
		maxTokens,
		method,
		temperature,
		k,
		p,
		seed,
		dist: validDist,
		kind: validKind
	});
	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(DECODING_PRESETS.find((x) => x.id === presetId) ?? null);

	function load(s: DecodingScenario, at = 0) {
		stepper.pause();
		prompt = s.prompt;
		maxTokens = s.maxTokens;
		method = s.method;
		temperature = s.temperature;
		k = s.k;
		p = s.p;
		seed = s.seed;
		distText = s.dist;
		validDist = s.dist;
		kind = s.kind;
		validKind = s.kind;
		stepper.set(at);
	}

	function loadPreset(x: Preset<DecodingScenario>) {
		load(x.value, 0);
	}

	async function openPreset(id: string) {
		const x = DECODING_PRESETS.find((y) => y.id === id);
		if (!x) return;
		loadPreset(x);
		await tick();
		reveal(runArea);
	}

	/** Applies a change; a run shown at its last step stays at its last step. */
	function change(apply: () => void) {
		const end = stepper.total > 1 && stepper.atEnd;
		apply();
		if (end) stepper.last();
	}

	async function runPrompt(id: string) {
		stepper.pause();
		prompt = id;
		stepper.set(0);
		await tick();
		reveal(runArea);
	}

	// ------------------------------------------------------------------
	// The single distribution
	// ------------------------------------------------------------------

	const typed = $derived(parseDistribution(distText, kind));
	const typedHasErrors = $derived(hasErrors(typed.diagnostics));
	const dist = $derived(distributionView(validDist, validKind, settings, seed));
	const distRows = $derived(dist.decision ? decisionRows(dist.tokens!, dist.decision) : []);
	const distCounts = $derived(
		dist.decision ? countsFor(distRows, dist.decision, seed, samples) : null
	);
	const scores = $derived(
		validKind === 'scores' ? (dist.parsed.entries?.map((e) => e.value) ?? null) : null
	);
	const tempColumns = $derived(
		[0.5, 1, 2].includes(temperature) ? [0.5, 1, 2] : [0.5, 1, 2, temperature].sort((a, b) => a - b)
	);
	const tempTable = $derived(scores ? temperatureTable(scores, tempColumns) : null);

	function editDist(value: string) {
		distText = value;
		if (hasErrors(parseDistribution(value, kind).diagnostics)) return;
		validDist = value;
		validKind = kind;
	}

	function setKind(next: DistributionKind) {
		kind = next;
		editDist(distText);
	}

	// ------------------------------------------------------------------
	// Controls
	// ------------------------------------------------------------------

	const methodOptions = $derived(
		METHOD_TABLE.map((m) => ({ value: m.method, label: METHOD_NAMES[m.method], title: m.how }))
	);
	const promptOptions = TOY_PROMPTS.map((x) => ({
		value: x.id,
		label: `${x.text.split('\n').at(-1)}${x.text.includes('\n') ? ` (${x.id})` : ''}`
	}));
	const kindOptions: { value: DistributionKind; label: string }[] = [
		{ value: 'probabilities', label: 'Probabilities' },
		{ value: 'scores', label: 'Scores' }
	];
	const sampleOptions = SAMPLE_SIZES.map((n) => ({ value: n, label: `${n} draws` }));

	function newSeed() {
		let next = seed;
		while (next === seed) next = 1 + Math.floor(Math.random() * 9999);
		change(() => (seed = next));
	}

	const entryFor = (text: string) => predict(text);
	const currentEntry = $derived(
		current && 'entry' in current ? { entry: current.entry, decision: current.decision } : null
	);
	const currentRows = $derived(
		currentEntry
			? decisionRows(
					currentEntry.entry.next.map((n) => n.token),
					currentEntry.decision
				)
			: []
	);
	const currentPicked = $derived(current && 'picked' in current ? current.picked : null);
	const currentU = $derived(current && 'u' in current ? current.u : null);
	const stage = $derived(
		current?.kind === 'predict' || current?.kind === 'pick' || current?.kind === 'append'
			? current.kind
			: null
	);

	// ------------------------------------------------------------------
	// Training pairs (slide 8), loss (slide 30), in-context learning (slide 36)
	// ------------------------------------------------------------------

	const words = $derived(readWords(pairsText));
	const pairs = $derived(trainingPairs(words.tokens.map((t) => t.text)));
	const attentionLink = $derived(toolLink('attention', { preset: 'causal' }));

	const loss = $derived(crossEntropy(lossP));
	const lossOptions = $derived([
		{ value: '', label: 'Choose a token…' },
		...(dist.tokens ?? []).map((t, i) => ({
			value: t,
			label: `${t} (${fixed(dist.decision!.base[i], 3)})`
		}))
	]);
	function lossFromToken(token: string) {
		const i = dist.tokens?.indexOf(token) ?? -1;
		if (i < 0 || !dist.decision) return;
		lossP = clampTo(dist.decision.base[i], MIN_LOSS_P, 1, 3);
	}

	const shotOptions: { value: Shots; label: string }[] = [
		{ value: 'zero', label: 'Zero-shot' },
		{ value: 'one', label: 'One-shot' },
		{ value: 'few', label: 'Few-shot' }
	];
	const shotPrompt = $derived(toyPrompt(`${shots}-shot`)!);
	const shotEntry = $derived(entryFor(shotPrompt.text)!);
	const fromage = $derived(
		(['zero', 'one', 'few'] as const).map((s) => ({
			s,
			p: entryFor(toyPrompt(`${s}-shot`)!.text)!.next.find((n) => n.token === 'fromage')!.p
		}))
	);
	const atlantis = predict(toyPrompt('atlantis')!.text)!;

	// ------------------------------------------------------------------
	// Scrolling back to the run
	// ------------------------------------------------------------------

	let runArea = $state<HTMLElement>();
	function reveal(el: HTMLElement | undefined) {
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		el?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={DECODING_PRESETS} selected={presetId} onselect={loadPreset} align="end" />
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<div class="setup">
			<Panel title="Toy model" subtitle="a lookup table, not a real model">
				<div class="controls">
					<Select
						label="Prompt"
						options={promptOptions}
						value={prompt}
						onchange={(v) => runPrompt(v)}
					/>
					<NumberField
						label="New tokens at most"
						value={maxTokens}
						min={1}
						max={MAX_GENERATED}
						size="sm"
						onchange={(v) => change(() => (maxTokens = v))}
					/>
					<p class="hint">
						The toy model maps the whole text so far to next-token probabilities. “The cat sat on
						the” has the slide’s numbers; the other probabilities are invented, with the slides’
						picks on top. A run stops at its limit, after “.”, when it draws <em>other</em> (every other
						token of the vocabulary), or when the table has no entry for the text.
					</p>
				</div>
				{#if preset}
					<div class="preset-note">
						<p><strong>{preset.label}.</strong> {preset.description}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}
			</Panel>

			<Panel title="Decoding" subtitle={methodRule(settings)}>
				<div class="controls">
					<SegmentedControl
						label="Method"
						showLabel
						options={methodOptions}
						value={method}
						onchange={(v) => change(() => (method = v))}
					/>
					<div class="fields">
						<NumberField
							label="Temperature T"
							value={temperature}
							min={MIN_TEMPERATURE}
							max={MAX_TEMPERATURE}
							step={0.1}
							size="sm"
							disabled={method === 'greedy'}
							onchange={(v) =>
								change(() => (temperature = clampTo(v, MIN_TEMPERATURE, MAX_TEMPERATURE)))}
						/>
						<NumberField
							label="k"
							value={k}
							min={1}
							max={MAX_TOKENS}
							size="sm"
							disabled={method !== 'top-k'}
							onchange={(v) => change(() => (k = v))}
						/>
						<NumberField
							label="p"
							value={p}
							min={0.05}
							max={1}
							step={0.05}
							size="sm"
							disabled={method !== 'top-p'}
							onchange={(v) => change(() => (p = clampTo(v, 0.05, 1)))}
						/>
						<NumberField
							label="Seed"
							value={seed}
							min={0}
							max={MAX_SEED}
							size="sm"
							disabled={method === 'greedy'}
							onchange={(v) => change(() => (seed = v))}
						/>
					</div>
					<Button size="sm" onclick={newSeed} disabled={method === 'greedy'}>
						{#snippet icon()}<Icon name="dice" />{/snippet}
						New seed
					</Button>
					<p class="hint">
						Temperature divides the scores by T before the softmax (the toy model’s scores are ln
						p), then top-k or top-p cuts the list and the kept probabilities are renormalized. Top-p
						keeps the smallest set, likeliest first, whose sum reaches p. A draw u from the seed
						picks the kept token whose interval holds u; pass i of a run uses the seed’s i-th draw.
						Greedy ignores T and the seed.
					</p>
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div class="method-table" role="region" aria-label="Decoding methods" tabindex="0">
						<table>
							<thead>
								<tr
									><th scope="col">Method</th><th scope="col">How it picks</th><th scope="col"
										>Effect</th
									></tr
								>
							</thead>
							<tbody>
								{#each METHOD_TABLE as m (m.method)}
									<tr class={{ on: m.method === method }}>
										<th scope="row">{METHOD_NAMES[m.method]}</th>
										<td>{m.how}</td>
										<td>{m.effect}</td>
									</tr>
								{/each}
							</tbody>
						</table>
						<CitationTag cite={{ deck: 'llm', slide: 33 }} />
					</div>
				</div>
			</Panel>
		</div>

		<section class="run" aria-label="Generation run" bind:this={runArea}>
			<div class="step-bar">
				<StepControls {stepper} ariaLabel="Generation steps" speeds={[0.5, 1, 2, 4]}>
					{#snippet label(i)}{describeStep(run, i)}{/snippet}
				</StepControls>
			</div>

			<div class="views">
				<div class="main">
					<Panel
						title={current && 'pass' in current ? `Model pass ${current.pass}` : 'Text'}
						subtitle="predict, pick, append"
					>
						<ol class="stages" aria-label="Stages of a pass">
							{#each ['predict', 'pick', 'append'] as s (s)}
								<li class={{ on: stage === s }} aria-current={stage === s ? 'step' : undefined}>
									{s[0].toUpperCase() + s.slice(1)}
								</li>
							{/each}
						</ol>
						<p class="text-so-far">
							<span class="visually-hidden">Text so far: </span>{#each pieces as piece, i (i)}<span
									class="piece {piece.kind}">{piece.text}</span
								>{/each}
						</p>
						{#if currentEntry}
							<DecisionTable
								rows={currentRows}
								temperature={method === 'greedy' ? 1 : temperature}
								picked={stage === 'predict' ? null : currentPicked}
								caption="Next-token probabilities for this pass"
							/>
							{#if stage !== 'predict' && currentPicked !== null}
								<DrawStrip
									rows={currentRows}
									u={isRandomMethod(method) ? currentU : null}
									picked={currentPicked}
								/>
							{/if}
							{#if currentEntry.entry.fromSlide}
								<p class="source">
									Probabilities from the slide (illustrative). <CitationTag
										cite={{ deck: 'llm', slide: currentEntry.entry.slide ?? 4 }}
									/>
								</p>
							{:else}
								<p class="source">
									Invented probabilities of the toy model{#if currentEntry.entry.slide}; the slide’s
										pick is on top{/if}.
									{#if currentEntry.entry.slide}<CitationTag
											cite={{ deck: 'llm', slide: currentEntry.entry.slide }}
										/>{/if}
								</p>
							{/if}
						{:else if current?.kind === 'start'}
							<p class="hint">
								Each pass gives a probability for every next token; the decoding method picks one;
								the token is appended and the model runs again on the longer text.
							</p>
						{/if}
						{#if atEnd}
							<p class="result" role="status">{describeResult(run)}</p>
						{/if}
					</Panel>
				</div>
				<div class="side">
					<Panel title="Passes" subtitle="one model pass per new token">
						{#if passes.length === 0}
							<p class="hint">No token picked yet.</p>
						{:else}
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<div class="passes" role="region" aria-label="Passes so far" tabindex="0">
								<table>
									<thead>
										<tr>
											<th scope="col">Pass</th>
											<th scope="col">Picked</th>
											<th scope="col" class="num">p</th>
											{#if showFinal}<th scope="col" class="num">Renormalized</th>{/if}
											{#if isRandomMethod(method)}<th scope="col" class="num">u</th>{/if}
										</tr>
									</thead>
									<tbody>
										{#each passes as row (row.pass)}
											<tr>
												<td>{row.pass}</td>
												<td
													><code>{row.token}</code>{#if row.token === OTHER}&nbsp;(stop){/if}</td
												>
												<td class="num">{fixed(row.p, 2)}</td>
												{#if showFinal}<td class="num">{fixed(row.final, 3)}</td>{/if}
												{#if isRandomMethod(method)}<td class="num">{fixed(row.u, 3)}</td>{/if}
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{/if}
						<p class="hint">
							“Each new token needs another pass through the model.” <CitationTag
								cite={{ deck: 'llm', slide: 5 }}
							/>
						</p>
					</Panel>
				</div>
			</div>

			<p class="keys">
				With focus in the tool: <Kbd>←</Kbd>
				<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
				<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
			</p>
		</section>

		<Panel title="Decoding one distribution" subtitle="the settings above applied to one list">
			<div class="dist">
				<div class="dist-input">
					<SegmentedControl
						label="The numbers are"
						showLabel
						size="sm"
						options={kindOptions}
						value={kind}
						onchange={setKind}
					/>
					<DistributionEditor
						text={distText}
						{kind}
						diagnostics={typed.diagnostics}
						oninput={editDist}
					/>
					{#if typedHasErrors}
						<Callout tone="warn">
							The text has errors (listed under the editor). The table shows the last list without
							errors.
						</Callout>
					{/if}
				</div>
				<div class="dist-output">
					{#if dist.decision && dist.tokens}
						<DecisionTable
							rows={distRows}
							temperature={method === 'greedy' ? 1 : temperature}
							picked={dist.picked}
							counts={isRandomMethod(method) ? distCounts : null}
							caption="The distribution with the kept set and renormalized probabilities"
						/>
						<DrawStrip
							rows={distRows}
							u={isRandomMethod(method) ? dist.u : null}
							picked={dist.picked}
						/>
						<p class="pick">
							{describePick(dist.tokens, dist.decision, dist.u, dist.picked ?? 0)}
						</p>
						{#if isRandomMethod(method)}
							<div class="row">
								<Select
									label="Sample counts"
									size="sm"
									inline
									options={sampleOptions}
									value={(SAMPLE_SIZES as readonly number[]).includes(samples) ? samples : 100}
									onchange={(v) => (samples = v)}
								/>
								<span class="hint">with seed {seed} (the Drawn column)</span>
							</div>
						{/if}
					{/if}
				</div>
			</div>
			{#if tempTable && dist.tokens}
				<div class="temp">
					<h3>Softmax with temperature</h3>
					<p class="formula">
						<span class="math"
							>p<sub>i</sub> = e<sup>z<sub>i</sub>/T</sup> / Σ<sub>j</sub> e<sup
								>z<sub>j</sub>/T</sup
							></span
						>
						<CitationTag cite={{ deck: 'llm', slide: 65 }} />
					</p>
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div
						class="temp-table"
						role="region"
						aria-label="Probabilities at several temperatures"
						tabindex="0"
					>
						<table>
							<thead>
								<tr>
									<th scope="col">Token (score)</th>
									{#each tempTable as col (col.T)}
										<th
											scope="col"
											class={['num', { on: col.T === temperature && method !== 'greedy' }]}
											>T = {col.T}</th
										>
									{/each}
								</tr>
							</thead>
							<tbody>
								{#each dist.tokens as token, i (token)}
									<tr>
										<th scope="row"><code>{token}</code> ({trim(scores![i], 2)})</th>
										{#each tempTable as col (col.T)}
											<td class={['num', { on: col.T === temperature && method !== 'greedy' }]}
												>{fixed(col.probs[i], 3)}</td
											>
										{/each}
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					<p class="hint">
						T &lt; 1: sharper, favors the top choice. T &gt; 1: flatter, more surprising picks. T →
						0 is greedy decoding; a large T gives nearly uniform probabilities.
						<CitationTag cite={{ deck: 'llm', slide: 34 }} />
					</p>
				</div>
			{:else if validKind === 'probabilities'}
				<p class="hint">
					Switch to scores to type scores like those of slide 34 (mat 2, floor 1, sofa 0, roof −1)
					and see the probabilities at T = 0.5, 1 and 2.
				</p>
			{/if}
		</Panel>

		<Panel title="The text labels itself" subtitle="training pairs">
			<div class="pairs">
				<div class="pairs-input">
					<TextField
						label="Text"
						description="Split into word tokens; punctuation marks are tokens of their own."
						value={pairsText}
						maxlength={300}
						oninput={(e) => (pairsText = e.currentTarget.value)}
					/>
					{#each words.diagnostics as d, i (i)}<p class="hint">{d.message}</p>{/each}
					<p class="count-line">
						{words.tokens.length} token{words.tokens.length === 1 ? '' : 's'} → {pairs.length}
						training example{pairs.length === 1 ? '' : 's'} (n tokens give n − 1).
					</p>
					<ul class="plain">
						<li>No human labeling: the next word in the text is the answer.</li>
						<li>Any text is training data; one passage gives many examples.</li>
						<li>
							A transformer trains on every position in one pass, using the causal mask.
							{#if attentionLink}
								<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
								<a href={attentionLink}>See the mask</a>.
							{/if}
						</li>
					</ul>
					<CitationTag cite={{ deck: 'llm', slide: 8 }} />
				</div>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div class="pairs-table" role="region" aria-label="Training pairs" tabindex="0">
					<table>
						<thead>
							<tr><th scope="col">Context so far</th><th scope="col">Target</th></tr>
						</thead>
						<tbody>
							{#each pairs as pair, i (i)}
								<tr>
									<td>{joinWords(pair.context)}</td>
									<td><strong>{pair.target}</strong></td>
								</tr>
							{:else}
								<tr><td colspan="2" class="hint">Type at least two tokens.</td></tr>
							{/each}
						</tbody>
					</table>
				</div>
			</div>
		</Panel>

		<Panel title="Cross-entropy loss" subtitle="of the true next token">
			<div class="loss">
				<div class="loss-input">
					<NumberField
						label="Probability given to the true next token"
						value={lossP}
						min={MIN_LOSS_P}
						max={1}
						step={0.01}
						size="sm"
						onchange={(v) => (lossP = clampTo(v, MIN_LOSS_P, 1, 3))}
					/>
					{#if dist.tokens}
						<Select
							label="Or take p from the distribution above"
							size="sm"
							options={lossOptions}
							value=""
							onchange={(v) => lossFromToken(v)}
						/>
					{/if}
					<p class="loss-value" aria-live="polite">
						Loss = −ln({trim(lossP, 3)}) = <strong>{fixed(loss, 2)}</strong>
					</p>
					<table class="loss-table">
						<thead>
							<tr
								><th scope="col">p given to “mat”</th><th scope="col" class="num">Loss = −ln(p)</th
								></tr
							>
						</thead>
						<tbody>
							{#each LOSS_TABLE as row (row.p)}
								<tr class={{ on: Math.abs(row.p - lossP) < 1e-9 }}>
									<td>
										<button type="button" class="link-button" onclick={() => (lossP = row.p)}
											>{fixed(row.p, 2)}</button
										>
									</td>
									<td class="num">{row.loss}</td>
								</tr>
							{/each}
						</tbody>
					</table>
					<CitationTag cite={{ deck: 'llm', slide: 30 }} />
				</div>
				<div class="loss-plot">
					<LossCurve p={lossP} marks={LOSS_TABLE.map((r) => r.p)} />
					<ol class="flow" aria-label="Training loop">
						{#each TRAINING_LOOP as box (box)}<li>{box}</li>{/each}
					</ol>
					<p class="hint">
						The natural log of the probability the model gave the true next token, negated: the same
						cross-entropy as for any classifier, with one class per vocabulary token.
					</p>
				</div>
			</div>
		</Panel>

		<Panel title="In-context learning" subtitle="zero-shot, one-shot, few-shot">
			<div class="icl">
				<div class="icl-cards">
					{#each ICL_CARDS as card (card.title)}
						<div class="card">
							<h3>{card.title}</h3>
							<p>{card.text}</p>
						</div>
					{/each}
				</div>
				<SegmentedControl label="Prompt" options={shotOptions} bind:value={shots} />
				<div class="icl-body">
					<pre class="prompt-text">{shotPrompt.text.replaceAll('=>', '⇒')}</pre>
					<div class="icl-pred">
						<ProbBars
							items={shotEntry.next}
							label="Toy model probabilities for the next token"
							emphasis="fromage"
						/>
						<p class="hint">
							p(fromage): {#each fromage as f, i (f.s)}{i ? ', ' : ''}{f.s}-shot {fixed(
									f.p,
									2
								)}{/each}. Invented numbers; the slide shows the prompts, not model output.
						</p>
						<Button size="sm" variant="ghost" onclick={() => runPrompt(shotPrompt.id)}>
							{#snippet icon()}<Icon name="play" />{/snippet}
							Run this prompt
						</Button>
					</div>
				</div>
				<p class="banner">
					No weight updates: the “learning” happens inside the prompt and vanishes when the prompt
					does. All three prompts go to the same toy model; only the input text differs.
				</p>
				<CitationTag cite={{ deck: 'llm', slide: 36 }} />
			</div>
		</Panel>

		<Panel title="Hallucination">
			<div class="hallu">
				<p class="definition">{HALLUCINATION.definition}</p>
				<div class="hallu-cols">
					<section aria-labelledby="hallu-why">
						<h3 id="hallu-why">Why it happens</h3>
						<ul>
							{#each HALLUCINATION.why as item (item)}<li>{item}</li>{/each}
						</ul>
					</section>
					<section aria-labelledby="hallu-helps">
						<h3 id="hallu-helps">What helps</h3>
						<ul>
							{#each HALLUCINATION.helps as item (item)}<li>{item}</li>{/each}
						</ul>
					</section>
				</div>
				<p class="banner">{HALLUCINATION.banner}</p>
				<CitationTag cite={HALLUCINATION.cite} />
				<div class="atlantis">
					<p>
						The toy model on {quote(atlantis.context)}, a question with no true answer (invented
						numbers): the softmax still spreads all the probability over tokens, and every decoding
						method returns one of them.
					</p>
					<ProbBars items={atlantis.next} label="Toy model probabilities after the prompt" />
					<Button size="sm" variant="ghost" onclick={() => runPrompt('atlantis')}>
						{#snippet icon()}<Icon name="play" />{/snippet}
						Run this prompt
					</Button>
				</div>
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
								{@const x = q.preset}
								<Button size="sm" onclick={() => openPreset(x.id)}>
									{#snippet icon()}<Icon name="play" />{/snippet}
									Load “{x.label}”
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
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		}
	}
	.controls {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.controls :global(.select),
	.controls > :global(*) {
		max-width: 100%;
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
		gap: var(--space-2) var(--space-3);
		width: 100%;
	}
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.preset-note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		margin-top: var(--space-3);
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
	table {
		width: 100%;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 4px 8px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.num {
		text-align: right;
	}
	.method-table {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		width: 100%;
		overflow-x: auto;
	}
	.method-table tr.on th,
	.method-table tr.on td {
		background: var(--accent-soft);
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
			grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
		}
	}
	.main,
	.side {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.stages {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1);
		margin: 0 0 var(--space-3);
		padding: 0;
		list-style: none;
		counter-reset: stage;
	}
	.stages li {
		counter-increment: stage;
		padding: 2px 10px;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.stages li::before {
		content: counter(stage) ' ';
		font-weight: 600;
	}
	.stages li.on {
		border-color: var(--active);
		background: var(--active-soft);
		color: var(--text);
		font-weight: 600;
	}
	.text-so-far {
		margin: 0 0 var(--space-3);
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-family: var(--font-mono);
		font-size: var(--text-base);
		font-variant-ligatures: none;
		line-height: 1.6;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.piece.token {
		color: var(--accent);
	}
	.piece.new {
		color: var(--accent);
		font-weight: 700;
		text-decoration: underline;
		text-decoration-thickness: 2px;
	}
	.piece.pending {
		color: var(--text);
		background: var(--active-soft);
		outline: 1px dashed var(--active);
	}
	.piece.blank {
		color: var(--active);
		font-weight: 700;
	}
	.source {
		margin: var(--space-2) 0 0;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.result {
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
		font-size: var(--text-sm);
	}
	.passes {
		overflow-x: auto;
		margin-bottom: var(--space-2);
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
	.dist,
	.pairs,
	.loss {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4) var(--space-5);
		align-items: start;
	}
	@media (min-width: 900px) {
		.dist {
			grid-template-columns: minmax(0, 4fr) minmax(0, 7fr);
		}
		.pairs,
		.loss {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.dist-input,
	.dist-output,
	.pairs-input,
	.loss-input,
	.loss-plot {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.dist-output > :global(*),
	.loss-plot > :global(*) {
		align-self: stretch;
	}
	.pick {
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
	}
	.temp {
		margin-top: var(--space-5);
		padding-top: var(--space-4);
		border-top: 1px solid var(--border);
	}
	.temp h3 {
		margin: 0 0 var(--space-2);
		font-size: var(--text-lg);
	}
	.formula {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
		margin: 0 0 var(--space-3);
		font-family: var(--font-serif);
		font-size: var(--text-lg);
	}
	.temp-table {
		overflow-x: auto;
		margin-bottom: var(--space-2);
	}
	.temp-table table {
		max-width: 36rem;
	}
	.temp-table .on {
		background: var(--accent-soft);
	}
	.count-line {
		margin: 0;
		font-weight: 600;
	}
	.plain {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.pairs-table {
		width: 100%;
		max-height: 24rem;
		overflow: auto;
	}
	.pairs-table td:first-child {
		font-family: var(--font-mono);
		font-variant-ligatures: none;
	}
	.loss-value {
		margin: 0;
		font-size: var(--text-lg);
	}
	.loss-table {
		max-width: 22rem;
	}
	.loss-table tr.on td {
		background: var(--active-soft);
	}
	.link-button {
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font-variant-numeric: tabular-nums;
		text-decoration: underline;
		text-underline-offset: 0.18em;
		cursor: pointer;
	}
	.flow {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1);
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-xs);
	}
	.flow li {
		padding: 2px 8px;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface-2);
	}
	.flow li + li::before {
		content: '→ ';
		color: var(--text-3);
	}
	.icl,
	.hallu {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.icl-cards,
	.hallu-cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-3);
		width: 100%;
	}
	@media (min-width: 720px) {
		.icl-cards,
		.hallu-cols {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.card {
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.card h3,
	.hallu h3 {
		margin: 0 0 var(--space-1);
		font-family: var(--font-sans);
		font-size: var(--text-sm);
		font-weight: 700;
	}
	.card p {
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.icl-body {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-3) var(--space-5);
		width: 100%;
	}
	@media (min-width: 900px) {
		.icl-body {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.prompt-text {
		margin: 0;
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-size: var(--text-sm);
		line-height: 1.6;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.icl-pred,
	.atlantis {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
	}
	.icl-pred > :global(ul),
	.atlantis > :global(ul) {
		align-self: stretch;
	}
	.atlantis {
		width: 100%;
		max-width: 40rem;
		margin-top: var(--space-2);
	}
	.atlantis p {
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.banner,
	.definition {
		margin: 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--tok-2);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--tok-2-soft);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.definition {
		border-left-color: var(--accent);
		background: var(--accent-soft);
		font-weight: 600;
	}
	.hallu ul {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.55;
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
