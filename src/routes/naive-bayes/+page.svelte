<script lang="ts">
	import {
		Badge,
		Button,
		Callout,
		CitationTag,
		CodeEditor,
		Disclosure,
		Icon,
		Kbd,
		NumberField,
		Panel,
		PresetMenu,
		SegmentedControl,
		StepControls,
		Stepper,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { MAX_K, MAX_TEST_TEXT, highlightCorpus, wordWeights } from '$lib/theory/probability';
	import { tool } from '$lib/tools/catalog/naive-bayes';
	import ModelTable from '$lib/tools/naive-bayes/ModelTable.svelte';
	import { CONVENTIONS, NOTES, QUESTIONS } from '$lib/tools/naive-bayes/content';
	import { describeStep } from '$lib/tools/naive-bayes/describe';
	import {
		NAIVE_BAYES_PRESETS,
		matchPreset,
		presetById,
		type ModelSource,
		type NaiveBayesScenario
	} from '$lib/tools/naive-bayes/presets';
	import {
		completeNaiveBayesState,
		defaultNaiveBayesState,
		isSavedNaiveBayesState,
		type SavedNaiveBayesState
	} from '$lib/tools/naive-bayes/state';
	import {
		buildModel,
		classifyMessage,
		fmt,
		fmtLog,
		likelihoodText,
		stepCount,
		windowAround,
		wordsIn
	} from '$lib/tools/naive-bayes/view';
	import { syncToHash } from '$lib/url-state';

	/** A label as a sentence: a period unless it ends in one already (or ? or !). */
	const sentence = (t: string) => (/[.?!]$/.test(t) ? t : `${t}.`);
	/** "1 document", "4 documents". */
	const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

	const initial = defaultNaiveBayesState();

	let source = $state<ModelSource>(initial.source);
	let corpus = $state(initial.corpus);
	let k = $state(initial.k);
	let message = $state(initial.message);

	const scenario = $derived<NaiveBayesScenario>({ source, corpus, k, message });
	const built = $derived(buildModel(scenario));
	const model = $derived(built.model);
	const view = $derived(model ? classifyMessage(model, message) : null);
	const weights = $derived(model && view ? wordWeights(model, view.words) : []);
	const marked = $derived(new Set(view?.classification.known ?? []));

	const stepper = new Stepper(() => (view ? stepCount(view) : 1), {
		speed: 2,
		index: initial.step
	});
	const step = $derived(stepper.index);
	const inWords = $derived(view ? wordsIn(view, step) : 0);
	const atEnd = $derived(view ? step >= stepCount(view) - 1 : false);

	syncToHash<SavedNaiveBayesState>(() => ({ source, corpus, k, message, step }), {
		validate: isSavedNaiveBayesState,
		onLoad(saved) {
			const s = completeNaiveBayesState(saved);
			load(s);
			stepper.set(s.step);
		}
	});

	const preset = $derived(matchPreset(scenario) ?? null);

	function load(s: NaiveBayesScenario) {
		stepper.pause();
		source = s.source;
		corpus = s.corpus;
		k = s.k;
		message = s.message;
	}

	function loadPreset(p: Preset<NaiveBayesScenario>) {
		load(p.value);
		stepper.last();
	}

	function openPreset(id: string) {
		const p = presetById(id);
		if (p) loadPreset(p);
	}

	function editMessage(v: string) {
		message = v.slice(0, MAX_TEST_TEXT);
		stepper.last();
	}

	function editCorpus(v: string) {
		corpus = v;
		stepper.last();
	}

	const sourceOptions: { value: ModelSource; label: string }[] = [
		{ value: 'trained', label: 'Train on documents' },
		{ value: 'slide', label: 'Slide 26 parameters' }
	];

	const range = $derived(
		view ? windowAround(view.classification.known.length, inWords - 1) : [0, 0]
	);
	const shownWords = $derived(
		view
			? view.classification.known.slice(range[0], range[1]).map((w, j) => ({ w, i: range[0] + j }))
			: []
	);
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu
			presets={NAIVE_BAYES_PRESETS}
			selected={preset?.id ?? null}
			onselect={loadPreset}
			align="end"
		/>
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		{#if preset}
			<div class="preset-note">
				<p><strong>{sentence(preset.label)}</strong> {preset.description}</p>
				{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
			</div>
		{/if}

		<div class="setup">
			<Panel
				title="Model"
				subtitle={source === 'slide'
					? 'P(word | class) and priors from slide 26'
					: 'estimated from the training documents'}
			>
				<div class="model">
					<SegmentedControl
						label="Parameters"
						options={sourceOptions}
						value={source}
						onchange={(v) => {
							source = v;
							stepper.last();
						}}
					/>
					{#if source === 'trained'}
						<CodeEditor
							label="Training documents (class: text, one per line)"
							value={corpus}
							language="corpus"
							highlight={highlightCorpus}
							diagnostics={built.diagnostics}
							minRows={4}
							maxRows={10}
							lineNumbers={false}
							oninput={editCorpus}
						/>
						<div class="k">
							<NumberField
								label="Smoothing k"
								bind:value={k}
								min={0}
								max={MAX_K}
								step={0.5}
								size="sm"
							/>
							<p class="hint">
								P(word | class) = (count + k) / (words in the class + k·V). k = 1 is Laplacian
								smoothing <CitationTag cite={{ deck: 'bayes-inference', slide: 28 }} />; k = 0 the
								maximum likelihood estimate <CitationTag
									cite={{ deck: 'bayes-inference', slide: 27 }}
								/>.
							</p>
						</div>
						{#if model && model.kind === 'trained'}
							<p class="hint">
								{plural(model.documents, 'document')}, {plural(
									model.classes.length,
									'class',
									'classes'
								)}, V = {model.vocabulary.length} different {model.vocabulary.length === 1
									? 'word'
									: 'words'}. Priors: {model.classes
									.map((c) => `P(${c.name}) = ${c.documents}/${model.documents} = ${fmt(c.prior)}`)
									.join(', ')}.
							</p>
						{/if}
					{:else}
						<Callout tone="info" title="On the slide">
							The slide lists only the eight most probable words of each class (“...”), so these are
							not complete distributions. Its prior box reads spam: 0.33, ¬spam: 0.67 (the figure
							under it says “ham”); the tool uses the box.
						</Callout>
					{/if}
					{#if model}
						<ModelTable {model} {marked} />
					{:else}
						<Callout tone="warn">The training text has errors (listed under the editor).</Callout>
					{/if}
				</div>
			</Panel>

			<Panel title="Message" subtitle="the document to classify">
				<div class="message">
					<CodeEditor
						label="Message"
						value={message}
						language="text"
						diagnostics={view?.diagnostics ?? []}
						minRows={3}
						maxRows={8}
						lineNumbers={false}
						tabInserts={false}
						oninput={editMessage}
					/>
					{#if view}
						<p class="hint">
							{plural(view.words.length, 'word')}: {view.classification.known.length}
							{view.classification.known.length === 1 ? 'enters' : 'enter'} the products{view
								.classification.unknown.length
								? `, ${view.classification.unknown.reduce((n, u) => n + u.count, 0)} left out`
								: ''}. Bag of words: the order does not matter.
						</p>
					{/if}
				</div>
			</Panel>
		</div>

		{#if model && view}
			{@const c = view.classification}
			<section class="run" aria-label="Classification">
				<div class="step-bar">
					<StepControls {stepper} ariaLabel="Classification steps" speeds={[0.5, 1, 2, 4, 8]}>
						{#snippet label(i)}{describeStep(model, view, i)}{/snippet}
					</StepControls>
				</div>

				<div class="views">
					<Panel
						title="Scores"
						subtitle={atEnd ? 'all words' : `after ${inWords} of ${c.known.length} words`}
					>
						<div class="scores">
							{#each c.scores as sc, i (sc.name)}
								{@const best = atEnd && i === c.best}
								<div class="score" class:best>
									<p class="class-name">
										{sc.name}
										{#if best}<Badge tone="accept">MAP</Badge>{/if}
									</p>
									<dl>
										<div>
											<dt>P({sc.name}) Π P(wᵢ | {sc.name})</dt>
											<dd>
												{fmt(view.products[i][inWords])}
												{#if view.products[i][inWords] === 0 && Number.isFinite(view.logs[i][inWords])}
													<Badge tone="reject">underflow</Badge>
												{/if}
											</dd>
										</div>
										<div>
											<dt>L({sc.name} | message)</dt>
											<dd>{fmtLog(view.logs[i][inWords])}</dd>
										</div>
										{#if atEnd}
											<div>
												<dt>P({sc.name} | message)</dt>
												<dd>{fmt(sc.posterior)}</dd>
											</div>
										{/if}
									</dl>
								</div>
							{/each}
						</div>
						{#if atEnd}
							<p class="result" role="status">
								{describeStep(model, view, stepCount(view) - 1)}
							</p>
						{/if}
						<p class="formula">
							P(class | document) ∝ P(class) Πᵢ P(wᵢ | class); L(class | document) = log P(class) +
							Σᵢ log P(wᵢ | class), natural log.
							<CitationTag cite={{ deck: 'bayes-inference', slide: [29, 30] }} />
						</p>
					</Panel>

					<Panel title="Word by word" subtitle="the factors P(wᵢ | class)">
						{#if c.known.length}
							<div class="scroll">
								<table class="trace">
									<thead>
										<tr>
											<th scope="col">#</th>
											<th scope="col">wᵢ</th>
											{#each c.scores as sc (sc.name)}
												<th scope="col">P(wᵢ | {sc.name})</th>
											{/each}
										</tr>
									</thead>
									<tbody>
										{#each shownWords as { w, i } (i)}
											<tr class:current={i === inWords - 1} class:later={i >= inWords}>
												<td class="num">{i + 1}</td>
												<td class="word">{w}</td>
												{#each c.scores as sc, j (sc.name)}
													<td class="num">{likelihoodText(model, j, w)}</td>
												{/each}
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
							{#if c.known.length > shownWords.length}
								<p class="hint">
									Words {range[0] + 1}–{range[1]} of {c.known.length}, following the step.
								</p>
							{/if}
						{:else}
							<p class="hint">No word of the message enters the products: the priors decide.</p>
						{/if}
						{#if c.unknown.length}
							<p class="hint">
								Left out: {c.unknown
									.map((u) => (u.count > 1 ? `${u.word} (×${u.count})` : u.word))
									.join(', ')}.
							</p>
						{/if}
					</Panel>
				</div>

				{#if weights.length}
					<Panel
						title="Which words weigh most"
						subtitle="count × (log of the largest P(w | class) − log of the next)"
					>
						<div class="scroll">
							<table class="trace">
								<thead>
									<tr>
										<th scope="col">Word</th>
										<th scope="col">Count</th>
										{#each c.scores as sc (sc.name)}
											<th scope="col">P(w | {sc.name})</th>
										{/each}
										<th scope="col">Favors</th>
										<th scope="col">Weight</th>
									</tr>
								</thead>
								<tbody>
									{#each weights.slice(0, 20) as ww (ww.word)}
										<tr>
											<td class="word">{ww.word}</td>
											<td class="num">{ww.count}</td>
											{#each ww.likelihoods as p, j (j)}
												<td class="num">{fmt(p)}</td>
											{/each}
											<td>
												{#if ww.weight > 0}
													<Badge tone={ww.favors}>{c.scores[ww.favors].name}</Badge>
												{:else}
													<span class="muted">neither</span>
												{/if}
											</td>
											<td class="num">{ww.weight === Infinity ? '∞' : ww.weight.toFixed(3)}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
						{#if weights.length > 20}
							<p class="hint">The 20 heaviest of {weights.length} different words.</p>
						{/if}
					</Panel>
				{/if}

				<p class="keys">
					With focus in the tool: <Kbd>←</Kbd>
					<Kbd>→</Kbd> previous and next word, <Kbd>Home</Kbd>
					<Kbd>End</Kbd> priors and decision, <Kbd>Space</Kbd> play or pause.
				</p>
			</section>
		{/if}

		<Panel title="Conventions">
			<ul class="conventions">
				{#each CONVENTIONS as c, i (i)}
					<li>{c}</li>
				{/each}
			</ul>
		</Panel>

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
	.preset-note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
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
	.setup {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		}
	}
	.model,
	.message {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.k {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-3);
	}
	.k :global(.field) {
		max-width: 10rem;
	}
	.k .hint {
		flex: 1 1 16rem;
	}
	.hint,
	.formula {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.6;
	}
	.formula {
		margin-top: var(--space-3);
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
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		}
	}
	.scores {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
		gap: var(--space-3);
	}
	.score {
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		min-width: 0;
	}
	.score.best {
		border-color: var(--accept);
		background: var(--accept-soft);
	}
	.class-name {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		margin: 0 0 var(--space-2);
		font-weight: 600;
	}
	.score dl {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
	}
	.score dt {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.score dd {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
		margin: 0;
		font-size: var(--text-lg);
		font-variant-numeric: tabular-nums;
	}
	.result {
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
		font-size: var(--text-sm);
	}
	.scroll {
		max-width: 100%;
		overflow-x: auto;
	}
	.trace {
		width: 100%;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	.trace th,
	.trace td {
		padding: 3px var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	.trace th {
		border-bottom-color: var(--border-strong);
		font-weight: 600;
	}
	.trace .num {
		text-align: right;
	}
	.trace .word {
		font-family: var(--font-mono);
		font-size: 0.95em;
	}
	.trace tr.current td {
		background: var(--active-soft);
		font-weight: 600;
	}
	.trace tr.later td {
		color: var(--text-3);
	}
	.muted {
		color: var(--text-3);
		font-size: var(--text-sm);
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
	.conventions {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.6;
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
