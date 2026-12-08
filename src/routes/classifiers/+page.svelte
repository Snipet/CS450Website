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
		Select,
		StepControls,
		Stepper,
		Tabs,
		Toggle,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { hasErrors } from '$lib/theory/diagnostics';
	import {
		SEISMIC_AXES,
		dataBounds,
		formatNumber,
		knnPredictor,
		parsePoints,
		regionGrid,
		type TieRule
	} from '$lib/theory/learning';
	import { tool } from '$lib/tools/catalog/classifiers';
	import ExamplesTable from '$lib/tools/classifiers/ExamplesTable.svelte';
	import NeighborTable from '$lib/tools/classifiers/NeighborTable.svelte';
	import Pipeline from '$lib/tools/classifiers/Pipeline.svelte';
	import PointPlot from '$lib/tools/classifiers/PointPlot.svelte';
	import PointsEditor from '$lib/tools/classifiers/PointsEditor.svelte';
	import ScoresPanel from '$lib/tools/classifiers/ScoresPanel.svelte';
	import {
		KNN_NOTES,
		LINEAR_NOTES,
		NN_VS_LINEAR,
		QUESTIONS,
		SUPERVISED_NOTES,
		SUPERVISION_CONTINUUM,
		type NoteSection
	} from '$lib/tools/classifiers/content';
	import { describeKnnStep } from '$lib/tools/classifiers/describe';
	import { plotFrame, regionResolution } from '$lib/tools/classifiers/plot';
	import {
		CLASSIFIER_PRESETS,
		SEISMIC_TEXT,
		matchPreset,
		presetById,
		type ClassifiersScenario,
		type ClassifiersTab
	} from '$lib/tools/classifiers/presets';
	import {
		MAX_K,
		VALUE_LIMIT,
		completeClassifiersState,
		defaultClassifiersState,
		isSavedClassifiersState,
		type ClassifiersState,
		type SavedClassifiersState
	} from '$lib/tools/classifiers/state';
	import {
		formulaText,
		lineText,
		neighborRows,
		pointLabel,
		positiveClass,
		radiusAt,
		runKnn,
		runLinear,
		takenAt
	} from '$lib/tools/classifiers/view';
	import { toolLink } from '$lib/tools/links';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultClassifiersState();

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	let tab = $state<ClassifiersTab>(initial.tab);
	/** The points text as typed, and the last text without errors (what the views show). */
	let text = $state(initial.data);
	let validText = $state(initial.data);
	let query = $state<[number, number]>(initial.query);
	let k = $state(initial.k);
	let tie = $state<TieRule>(initial.tie);
	let regions = $state(initial.regions);
	let w = $state<[number, number]>(initial.w);
	let b = $state(initial.b);
	let positiveSaved = $state(initial.positive);
	let scores = $state({ W: initial.W, x: initial.x, bias: initial.bias });

	const parsed = $derived(parsePoints(text));
	const textHasErrors = $derived(hasErrors(parsed.diagnostics));
	const set = $derived(parsePoints(validText).data!);
	const maxK = $derived(Math.max(1, Math.min(MAX_K, set.points.length)));
	const kUsed = $derived(Math.min(k, maxK));
	const axes = $derived(validText === SEISMIC_TEXT ? SEISMIC_AXES : { x: 'x1', y: 'x2' });

	// ------------------------------------------------------------------
	// k-NN run (recomputed when the data, query, k or tie rule change)
	// ------------------------------------------------------------------

	/** Width of the plot area on screen; the drawing uses it 1:1 so text keeps its size. */
	let plotWidth = $state(600);
	const drawWidth = $derived(Math.max(300, Math.min(640, Math.round(plotWidth || 600))));
	const pointsFrame = $derived(plotFrame(dataBounds(set.points), drawWidth));
	const queryInside = $derived(
		query[0] >= pointsFrame.bounds.x0 &&
			query[0] <= pointsFrame.bounds.x1 &&
			query[1] >= pointsFrame.bounds.y0 &&
			query[1] <= pointsFrame.bounds.y1
	);
	const knnFrame = $derived(
		queryInside
			? pointsFrame
			: plotFrame(dataBounds(set.points, [{ x: query[0], y: query[1] }]), drawWidth)
	);
	const run = $derived(runKnn(set, { x: query[0], y: query[1] }, kUsed, tie));
	const stepper = new Stepper(() => run.steps.length, { speed: 1.5, index: 10_000 });
	const step = $derived(stepper.index);
	const rows = $derived(neighborRows(run, step));
	const ranks = $derived(new Map(takenAt(run, step).map((index, i) => [index, i + 1])));
	const radius = $derived(radiusAt(run, step));
	const grid = $derived.by(() => {
		if (!regions) return null;
		const { cols, rows: r } = regionResolution(knnFrame, 6);
		return regionGrid(knnPredictor(set, kUsed, tie), set.classes, knnFrame.bounds, cols, r);
	});
	const keyStep = $derived(
		Number(
			(10 ** Math.floor(Math.log10((knnFrame.bounds.x1 - knnFrame.bounds.x0) / 25))).toFixed(10)
		)
	);

	// ------------------------------------------------------------------
	// Linear classifier
	// ------------------------------------------------------------------

	const positive = $derived(positiveClass(set, positiveSaved));
	const positiveIndex = $derived(set.classes.indexOf(positive));
	const linear = $derived(runLinear(set, { w, b }, positive));
	const wrongSet = $derived(new Set(linear.wrong));
	const linearFrame = $derived(pointsFrame);

	// ------------------------------------------------------------------
	// URL state
	// ------------------------------------------------------------------

	syncToHash<SavedClassifiersState>(
		() => ({
			tab,
			data: validText,
			query,
			k,
			tie,
			regions,
			w,
			b,
			positive: positiveSaved,
			W: scores.W,
			x: scores.x,
			bias: scores.bias,
			step: stepper.total > 0 && stepper.atEnd ? -1 : step
		}),
		{
			validate: isSavedClassifiersState,
			onLoad(saved) {
				load(completeClassifiersState(saved));
			}
		}
	);

	const scenario = $derived<ClassifiersScenario>({
		tab,
		data: validText,
		query,
		k,
		tie,
		regions,
		w,
		b,
		positive: positiveSaved,
		W: scores.W,
		x: scores.x,
		bias: scores.bias
	});
	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(presetId ? presetById(presetId) : null);

	function load(s: ClassifiersState) {
		stepper.pause();
		tab = s.tab;
		text = s.data;
		validText = s.data;
		query = [s.query[0], s.query[1]];
		k = s.k;
		tie = s.tie;
		regions = s.regions;
		w = [s.w[0], s.w[1]];
		b = s.b;
		positiveSaved = s.positive;
		scores = { W: s.W.map((r) => [...r]), x: [...s.x], bias: [...s.bias] };
		if (s.step < 0) stepper.last();
		else stepper.set(s.step);
	}

	function loadPreset(p: Preset<ClassifiersScenario>) {
		load({ ...p.value, step: -1 });
	}

	function openPreset(id: string) {
		const p = presetById(id);
		if (p) loadPreset(p);
		if (typeof window !== 'undefined') {
			const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			top?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
		}
	}

	/** Applies a change; a run shown at its last step stays at its last step. */
	function change(apply: () => void) {
		const atEnd = stepper.total > 0 && stepper.atEnd;
		apply();
		if (atEnd) stepper.last();
	}

	function editText(value: string) {
		text = value;
		if (hasErrors(parsePoints(value).diagnostics) || value === validText) return;
		change(() => (validText = value));
	}

	function pick(x: number, y: number) {
		const clamp = (v: number) => Math.max(-VALUE_LIMIT, Math.min(VALUE_LIMIT, v));
		change(() => (query = [clamp(x), clamp(y)]));
	}

	function flip() {
		w = [-w[0] || 0, -w[1] || 0];
		b = -b || 0;
	}

	const tieOptions: { value: TieRule; label: string }[] = [
		{ value: 'nearest', label: 'Nearest of the tied classes' },
		{ value: 'none', label: 'No class (left white)' }
	];
	const classOptions = $derived(set.classes.map((c) => ({ value: c, label: c })));
	const tabs = [
		{ id: 'supervised', label: 'Supervised learning' },
		{ id: 'knn', label: 'Nearest neighbors' },
		{ id: 'linear', label: 'Linear classifiers' }
	];
	const notesFor = (t: ClassifiersTab): readonly NoteSection[] =>
		t === 'supervised' ? SUPERVISED_NOTES : t === 'knn' ? KNN_NOTES : LINEAR_NOTES;

	let top = $state<HTMLElement>();
	const kLink = toolLink('overfitting', { preset: 'knn-k' });
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu
			presets={CLASSIFIER_PRESETS}
			selected={presetId}
			onselect={loadPreset}
			align="end"
		/>
	{/snippet}

	<div class="tool" bind:this={top}>
		<Tabs
			{tabs}
			label="Part of the tool"
			value={tab}
			onchange={(id) => (tab = id as ClassifiersTab)}
		>
			{#snippet children(id)}
				{#if preset && preset.value.tab === id}
					<div class="preset-note">
						<p><strong>{preset.label}.</strong> {preset.description}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}

				{#if id === 'supervised'}
					<div class="stack">
						<Panel title="The supervised learning framework">
							<div class="framework">
								<p class="big-formula">
									<span class="term"
										><span class="sym">y</span><span class="role">output</span></span
									>
									=
									<span class="term"
										><span class="sym">f</span><span class="role">classification function</span
										></span
									>
									(<span class="term"
										><span class="sym bold">x</span><span class="role">input</span></span
									>)
								</p>
								<dl class="defs">
									<div>
										<dt>Learning</dt>
										<dd>
											Given a <em>training set</em> of labeled examples &lbrace;(x<sub>1</sub>,y<sub
												>1</sub
											>), …, (x<sub>N</sub>,y<sub>N</sub>)&rbrace;, estimate the parameters of the
											prediction function f.
										</dd>
									</div>
									<div>
										<dt>Inference</dt>
										<dd>
											Apply f to a never before seen <em>test example</em> x and output the predicted
											value y = f(x).
										</dd>
									</div>
								</dl>
								<CitationTag cite={{ deck: 'ml-intro', slide: 10 }} />
							</div>
						</Panel>
						<Panel title="Learning and inference pipeline">
							<Pipeline />
							<p class="cite-line"><CitationTag cite={{ deck: 'ml-intro', slide: 11 }} /></p>
						</Panel>
						<Panel title="Learning problems on the slides" subtitle="input x, output y">
							<ExamplesTable />
						</Panel>
						<Panel title="Continuum of supervision">
							<ol class="continuum">
								{#each SUPERVISION_CONTINUUM as c (c.name)}
									<li>
										<strong>{c.name}</strong>
										<span>{c.detail}</span>
									</li>
								{/each}
							</ol>
							<p class="cite-line"><CitationTag cite={{ deck: 'ml-intro', slide: 41 }} /></p>
						</Panel>
					</div>
				{:else if id === 'knn'}
					<div class="stack" tabindex="-1" {@attach stepperKeys(stepper)}>
						<div class="step-bar">
							<StepControls {stepper} ariaLabel="k-NN steps" speeds={[0.5, 1, 2, 4]}>
								{#snippet label(i)}{describeKnnStep(run, i)}{/snippet}
							</StepControls>
						</div>
						{#if textHasErrors}
							<Callout tone="warn">
								The training data has errors (listed under the editor). The plot shows the last data
								without errors.
							</Callout>
						{/if}
						<div class="views">
							<Panel
								title="Training data and query"
								subtitle="{set.points.length} examples · {set.classes.length} classes"
							>
								<div class="plot-box" bind:clientWidth={plotWidth}>
									<PointPlot
										{set}
										frame={knnFrame}
										{axes}
										regions={grid}
										query={{ x: query[0], y: query[1] }}
										{radius}
										{ranks}
										ariaLabel="Scatter plot of {set.points.length} training examples in {set.classes
											.length} classes, with the query at ({formatNumber(
											query[0],
											3
										)}, {formatNumber(query[1], 3)})"
										describePoint={(i) => `${pointLabel(set, i)}: ${set.points[i].label}`}
										onpick={pick}
										{keyStep}
									/>
								</div>
							</Panel>
							<div class="side">
								<Panel title="Query and k">
									<div class="fields">
										<NumberField
											label="Query x1"
											value={query[0]}
											step={keyStep}
											min={-VALUE_LIMIT}
											max={VALUE_LIMIT}
											size="sm"
											onchange={(v) => pick(v, query[1])}
										/>
										<NumberField
											label="Query x2"
											value={query[1]}
											step={keyStep}
											min={-VALUE_LIMIT}
											max={VALUE_LIMIT}
											size="sm"
											onchange={(v) => pick(query[0], v)}
										/>
										<NumberField
											label="k"
											value={kUsed}
											min={1}
											max={maxK}
											size="sm"
											onchange={(v) => change(() => (k = v))}
										/>
									</div>
									<div class="fields">
										<Select
											label="Tied vote"
											size="sm"
											options={tieOptions}
											value={tie}
											onchange={(v) => change(() => (tie = v))}
										/>
									</div>
									<Toggle
										label="Decision regions"
										description="Shade the plot by the class k-NN predicts there."
										checked={regions}
										onchange={(v) => (regions = v)}
									/>
									<p class="hint">
										Euclidean distance. Equal distances rank in the order the points are listed. The
										slides set no rule for a tied vote.
									</p>
								</Panel>
								<Panel title="Nearest neighbors" subtitle="ranked by distance">
									<NeighborTable {run} {rows} {step} />
								</Panel>
							</div>
						</div>
						<p class="keys">
							With focus in this part: <Kbd>←</Kbd>
							<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
							<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause. With the plot focused,
							the arrow keys move the query.
						</p>
						{#if kLink}
							<p class="links">
								<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
								<a href={kLink}
									><Icon name="arrow-right" size={14} /> Training and validation error for each k (Overfitting
									and underfitting)</a
								>
							</p>
						{/if}
						<Panel title="Training data" subtitle="x1 x2 class per line">
							<Disclosure
								summary="Edit training data"
								openSummary="Hide training data"
								variant="boxed"
							>
								<PointsEditor {text} diagnostics={parsed.diagnostics} oninput={editText} />
							</Disclosure>
						</Panel>
					</div>
				{:else}
					<div class="stack">
						{#if textHasErrors}
							<Callout tone="warn">
								The training data has errors (listed under the editor). The plot shows the last data
								without errors.
							</Callout>
						{/if}
						<div class="views">
							<Panel title="Two classes" subtitle="f(x) = sgn(w · x + b)">
								<div class="plot-box" bind:clientWidth={plotWidth}>
									<PointPlot
										{set}
										frame={linearFrame}
										{axes}
										line={{ w, b }}
										{positiveIndex}
										wrong={wrongSet}
										ariaLabel="Scatter plot of {set.points
											.length} training examples with the line {lineText({ w, b })}; {linear.wrong
											.length} on the wrong side"
										describePoint={(i) => {
											const r = linear.classification.results[i];
											return `${pointLabel(set, i)}: ${set.points[i].label}; w · x + b = ${formatNumber(r.score, 3)}, predicted ${r.predicted}`;
										}}
									/>
								</div>
							</Panel>
							<div class="side">
								<Panel title="Weights and bias">
									<div class="fields">
										<NumberField
											label="w1"
											value={w[0]}
											step={0.1}
											min={-VALUE_LIMIT}
											max={VALUE_LIMIT}
											size="sm"
											onchange={(v) => (w = [v, w[1]])}
										/>
										<NumberField
											label="w2"
											value={w[1]}
											step={0.1}
											min={-VALUE_LIMIT}
											max={VALUE_LIMIT}
											size="sm"
											onchange={(v) => (w = [w[0], v])}
										/>
										<NumberField
											label="b"
											value={b}
											step={0.1}
											min={-VALUE_LIMIT}
											max={VALUE_LIMIT}
											size="sm"
											onchange={(v) => (b = v)}
										/>
									</div>
									<div class="fields">
										<Select
											label="Class on the + side"
											size="sm"
											options={classOptions}
											value={positive}
											onchange={(v) => (positiveSaved = v)}
										/>
										<Button size="sm" onclick={flip}>
											{#snippet icon()}<Icon name="shuffle" />{/snippet}
											Flip sides
										</Button>
									</div>
									<p class="formula">f(x) = {formulaText({ w, b })}</p>
									<p class="hint">
										Line: {lineText({ w, b })}. sgn(z) = +1 if z &gt; 0, else −1: a point on the
										line counts as −1 ({linear.classification.negative}).
									</p>
								</Panel>
								<Panel title="Errors" subtitle="{linear.wrong.length} of {set.points.length}">
									<p class="summary">{linear.summary}</p>
									{#if linear.wrong.length}
										<ul class="wrong-list">
											{#each linear.wrong.slice(0, 12) as i (i)}
												{@const r = linear.classification.results[i]}
												<li>
													{pointLabel(set, i)}: {set.points[i].label}, w · x + b = {formatNumber(
														r.score,
														3
													)}, so sgn gives {r.sign > 0 ? '+1' : '−1'} ({r.predicted})
												</li>
											{/each}
										</ul>
										{#if linear.wrong.length > 12}
											<p class="hint">and {linear.wrong.length - 12} more.</p>
										{/if}
									{/if}
									{#if validText === SEISMIC_TEXT}
										<p class="hint">
											No straight line separates this data: earthquake (6, 5.5) lies inside the
											triangle of explosions (5.2, 3.4), (5.9, 5.5), (6.4, 5.8). The slide prints no
											equation for its dotted line; x2 = 1.7·x1 − 4.9 follows it.
										</p>
									{/if}
								</Panel>
							</div>
						</div>
						<Panel title="Training data" subtitle="x1 x2 class per line">
							<Disclosure
								summary="Edit training data"
								openSummary="Hide training data"
								variant="boxed"
							>
								<PointsEditor {text} diagnostics={parsed.diagnostics} oninput={editText} />
							</Disclosure>
						</Panel>
						<Panel title="Several classes" subtitle="f(xᵢ; W, b) = W xᵢ + b">
							<ScoresPanel
								W={scores.W}
								x={scores.x}
								bias={scores.bias}
								onchange={(next) => (scores = next)}
							/>
							<p class="cite-line"><CitationTag cite={{ deck: 'ml-intro', slide: 21 }} /></p>
						</Panel>
						<Panel title="NN vs. linear classifiers">
							<div class="versus">
								{#each NN_VS_LINEAR as group (group.title)}
									<section>
										<h3>{group.title}</h3>
										<ul>
											{#each group.items as item (item)}<li>{item}</li>{/each}
										</ul>
									</section>
								{/each}
							</div>
							<p class="cite-line">
								NN here means nearest neighbor. <CitationTag
									cite={{ deck: 'ml-intro', slide: 22 }}
								/>
							</p>
						</Panel>
					</div>
				{/if}

				<Panel title="From the slides">
					<div class="notes">
						{#each notesFor(id as ClassifiersTab) as note (note.id)}
							<section class="note" aria-labelledby="note-{note.id}">
								<h3 id="note-{note.id}">{note.title}</h3>
								<CitationTag cite={note.cite} />
								<ul>
									{#each note.points as point, i (i)}<li>{point}</li>{/each}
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
			{/snippet}
		</Tabs>

		<Panel title="Questions">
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
		/* Keep "w1x1" from turning into "w1×1" (contextual alternates). */
		font-variant-ligatures: no-contextual;
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
		margin-bottom: var(--space-4);
	}
	.stack:focus {
		outline: none;
	}
	.preset-note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		margin-bottom: var(--space-4);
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
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		}
	}
	.plot-box {
		min-width: 0;
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
		margin-bottom: var(--space-3);
	}
	.hint {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.formula {
		margin: 0;
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.summary {
		margin: 0;
		font-size: var(--text-sm);
	}
	.wrong-list {
		margin: var(--space-2) 0 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.5;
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
	.framework {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
	}
	.big-formula {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: var(--space-2);
		margin: 0;
		font-family: var(--font-serif);
		font-size: var(--text-2xl);
	}
	.term {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
	}
	.sym {
		font-style: italic;
	}
	.sym.bold {
		font-style: normal;
		font-weight: 700;
	}
	.role {
		color: var(--text-3);
		font-family: var(--font-sans);
		font-size: var(--text-xs);
	}
	.defs {
		display: grid;
		gap: var(--space-2);
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.defs dt {
		font-weight: 600;
	}
	.defs dd {
		margin: 0;
	}
	.cite-line {
		margin: var(--space-3) 0 0;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.continuum {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	.continuum li {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: var(--space-2) var(--space-3);
		border-top: 3px solid var(--accent);
		background: var(--surface-2);
		border-radius: 0 0 var(--radius-sm) var(--radius-sm);
	}
	.continuum span {
		color: var(--text-2);
	}
	.versus {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
		gap: var(--space-3) var(--space-5);
	}
	.versus h3 {
		margin: 0 0 var(--space-1);
		font-size: var(--text-base);
	}
	.versus ul {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.55;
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
	/* Long “Load …” labels wrap on narrow screens. */
	.note :global(.btn),
	.question :global(.btn) {
		max-width: 100%;
		height: auto;
		min-height: 32px;
		white-space: normal;
		text-align: left;
		line-height: 1.3;
	}
	.note :global(.btn .label),
	.question :global(.btn .label) {
		white-space: normal;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		margin: 0;
		font-size: var(--text-sm);
	}
	.links a {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
</style>
