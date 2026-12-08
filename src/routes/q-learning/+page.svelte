<script lang="ts">
	import { tick } from 'svelte';
	import {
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
		Select,
		StepControls,
		Stepper,
		Tabs,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { hasErrors } from '$lib/theory/diagnostics';
	import {
		MAX_CORRIDOR,
		MAX_EPISODES,
		MAX_ROWS,
		MIN_CORRIDOR,
		highlightGridWorld,
		parseGridWorld,
		type AlphaSchedule,
		type UpdateRule
	} from '$lib/theory/rl';
	import { tool } from '$lib/tools/catalog/q-learning';
	import BanditPanel from '$lib/tools/q-learning/BanditPanel.svelte';
	import ExperienceLog from '$lib/tools/q-learning/ExperienceLog.svelte';
	import LoopDiagram from '$lib/tools/q-learning/LoopDiagram.svelte';
	import PolicyCompare from '$lib/tools/q-learning/PolicyCompare.svelte';
	import QGrid from '$lib/tools/q-learning/QGrid.svelte';
	import QTable from '$lib/tools/q-learning/QTable.svelte';
	import {
		LOOP_TABLE,
		METHOD_MAP,
		MODEL_COLUMNS,
		NOTES,
		QUESTIONS,
		SUPERVISED_TABLE
	} from '$lib/tools/q-learning/content';
	import { describeStep } from '$lib/tools/q-learning/describe';
	import { formatNumber, inFormula } from '$lib/tools/q-learning/format';
	import {
		Q_PRESETS,
		applyPreset,
		matchPreset,
		presetById,
		type QScenario
	} from '$lib/tools/q-learning/presets';
	import {
		MAX_GOAL,
		MAX_SEED,
		MAX_STEP_REWARD,
		completeQState,
		defaultQState,
		isSavedQState,
		type Behavior,
		type Problem,
		type QToolState
	} from '$lib/tools/q-learning/state';
	import {
		buildSetup,
		episodeJump,
		experienceText,
		logRows,
		placeLabel,
		qName,
		viewAt
	} from '$lib/tools/q-learning/view';
	import { syncToHash } from '$lib/url-state';

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash; the step lives in the stepper)
	// ------------------------------------------------------------------

	const initial = defaultQState();
	let s = $state<QToolState>(initial);
	/** Grid text as typed; `s.world` keeps the last text without errors. */
	let worldText = $state(initial.world);
	let loaded = $state<string | null>(null);

	const parsed = $derived(parseGridWorld(worldText));
	const worldHasErrors = $derived(hasErrors(parsed.diagnostics));

	// ------------------------------------------------------------------
	// The run (recomputed when the problem or a setting changes, not per step)
	// ------------------------------------------------------------------

	const setup = $derived(buildSetup(s));
	const stepper = new Stepper(() => setup.run.steps.length + 1, { speed: 2 });
	const step = $derived(stepper.index);
	const view = $derived(viewAt(setup, step));
	const log = $derived(logRows(setup, step));
	const selected = $derived.by(() => {
		const i = setup.mdp.states.indexOf(s.square);
		return i >= 0 && setup.mdp.exits[i] === null ? i : setup.mdp.start;
	});
	const current = $derived(view.step ? { state: view.step.state, action: view.step.action } : null);

	const snapshot = (): QToolState => ({ ...$state.snapshot(s), step });
	const preset = $derived(matchPreset({ ...s, step }, loaded));

	syncToHash(() => ({ ...snapshot(), preset: preset?.id }), {
		validate: isSavedQState,
		onLoad(saved) {
			const p = saved.preset ? presetById(saved.preset) : undefined;
			const base = p ? applyPreset(defaultQState(), p) : defaultQState();
			load(completeQState(saved, base));
			loaded = p?.id ?? null;
		}
	});

	function load(next: QToolState) {
		stepper.pause();
		const { step: at, ...rest } = next;
		Object.assign(s, rest);
		worldText = next.world;
		stepper.set(at);
	}

	async function openPreset(p: Preset<QScenario>, scroll = true) {
		load(applyPreset(snapshot(), p));
		loaded = p.id;
		if (!scroll) return;
		await tick();
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		document
			.getElementById(p.value.panel === 'bandit' ? 'q-bandit' : 'q-run')
			?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	function openPresetId(id: string) {
		const p = presetById(id);
		if (p) openPreset(p);
	}

	/** Changes a learning setting; the run restarts at step 0. */
	function setRun(patch: Partial<QToolState>) {
		Object.assign(s, patch);
		stepper.set(0);
	}

	function editWorld(text: string) {
		worldText = text;
		if (hasErrors(parseGridWorld(text).diagnostics) || text === s.world) return;
		setRun({ world: text });
	}

	function newSeed() {
		let next = s.seed;
		while (next === s.seed) next = 1 + Math.floor(Math.random() * 9999);
		setRun({ seed: next });
	}

	// ------------------------------------------------------------------
	// Controls
	// ------------------------------------------------------------------

	const problemOptions: { value: Problem; label: string }[] = [
		{ value: 'corridor', label: 'Corridor (slide 32)' },
		{ value: 'grid', label: 'Grid world (4×3)' }
	];
	const ruleOptions: { value: UpdateRule; label: string; title: string }[] = [
		{ value: 'q-learning', label: 'Q-learning', title: 'Target r + γ max Q(s′, ·) (slide 31)' },
		{ value: 'sarsa', label: 'SARSA', title: 'Target r + γ Q(s′, a′) (slide 62)' }
	];
	const behaviorOptions: { value: Behavior; label: string }[] = [
		{ value: 'right', label: 'Always Right (as on slide 32)' },
		{ value: 'epsilon-greedy', label: 'ε-greedy' }
	];
	const scheduleOptions: { value: AlphaSchedule; label: string }[] = [
		{ value: 'constant', label: 'Constant α' },
		{ value: 'visits', label: 'α = 1/N(s, a)' }
	];

	const epsilonMatters = $derived(s.problem === 'grid' || s.behavior === 'epsilon-greedy');
	const runSubtitle = $derived(
		`${setup.run.episodes.length} episode${setup.run.episodes.length === 1 ? '' : 's'} · ${setup.run.steps.length.toLocaleString('en-US')} steps`
	);
	const episodeNow = $derived(view.step?.episode ?? 0);

	const tabs = [
		{ id: 'loop', label: 'Agent–environment loop' },
		{ id: 'supervised', label: 'RL vs. supervised learning' },
		{ id: 'planning', label: 'Planning vs. learning' },
		{ id: 'models', label: 'Model-based vs. model-free' }
	];
	let tab = $state('loop');
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu
			presets={Q_PRESETS}
			selected={preset?.id ?? null}
			onselect={(p) => openPreset(p)}
			align="end"
		/>
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<Panel title="Reinforcement learning" subtitle="learn what to do from trial, error, and reward">
			<Tabs {tabs} bind:value={tab} label="Reinforcement learning ideas">
				{#snippet children(id)}
					{#if id === 'loop'}
						<div class="two">
							<LoopDiagram />
							<div>
								<ul class="points">
									<li>Repeat: observe state, act, get reward, observe new state.</li>
									<li>Goal: maximize total reward over time, not just the next reward.</li>
									<li>The agent’s strategy is called a policy.</li>
								</ul>
								<div class="table-wrap">
									<table class="plain">
										<thead>
											<tr>
												<th scope="col"></th>
												{#each LOOP_TABLE.columns as c (c)}<th scope="col">{c}</th>{/each}
											</tr>
										</thead>
										<tbody>
											{#each LOOP_TABLE.rows as row (row[0])}
												<tr>
													<th scope="row">{row[0]}</th>
													{#each row.slice(1) as cell, i (i)}<td>{cell}</td>{/each}
												</tr>
											{/each}
										</tbody>
									</table>
								</div>
								<CitationTag cite={LOOP_TABLE.cite} />
							</div>
						</div>
					{:else if id === 'supervised'}
						<div class="table-wrap">
							<table class="plain">
								<thead>
									<tr>
										<th scope="col"></th>
										{#each SUPERVISED_TABLE.columns as c (c)}<th scope="col">{c}</th>{/each}
									</tr>
								</thead>
								<tbody>
									{#each SUPERVISED_TABLE.rows as row (row[0])}
										<tr>
											<th scope="row">{row[0]}</th>
											{#each row.slice(1) as cell, i (i)}<td>{cell}</td>{/each}
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
						<p class="callout-line">
							Credit assignment: you lost the game after 40 moves. Which move was the mistake?
						</p>
						<CitationTag cite={SUPERVISED_TABLE.cite} />
					{:else if id === 'planning'}
						<div class="flow">
							<div class="flow-box">
								<strong>Part 1: planning</strong>
								<span>know P and R → compute π* (value iteration)</span>
							</div>
							<span class="flow-arrow" aria-hidden="true">↓</span>
							<div class="flow-box learn">
								<strong>Part 2: learning</strong>
								<span>experience (s, a, r, s′) → π*</span>
							</div>
						</div>
						<ul class="points">
							<li>A robot doesn’t know the physics of its own legs on gravel.</li>
							<li>A game agent doesn’t know what the opponent will do.</li>
							<li>A chatbot doesn’t know which answer a person will like.</li>
							<li>All the agent can do: try an action, see what happens, get a reward.</li>
						</ul>
						<p class="callout-line">
							In this tool the environment samples moves from the slip model and pays the step
							reward; the agent never reads either. It sees only (s, a, r, s′).
						</p>
						<CitationTag cite={{ deck: 'rl', slide: [27, 28] }} />
					{:else}
						<div class="columns">
							{#each MODEL_COLUMNS as col (col.title)}
								<div class="column">
									<h3>{col.title}</h3>
									<ul class="points">
										{#each col.points as p (p)}<li>{p}</li>{/each}
									</ul>
								</div>
							{/each}
						</div>
						<p class="callout-line">
							“Model” here = a model of how the world works (transitions and rewards). Q-learning is
							model-free.
						</p>
						<CitationTag cite={{ deck: 'rl', slide: 29 }} />
						<div class="table-wrap map">
							<table class="plain">
								<caption>A map of RL methods</caption>
								<thead>
									<tr>
										<th scope="col"></th>
										{#each METHOD_MAP.columns as c (c)}<th scope="col">{c}</th>{/each}
									</tr>
								</thead>
								<tbody>
									{#each METHOD_MAP.rows as row (row[0])}
										<tr>
											<th scope="row">{row[0]}</th>
											{#each row.slice(1) as cell, i (i)}<td>{cell}</td>{/each}
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
						<CitationTag cite={METHOD_MAP.cite} />
					{/if}
				{/snippet}
			</Tabs>
		</Panel>

		<div class="setup">
			<Panel title="Problem" subtitle="the environment">
				<div class="controls">
					<SegmentedControl
						label="Problem"
						options={problemOptions}
						value={s.problem}
						onchange={(v) => setRun({ problem: v, square: v === 'grid' ? '(1,1)' : 'C' })}
					/>
					{#if s.problem === 'corridor'}
						<div class="corridor-strip" aria-hidden="true">
							{#each setup.mdp.states as name, i (name)}
								<span class={['sq', { goal: setup.mdp.exits[i] !== null }]}
									>{setup.mdp.exits[i] !== null
										? `Goal = ${formatNumber(setup.mdp.exits[i]!)}`
										: name}</span
								>
							{/each}
						</div>
						<div class="fields">
							<NumberField
								label="Squares before the Goal"
								value={s.corridorSquares}
								min={MIN_CORRIDOR}
								max={MAX_CORRIDOR}
								size="sm"
								onchange={(v) => setRun({ corridorSquares: v })}
							/>
							<NumberField
								label="Goal value"
								value={s.corridorGoal}
								min={-MAX_GOAL}
								max={MAX_GOAL}
								size="sm"
								onchange={(v) => setRun({ corridorGoal: v })}
							/>
							<NumberField
								label="γ"
								value={s.corridorGamma}
								min={0}
								max={1}
								step={0.05}
								size="sm"
								onchange={(v) => setRun({ corridorGamma: v })}
							/>
						</div>
						<p class="hint">
							Moves are certain and pay r = 0; the Goal enters a target with its value (0 + 0.9 ×
							10). Left from A stays put.
						</p>
					{:else}
						<div class="fields">
							<NumberField
								label="Step reward r"
								value={s.stepReward}
								min={-MAX_STEP_REWARD}
								max={MAX_STEP_REWARD}
								step={0.01}
								size="sm"
								onchange={(v) => setRun({ stepReward: v })}
							/>
							<NumberField
								label="γ"
								value={s.gamma}
								min={0}
								max={1}
								step={0.01}
								size="sm"
								onchange={(v) => setRun({ gamma: v })}
							/>
							<NumberField
								label="Moves as intended"
								value={s.forward}
								min={0}
								max={1}
								step={0.05}
								size="sm"
								onchange={(v) => setRun({ forward: v })}
							/>
						</div>
						<p class="hint">
							Each move pays r and slips to each side with half of what is left; an exit enters a
							target with its value and ends the episode. Episodes start at S.
						</p>
						<Disclosure summary="Edit the world" openSummary="Hide the grid text" variant="boxed">
							<CodeEditor
								label="Grid text (. open, # wall, S start, a number an exit)"
								value={worldText}
								language="grid"
								highlight={highlightGridWorld}
								diagnostics={parsed.diagnostics}
								minRows={3}
								maxRows={MAX_ROWS + 1}
								wrap={false}
								oninput={editWorld}
							/>
						</Disclosure>
					{/if}
				</div>
			</Panel>

			<Panel title="Learning" subtitle="the agent">
				<div class="controls">
					<SegmentedControl
						label="Update rule"
						options={ruleOptions}
						value={s.rule}
						onchange={(v) => setRun({ rule: v })}
					/>
					<p class="formula">
						{#if s.rule === 'q-learning'}
							Q(s,a) ← Q(s,a) + α [ r + γ maxₐ′ Q(s′,a′) − Q(s,a) ]
						{:else}
							Q(s,a) ← Q(s,a) + α [ r + γ Q(s′,a′) − Q(s,a) ]
						{/if}
					</p>
					{#if s.problem === 'corridor'}
						<Select
							label="Actions"
							size="sm"
							options={behaviorOptions}
							value={s.behavior}
							onchange={(v) => setRun({ behavior: v })}
						/>
					{/if}
					<div class="fields">
						<Select
							label="Learning rate"
							size="sm"
							options={scheduleOptions}
							value={s.schedule}
							onchange={(v) => setRun({ schedule: v })}
						/>
						{#if s.schedule === 'constant'}
							<NumberField
								label="α"
								value={s.alpha}
								min={0}
								max={1}
								step={0.05}
								size="sm"
								onchange={(v) => setRun({ alpha: v })}
							/>
						{/if}
						{#if epsilonMatters}
							<NumberField
								label="ε"
								value={s.epsilon}
								min={0}
								max={1}
								step={0.05}
								size="sm"
								onchange={(v) => setRun({ epsilon: v })}
							/>
						{/if}
						<NumberField
							label="Episodes"
							value={s.episodes}
							min={1}
							max={MAX_EPISODES}
							step={1}
							size="sm"
							onchange={(v) => setRun({ episodes: v })}
						/>
						<NumberField
							label="Seed"
							value={s.seed}
							min={0}
							max={MAX_SEED}
							size="sm"
							onchange={(v) => setRun({ seed: v })}
						/>
					</div>
					<Button size="sm" onclick={newSeed}>
						{#snippet icon()}<Icon name="shuffle" />{/snippet}
						New seed
					</Button>
					<p class="hint">
						All Q start at 0. ε-greedy: with probability ε a random action, otherwise the best Q
						value (ties broken at random). The seed fixes every random draw, so a run can be
						replayed. Episodes are cut off after 100 steps; a run stops at 20,000 steps.
					</p>
				</div>
			</Panel>
		</div>

		<section class="run" id="q-run" aria-label="Run">
			<div class="step-bar">
				<StepControls {stepper} ariaLabel="Q-learning steps" speeds={[0.5, 1, 2, 4, 8, 32]}>
					{#snippet label(i)}{describeStep(setup, i)}{/snippet}
				</StepControls>
				<div class="episode-buttons">
					<Button
						size="sm"
						variant="ghost"
						disabled={step === 0}
						onclick={() => stepper.set(episodeJump(setup.run, step, -1))}
					>
						{#snippet icon()}<Icon name="first" />{/snippet}
						End of previous episode
					</Button>
					<Button
						size="sm"
						variant="ghost"
						disabled={step >= setup.run.steps.length}
						onclick={() => stepper.set(episodeJump(setup.run, step, 1))}
					>
						{#snippet icon()}<Icon name="last" />{/snippet}
						End of this episode
					</Button>
					<span class="episode-now"
						>{episodeNow
							? `Episode ${episodeNow} of ${setup.run.episodes.length}`
							: 'Before episode 1'}</span
					>
				</div>
			</div>

			{#if worldHasErrors && s.problem === 'grid'}
				<Callout tone="warn">
					The grid text has errors (listed under the editor). The run uses the last world without
					errors.
				</Callout>
			{/if}
			{#each setup.diagnostics as d, i (i)}
				<Callout tone={d.severity === 'warning' ? 'warn' : 'info'}>{d.message}</Callout>
			{/each}

			<div class="views">
				<Panel title="Q table" subtitle={runSubtitle}>
					{#if setup.grid}
						<QGrid
							mdp={setup.grid}
							q={view.q}
							policy={view.policy}
							agent={view.agent}
							{current}
							{selected}
							differs={view.differs}
							label="Q values on the grid after step {step}: four triangles per square (Up, Down, Left, Right). Arrow keys move between squares."
							onselect={(x) => (s.square = setup.mdp.states[x])}
						/>
						<p class="hint">
							Triangles: Q(s, Up), Q(s, Down), Q(s, Left), Q(s, Right), greener when higher, redder
							when lower; the arrow is the greedy action (red where it differs from value
							iteration); the dot is the agent; the outlined triangle was just updated.
						</p>
					{:else}
						<div class="corridor-agent" aria-hidden="true">
							{#each setup.mdp.states as name, i (name)}
								<span class={['sq', { goal: setup.mdp.exits[i] !== null, here: view.agent === i }]}
									>{name}</span
								>
							{/each}
						</div>
					{/if}
					<QTable
						mdp={setup.mdp}
						q={view.q}
						visits={view.visits}
						policy={view.policy}
						optimal={setup.optimal}
						{current}
						{selected}
						onselect={(x) => (s.square = setup.mdp.states[x])}
					/>
					<p class="hint">
						n = times the action was taken in that state. V* and π*: value iteration on the same
						MDP, for comparison.
					</p>
				</Panel>

				<div class="side">
					<Panel
						title="This update"
						subtitle={view.step
							? `episode ${view.step.episode}, step ${view.step.t}`
							: 'before the first step'}
					>
						{#if view.step}
							{@const st = view.step}
							<dl class="update">
								<div>
									<dt>Experience (s, a, r, s′)</dt>
									<dd>{experienceText(setup.mdp, st)}</dd>
								</div>
								<div>
									<dt>Target: what we just saw + best guess after</dt>
									<dd class="mono">
										{formatNumber(st.reward)} + {formatNumber(setup.mdp.gamma)} × {inFormula(
											st.nextValue
										)} = {formatNumber(st.target)}
										<span class="why"
											>({st.terminal
												? `${placeLabel(setup.mdp, st.next)} is an exit: its value`
												: s.rule === 'sarsa' && st.nextAction !== null
													? `${qName(setup.mdp, st.next, st.nextAction)}, the next action taken`
													: `max Q(${setup.mdp.states[st.next]}, ·)`})</span
										>
									</dd>
								</div>
								<div>
									<dt>Surprise (TD error): target − Q(s,a)</dt>
									<dd class="mono">
										{formatNumber(st.target)} − {inFormula(st.old)} = {formatNumber(st.tdError)}
									</dd>
								</div>
								<div>
									<dt>Update with α = {formatNumber(st.alpha)}</dt>
									<dd class="mono">
										{qName(setup.mdp, st.state, st.action)} ← {formatNumber(st.old)} + {formatNumber(
											st.alpha
										)} × {inFormula(st.tdError)} = <strong>{formatNumber(st.value)}</strong>
									</dd>
								</div>
							</dl>
						{:else}
							<p class="hint">All Q values start at 0. Step forward to take the first action.</p>
						{/if}
					</Panel>
					<Panel title="Experiences" subtitle="as on slide 32">
						<ExperienceLog rows={log.rows} hidden={log.hidden} />
					</Panel>
				</div>
			</div>

			<Panel title="Learned policy vs. value iteration" subtitle="after step {step}">
				<PolicyCompare
					mdp={setup.mdp}
					grid={setup.grid}
					learned={view.policy}
					optimal={setup.optimal.policy}
					differs={view.differs}
				/>
				<p class="cite-line"><CitationTag cite={{ deck: 'rl', slide: [31, 33] }} /></p>
			</Panel>

			<p class="keys">
				With focus in the tool: <Kbd>←</Kbd>
				<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
				<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause. In the grid, arrow keys move
				between squares.
			</p>
		</section>

		<Panel title="Exploration vs. exploitation" subtitle="slot machines" id="q-bandit">
			<BanditPanel state={s} onchange={(patch) => Object.assign(s, patch)} />
			<p class="cite-line"><CitationTag cite={{ deck: 'rl', slide: 30 }} /></p>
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
						{#if note.preset}
							{@const p = note.preset}
							<Button size="sm" variant="ghost" onclick={() => openPresetId(p.id)}>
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
								<Button size="sm" onclick={() => openPresetId(p.id)}>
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
	.two {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 900px) {
		.two {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.points {
		margin: 0 0 var(--space-3);
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.6;
	}
	.table-wrap {
		overflow-x: auto;
		margin-bottom: var(--space-2);
	}
	.plain {
		min-width: 100%;
		font-size: var(--text-sm);
	}
	.plain th,
	.plain td {
		padding: 5px 10px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}
	.plain thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.plain caption {
		padding-bottom: var(--space-2);
		font-family: var(--font-serif);
		font-weight: 600;
		text-align: left;
	}
	.map {
		margin-top: var(--space-4);
	}
	.callout-line {
		margin: var(--space-3) 0 var(--space-2);
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accent);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accent-soft);
		font-size: var(--text-sm);
	}
	.flow {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		margin-bottom: var(--space-3);
	}
	.flow-box {
		display: flex;
		flex-direction: column;
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--accent);
		border-radius: var(--radius);
		background: var(--accent-soft);
		font-size: var(--text-sm);
	}
	.flow-box.learn {
		border-color: var(--accept);
		background: var(--accept-soft);
	}
	.flow-arrow {
		padding-left: var(--space-5);
		color: var(--text-3);
	}
	.columns {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
		gap: var(--space-4);
	}
	.column h3 {
		margin: 0 0 var(--space-2);
		font-size: var(--text-lg);
	}
	.setup {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.controls {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.controls > :global(.disclosure) {
		align-self: stretch;
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-4);
	}
	.fields :global(input) {
		width: 7ch;
	}
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.formula {
		margin: 0;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-family: var(--font-serif);
		font-size: var(--text-base);
		overflow-wrap: anywhere;
	}
	.corridor-strip,
	.corridor-agent {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		width: 100%;
	}
	.corridor-agent {
		margin-bottom: var(--space-3);
	}
	.sq {
		position: relative;
		flex: 1 1 3rem;
		max-width: 7rem;
		padding: var(--space-2) var(--space-1);
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		font-size: var(--text-sm);
		font-weight: 600;
		text-align: center;
		white-space: nowrap;
	}
	.sq.goal {
		flex-basis: 5rem;
		border-color: transparent;
		background: var(--info);
		color: var(--accent-contrast);
	}
	.sq.here::after {
		content: '';
		position: absolute;
		top: 4px;
		left: 4px;
		width: 9px;
		height: 9px;
		border: 1.5px solid var(--surface);
		border-radius: 50%;
		background: var(--accent);
	}
	.run {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
		scroll-margin-top: calc(56px + var(--space-4));
	}
	.step-bar {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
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
	.episode-buttons {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-2);
	}
	.episode-now {
		margin-left: auto;
		color: var(--text-2);
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	.views {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 1100px) {
		.views {
			grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		}
	}
	.views :global(.q-grid) {
		margin-bottom: var(--space-2);
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.update {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		margin: 0;
		font-size: var(--text-sm);
	}
	.update dt {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.update dd {
		margin: 2px 0 0;
		overflow-wrap: anywhere;
	}
	.mono {
		font-family: var(--font-mono);
		font-size: 0.92em;
	}
	.why {
		display: block;
		color: var(--text-2);
		font-family: var(--font-sans);
	}
	.cite-line {
		margin: var(--space-3) 0 0;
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
	:global(#q-bandit) {
		scroll-margin-top: calc(56px + var(--space-4));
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
