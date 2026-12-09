<script lang="ts">
	import {
		Badge,
		Button,
		Callout,
		CitationTag,
		Disclosure,
		Icon,
		NumberField,
		Panel,
		PresetMenu,
		RichText,
		SegmentedControl,
		Select,
		TextField,
		Toggle,
		ToolPage,
		type Preset
	} from '$lib/components/ui';
	import {
		MAX_QUEENS,
		MAX_WORD_LENGTH,
		MIN_QUEENS,
		cryptarithm,
		domainConsistency,
		formatDomain,
		formatValue,
		hasUnary,
		initialDomains,
		parseCspText,
		solveAll,
		type Csp,
		type Value
	} from '$lib/theory/csp';
	import { hasErrors } from '$lib/theory/diagnostics';
	import { tool } from '$lib/tools/catalog/csp';
	import AustraliaMap from '$lib/tools/csp/AustraliaMap.svelte';
	import ConstraintGraph from '$lib/tools/csp/ConstraintGraph.svelte';
	import ConstraintNetwork from '$lib/tools/csp/ConstraintNetwork.svelte';
	import CrosswordGrid from '$lib/tools/csp/CrosswordGrid.svelte';
	import CryptView from '$lib/tools/csp/CryptView.svelte';
	import CspEditor from '$lib/tools/csp/CspEditor.svelte';
	import QueensBoard from '$lib/tools/csp/QueensBoard.svelte';
	import SudokuGrid from '$lib/tools/csp/SudokuGrid.svelte';
	import ValueChip from '$lib/tools/csp/ValueChip.svelte';
	import { DEFINITIONS, QUESTIONS } from '$lib/tools/csp/content';
	import {
		analyze,
		cleanRecord,
		nextValue,
		solutionsText,
		spaceText,
		statusSentence,
		withValue
	} from '$lib/tools/csp/explore';
	import {
		crosswordMisfits,
		sudokuCandidates,
		sudokuCells,
		sudokuConflicts
	} from '$lib/tools/csp/grids';
	import { CSP_PRESETS, matchPreset, presetById } from '$lib/tools/csp/presets';
	import {
		SUDOKU_GRIDS,
		completeCspState,
		defaultCspState,
		isSavedCspState,
		problemText,
		type CspProblemId,
		type CspToolState,
		type DrawingId,
		type SavedCspState,
		type SudokuId
	} from '$lib/tools/csp/state';
	import { displayName, groupDomains, listText } from '$lib/tools/csp/view';
	import { toolLink } from '$lib/tools/links';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultCspState();

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	let problem = $state<CspProblemId>(initial.problem);
	let n = $state(initial.n);
	let words = $state<[string, string, string]>([...initial.words]);
	let sudoku = $state<SudokuId>(initial.sudoku);
	/** Custom CSP text as typed, and the last version without errors. */
	let text = $state(initial.text);
	let validText = $state(initial.text);
	let assignment = $state<Record<string, Value>>({});
	let candidates = $state(initial.candidates);
	let consistent = $state(initial.consistent);
	let drawing = $state<DrawingId>(initial.drawing);

	const current = $derived<CspToolState>({
		problem,
		n,
		words,
		sudoku,
		text: validText,
		assignment,
		candidates,
		consistent,
		drawing
	});

	syncToHash<SavedCspState>(() => current, {
		validate: isSavedCspState,
		onLoad(saved) {
			load(completeCspState(saved, presetById));
		}
	});

	function load(s: CspToolState) {
		problem = s.problem;
		n = s.n;
		words = [...s.words];
		sudoku = s.sudoku;
		text = s.text;
		validText = hasErrors(parseCspText(s.text).diagnostics) ? defaultCspState().text : s.text;
		assignment = { ...s.assignment };
		candidates = s.candidates;
		consistent = s.consistent;
		drawing = s.drawing;
	}

	const presetId = $derived(matchPreset(current)?.id ?? null);
	const preset = $derived(CSP_PRESETS.find((p) => p.id === presetId) ?? null);

	function loadPreset(p: Preset<CspToolState>) {
		load(presetById(p.id)!);
	}

	// ------------------------------------------------------------------
	// The problem
	// ------------------------------------------------------------------

	const source = $derived(problemText({ ...current, text: validText }));
	const parsed = $derived(parseCspText(source.text));
	const csp = $derived<Csp>(parsed.csp ?? parseCspText(defaultCspState().text).csp!);
	const editorParse = $derived(problem === 'custom' ? parseCspText(text) : parsed);
	const textHasErrors = $derived(problem === 'custom' && hasErrors(editorParse.diagnostics));
	const puzzle = $derived(problem === 'crypt' ? (cryptarithm(...words).puzzle ?? null) : null);
	const grid = $derived(SUDOKU_GRIDS[sudoku]);

	/** The values checked: for Sudoku, the givens plus the entries. */
	const values = $derived.by<Record<string, Value>>(() => {
		if (problem !== 'sudoku') return assignment;
		const out: Record<string, Value> = {};
		for (const cell of sudokuCells(grid, assignment))
			if (cell.value !== null) out[cell.name] = cell.value;
		return out;
	});
	const analysis = $derived(analyze(csp, values));
	const report = $derived(analysis.report);
	const unaryNames = $derived(hasUnary(csp));
	const dc = $derived(domainConsistency(csp));
	const shownDomains = $derived(consistent ? dc.domains : initialDomains(csp));
	const solutions = $derived(solveAll(csp, { limit: 1000, keep: 25, maxNodes: 100_000 }));
	let solutionIndex = $state(0);

	// ------------------------------------------------------------------
	// Editing
	// ------------------------------------------------------------------

	function setProblem(p: CspProblemId) {
		if (p === problem) return;
		if (p === 'custom') {
			text = source.text;
			validText = source.text;
		}
		problem = p;
		assignment = {};
		solutionIndex = 0;
	}

	function setValue(name: string, value: Value | undefined) {
		assignment = withValue(assignment, name, value);
	}

	function cycle(name: string) {
		const i = csp.variables.findIndex((v) => v.name === name);
		if (i < 0) return;
		setValue(name, nextValue(csp.variables[i].domain, assignment[name]));
	}

	function placeQueen(row: number, col: number) {
		const name = `Q${row + 1}`;
		setValue(name, assignment[name] === col ? undefined : col);
	}

	function editText(value: string) {
		text = value;
		if (problem !== 'custom') {
			if (value === source.text) return;
			problem = 'custom';
		}
		const r = parseCspText(value);
		if (hasErrors(r.diagnostics) || value === validText) return;
		validText = value;
		assignment = cleanRecord(r.csp!, assignment);
	}

	function setN(v: number) {
		n = v;
		assignment = {};
	}

	/** The words as typed (they follow `words` when it changes from elsewhere). */
	let wordDraft = $derived<[string, string, string]>([...words]);
	const wordErrors = $derived(cryptarithm(...wordDraft).diagnostics);
	function editWord(k: 0 | 1 | 2, value: string) {
		const next = [...wordDraft] as [string, string, string];
		next[k] = value.toUpperCase().slice(0, MAX_WORD_LENGTH + 2);
		wordDraft = next;
		if (!cryptarithm(...next).diagnostics.length) {
			words = next;
			assignment = {};
		}
	}

	function fillSolution() {
		const sols = solutions.solutions;
		if (!sols.length) return;
		const s = sols[solutionIndex % sols.length];
		solutionIndex = (solutionIndex + 1) % sols.length;
		const out: Record<string, Value> = {};
		csp.variables.forEach((v, i) => (out[v.name] = s[i]));
		if (problem === 'sudoku')
			for (const cell of sudokuCells(grid, {})) if (cell.given !== null) delete out[cell.name];
		assignment = out;
	}

	function clear() {
		assignment = {};
		solutionIndex = 0;
	}

	// ------------------------------------------------------------------
	// Views
	// ------------------------------------------------------------------

	const problemOptions: { value: CspProblemId; label: string }[] = [
		{ value: 'australia', label: 'Map coloring' },
		{ value: 'queens', label: 'n-queens' },
		{ value: 'crypt', label: 'Cryptarithmetic' },
		{ value: 'sudoku', label: 'Sudoku' },
		{ value: 'scheduling', label: 'Scheduling activities' },
		{ value: 'crossword', label: 'Crossword puzzle' },
		{ value: 'custom', label: 'CSP text' }
	];
	const sudokuOptions: { value: SudokuId; label: string }[] = [
		{ value: 'slide-10', label: 'Slide 10' },
		{ value: 'slide-1', label: 'Slides 1–2' }
	];
	const drawingOptions: { value: DrawingId; label: string; title: string }[] = [
		{
			value: 'network',
			label: 'Constraint network',
			title: 'Ovals for variables, rectangles for constraints'
		},
		{
			value: 'graph',
			label: 'Constraint graph',
			title: 'An edge between variables that share a constraint'
		}
	];

	const violatedNames = $derived(
		analysis.violatedPairs.map(([a, b]) => [csp.variables[a].name, csp.variables[b].name] as const)
	);
	const sudokuView = $derived.by(() => {
		if (problem !== 'sudoku') return null;
		const cells = sudokuCells(grid, assignment);
		return {
			cells,
			conflicts: sudokuConflicts(cells),
			candidates: candidates ? sudokuCandidates(cells) : null
		};
	});
	const misfits = $derived(problem === 'crossword' ? crosswordMisfits(assignment) : []);
	const groups = $derived(groupDomains(csp, initialDomains(csp)));
	const showTable = $derived(problem !== 'sudoku' && csp.variables.length <= 30);
	const statusIcon = { satisfied: 'check', violated: 'x', unchecked: 'minus' } as const;
	const statusWord = {
		satisfied: 'satisfied',
		violated: 'violated',
		unchecked: 'not checked: a variable is unassigned'
	} as const;

	const backtrackingLink = $derived(toolLink('backtracking', { text: source.text }));
	const arcLink = $derived(toolLink('arc-consistency', { text: source.text }));
	const drawingLabel = $derived(
		`${csp.variables.length} variables and ${csp.constraints.length} constraints. ${statusSentence(csp, analysis)}`
	);
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={CSP_PRESETS} selected={presetId} onselect={loadPreset} align="end" />
	{/snippet}

	<div class="tool">
		<div class="setup">
			<Panel title="Problem">
				<div class="controls">
					<Select label="Problem" options={problemOptions} value={problem} onchange={setProblem} />
					{#if problem === 'queens'}
						<NumberField
							label="Board size n"
							value={n}
							min={MIN_QUEENS}
							max={MAX_QUEENS}
							size="sm"
							onchange={setN}
						/>
					{:else if problem === 'sudoku'}
						<SegmentedControl
							label="Puzzle"
							showLabel
							size="sm"
							options={sudokuOptions}
							value={sudoku}
							onchange={(v) => {
								sudoku = v;
								assignment = {};
							}}
						/>
					{:else if problem === 'crypt'}
						<div class="words">
							<TextField
								label="First word"
								size="sm"
								mono
								value={wordDraft[0]}
								maxlength={MAX_WORD_LENGTH}
								oninput={(e) => editWord(0, e.currentTarget.value)}
							/>
							<span class="sym" aria-hidden="true">+</span>
							<TextField
								label="Second word"
								size="sm"
								mono
								value={wordDraft[1]}
								maxlength={MAX_WORD_LENGTH}
								oninput={(e) => editWord(1, e.currentTarget.value)}
							/>
							<span class="sym" aria-hidden="true">=</span>
							<TextField
								label="Sum"
								size="sm"
								mono
								value={wordDraft[2]}
								maxlength={MAX_WORD_LENGTH + 1}
								oninput={(e) => editWord(2, e.currentTarget.value)}
							/>
						</div>
						{#each wordErrors as d (d.message)}
							<p class="error">{d.message}</p>
						{/each}
					{/if}
				</div>

				{#if preset}
					<div class="preset-note">
						<p><strong>{preset.label}.</strong> {preset.description}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}

				{#if backtrackingLink || arcLink}
					<p class="links">
						{#if backtrackingLink}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a href={backtrackingLink}
								><Icon name="arrow-right" size={14} /> Backtracking search on this CSP</a
							>
						{/if}
						{#if arcLink}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a href={arcLink}><Icon name="arrow-right" size={14} /> Arc consistency on this CSP</a
							>
						{/if}
					</p>
				{/if}
			</Panel>

			<Panel
				title="Formulation"
				subtitle="{csp.variables.length} variables · {csp.constraints.length} constraints"
			>
				<dl class="formulation">
					<div>
						<dt>Variables</dt>
						<dd class="vars">
							{csp.variables.length > 24
								? `${csp.variables
										.slice(0, 3)
										.map((v) => displayName(v.name))
										.join(', ')}, …, ${displayName(csp.variables[csp.variables.length - 1].name)}`
								: csp.variables.map((v) => displayName(v.name)).join(', ')}
						</dd>
					</div>
					<div>
						<dt>Domains</dt>
						<dd>
							<ul class="domains">
								{#each groups as g (g.names.join())}
									<li>
										<span class="gnames"
											>{g.names.length === csp.variables.length && groups.length === 1
												? 'All'
												: g.names.length > 6
													? `${displayName(g.names[0])} … ${displayName(g.names[g.names.length - 1])}`
													: g.names.map(displayName).join(', ')}:</span
										>
										<span class="mono">{formatDomain(g.domain)}</span>
									</li>
								{/each}
							</ul>
						</dd>
					</div>
					<div>
						<dt>Constraints</dt>
						<dd>
							<ul class="constraints" aria-label="Constraints and their status">
								{#each csp.constraints as c (c.id)}
									{@const st = report.status[c.id]}
									<li class={st}>
										<Icon name={statusIcon[st]} size={14} />
										<span class="label">{c.label}</span>
										<span class="visually-hidden">: {statusWord[st]}</span>
									</li>
								{/each}
							</ul>
						</dd>
					</div>
				</dl>
				{#if textHasErrors}
					<Callout tone="warn">
						The CSP text has errors (listed under the editor). The views show the last CSP without
						errors.
					</Callout>
				{/if}
			</Panel>
		</div>

		<div class="views">
			<Panel
				title={problem === 'australia'
					? 'Map and constraint graph'
					: problem === 'queens'
						? 'Board'
						: problem === 'crypt'
							? 'Column addition'
							: problem === 'sudoku'
								? 'Grid'
								: problem === 'crossword'
									? 'Grid'
									: drawing === 'graph'
										? 'Constraint graph'
										: 'Constraint network'}
				subtitle={problem === 'australia'
					? 'click a region to change its color'
					: problem === 'queens'
						? 'click a square to place or remove the row’s queen'
						: problem === 'sudoku'
							? 'type digits 1–9'
							: undefined}
			>
				<div class="visual">
					{#if problem === 'australia'}
						<div class="pair">
							<AustraliaMap
								{values}
								violated={violatedNames}
								onselect={cycle}
								label="Map of Australia. {statusSentence(csp, analysis)}"
							/>
							<ConstraintGraph
								{csp}
								values={analysis.assignment}
								violated={analysis.violatedPairs}
								label="Constraint graph of the map: {drawingLabel}"
								maxHeight={320}
							/>
						</div>
					{:else if problem === 'queens'}
						<QueensBoard
							{n}
							values={analysis.assignment}
							violated={analysis.violatedPairs}
							onselect={placeQueen}
							label="{n} by {n} board. {statusSentence(csp, analysis)}"
						/>
					{:else if problem === 'crypt' && puzzle}
						<CryptView {puzzle} {values} />
					{:else if sudokuView}
						<SudokuGrid
							cells={sudokuView.cells}
							conflicts={sudokuView.conflicts}
							candidates={sudokuView.candidates}
							onchange={(name, v) => setValue(name, v ?? undefined)}
						/>
						<div class="under">
							<Toggle label="Show candidates" bind:checked={candidates} />
							<p class="hint">
								Candidates: the values 1–9 not yet used in the square’s row, column and box.
							</p>
						</div>
					{:else if problem === 'crossword'}
						<div class="stack">
							<CrosswordGrid {values} />
							<ConstraintNetwork
								{csp}
								domains={shownDomains}
								unary={!consistent}
								values={analysis.assignment}
								status={report.status}
								label="Constraint network of the crossword: {drawingLabel}"
								maxHeight={380}
							/>
						</div>
						{#if misfits.length}
							<p class="error">
								{listText(misfits)}
								{misfits.length === 1 ? 'has' : 'have'} a word of the wrong length.
							</p>
						{/if}
					{:else if drawing === 'graph' && problem === 'custom'}
						<ConstraintGraph
							{csp}
							domains={shownDomains}
							values={analysis.assignment}
							violated={analysis.violatedPairs}
							label="Constraint graph: {drawingLabel}"
						/>
					{:else}
						<ConstraintNetwork
							{csp}
							domains={shownDomains}
							unary={!consistent}
							values={analysis.assignment}
							status={report.status}
							label="Constraint network: {drawingLabel}"
						/>
					{/if}
					{#if problem === 'custom'}
						<SegmentedControl
							label="Drawing"
							size="sm"
							options={drawingOptions}
							value={drawing}
							onchange={(v) => (drawing = v)}
						/>
					{/if}
					{#if unaryNames && problem !== 'sudoku'}
						<Toggle
							label="Domain consistent"
							description="Remove the values unary constraints rule out and leave those constraints out of the drawing, as slide 10 does."
							bind:checked={consistent}
						/>
					{/if}
				</div>
			</Panel>

			<Panel title="Assignment" subtitle="{report.assigned} of {csp.variables.length} assigned">
				<p class="status" role="status">
					{#if report.solution}
						<Badge tone="accept">Solution</Badge>
					{:else if !report.consistent}
						<Badge tone="reject">Inconsistent</Badge>
					{:else if report.complete}
						<Badge tone="accept">Complete</Badge>
					{:else}
						<Badge tone="info">Partial</Badge>
					{/if}
					<span>{statusSentence(csp, analysis)}</span>
				</p>
				<div class="buttons">
					<Button size="sm" onclick={clear} disabled={!Object.keys(assignment).length}>
						{#snippet icon()}<Icon name="eraser" />{/snippet}
						Clear
					</Button>
					<Button size="sm" onclick={fillSolution} disabled={!solutions.solutions.length}>
						{#snippet icon()}<Icon name="check" />{/snippet}
						{solutions.solutions.length > 1 ? 'Show a solution (next)' : 'Show a solution'}
					</Button>
				</div>
				{#if showTable}
					<div class="table-wrap">
						<table class="assign">
							<thead>
								<tr>
									<th scope="col">Variable</th>
									<th scope="col">Domain</th>
									<th scope="col">Value</th>
								</tr>
							</thead>
							<tbody>
								{#each csp.variables as v, i (v.name)}
									{@const a = analysis.assignment[i]}
									<tr
										class:bad={report.violated.some((id) => csp.constraints[id].scope.includes(i))}
									>
										<th scope="row">{displayName(v.name)}</th>
										<td>
											<span class="chips">
												{#each shownDomains[i] as x (x)}
													<ValueChip value={x} chosen={a === x} />
												{/each}
												{#if !shownDomains[i].length}<span class="error">∅</span>{/if}
											</span>
										</td>
										<td>
											<Select
												label="Value of {v.name}"
												hideLabel
												size="sm"
												options={[
													{ value: '', label: '—' },
													...v.domain.map((x) => ({ value: formatValue(x), label: formatValue(x) }))
												]}
												value={a === undefined ? '' : formatValue(a)}
												onchange={(s) =>
													setValue(
														v.name,
														s === '' ? undefined : v.domain.find((x) => formatValue(x) === s)
													)}
											/>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
			</Panel>
		</div>

		<div class="views">
			<Panel title="Counts" subtitle="computed">
				<dl class="counts">
					<div class="count">
						<dt>Assignment space D = D₁ × … × Dₙ</dt>
						<dd>{spaceText(initialDomains(csp))}</dd>
					</div>
					{#if !dc.consistent}
						<div class="count">
							<dt>After domain consistency</dt>
							<dd>{spaceText(dc.domains)}</dd>
						</div>
					{/if}
					<div class="count">
						<dt>Solutions</dt>
						<dd>{solutionsText(solutions)}</dd>
					</div>
				</dl>
				<p class="hint">
					Generate-and-test checks every assignment of the space
					<CitationTag cite={{ deck: 'csp-pm', slide: 4 }} />. The solutions are counted by
					backtracking search (at most 1,000, and 100,000 values tried).
				</p>
			</Panel>
			<Panel
				title="Domain consistency"
				subtitle={dc.consistent
					? 'every variable is domain consistent'
					: `${dc.removals.length} unary ${dc.removals.length === 1 ? 'constraint removes' : 'constraints remove'} values`}
			>
				{#if dc.consistent}
					<p class="hint">
						{unaryNames
							? 'The unary constraints rule out no value of any domain.'
							: 'There are no unary constraints: no value of a domain is ruled impossible on its own.'}
					</p>
				{:else}
					<ul class="removals">
						{#each dc.removals as r (r.constraint)}
							<li>
								<strong>{displayName(csp.variables[r.variable].name)}</strong>:
								{listText(
									r.values.map((x) => `${csp.variables[r.variable].name} = ${formatValue(x)}`)
								)}
								{r.values.length === 1 ? 'violates' : 'violate'}
								<span class="mono">{csp.constraints[r.constraint].label}</span>
							</li>
						{/each}
					</ul>
				{/if}
				<p class="hint">
					A variable is domain consistent if no value of its domain is ruled impossible by any of
					the constraints. <CitationTag cite={{ deck: 'csp-pm', slide: [7, 8] }} />
				</p>
			</Panel>
		</div>

		<Panel
			title="CSP text"
			subtitle={problem === 'custom' ? 'editable' : 'editing it makes a copy'}
		>
			<Disclosure summary="Show the CSP text" openSummary="Hide the CSP text" variant="boxed">
				<CspEditor
					text={problem === 'custom' ? text : source.text}
					diagnostics={editorParse.diagnostics}
					oninput={editText}
				/>
			</Disclosure>
		</Panel>

		<Panel title="Definitions">
			<dl class="defs">
				{#each DEFINITIONS as d (d.id)}
					<div class="def">
						<dt>{d.term}</dt>
						<dd><RichText text={d.text} /> <CitationTag cite={d.cite} /></dd>
					</div>
				{/each}
			</dl>
		</Panel>

		<Panel title="Questions from the slides">
			<div class="questions">
				{#each QUESTIONS as q (q.id)}
					<div class="question">
						<p class="q"><RichText text={q.question} /></p>
						<CitationTag cite={q.cite} />
						<Disclosure openSummary="Hide answer">
							<p><RichText text={q.answer} /></p>
							{#if q.preset}
								{@const p = q.preset}
								<Button
									size="sm"
									onclick={() => loadPreset(CSP_PRESETS.find((x) => x.id === p.id)!)}
								>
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
	.tool :global(.btn) {
		max-width: 100%;
		height: auto;
		white-space: normal;
		text-align: left;
	}
	.tool {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.setup,
	.views {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		}
		.views {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		}
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-3) var(--space-4);
	}
	.words {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2);
	}
	.words :global(input) {
		width: 7rem;
	}
	.sym {
		padding-bottom: 6px;
		color: var(--text-2);
		font-size: var(--text-lg);
	}
	.error {
		margin: var(--space-1) 0 0;
		color: var(--reject);
		font-size: var(--text-sm);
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
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
		margin: var(--space-3) 0 0;
		font-size: var(--text-sm);
	}
	.links a {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.formulation {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		margin: 0;
	}
	.formulation dt {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.formulation dd {
		margin: 2px 0 0;
	}
	.vars {
		font-family: var(--font-serif);
		font-size: var(--text-lg);
		font-style: italic;
		overflow-wrap: anywhere;
	}
	.domains,
	.constraints,
	.removals {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.domains li {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--space-2);
		overflow-wrap: anywhere;
	}
	.gnames {
		font-family: var(--font-serif);
		font-style: italic;
	}
	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
	}
	.constraints {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		max-height: 16rem;
		overflow-y: auto;
	}
	.constraints li {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 1px 8px;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.constraints .label {
		color: var(--text);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		overflow-wrap: anywhere;
	}
	.constraints li.satisfied {
		border-color: var(--accept);
		background: var(--accept-soft);
		color: var(--accept);
	}
	.constraints li.violated {
		border-color: var(--reject);
		background: var(--reject-soft);
		color: var(--reject);
	}
	.visual {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-3);
	}
	.visual > :global(*) {
		max-width: 100%;
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		width: 100%;
		align-items: center;
	}
	@media (min-width: 640px) {
		.pair {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.stack {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-4);
		width: 100%;
	}
	.under {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-1);
	}
	.hint {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.status {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-2);
		margin: 0;
		font-size: var(--text-sm);
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: var(--space-3) 0;
	}
	.table-wrap {
		max-width: 100%;
		max-height: 28rem;
		overflow: auto;
	}
	.assign {
		width: 100%;
		font-size: var(--text-sm);
	}
	.assign th,
	.assign td {
		padding: 4px 6px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: middle;
	}
	.assign thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.assign tbody th {
		font-family: var(--font-serif);
		font-style: italic;
		white-space: nowrap;
	}
	.assign tr.bad th {
		color: var(--reject);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 3px;
	}
	.counts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
		gap: var(--space-3);
		margin: 0;
	}
	.count dt {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.count dd {
		margin: 0;
		font-size: var(--text-lg);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.removals li + li {
		margin-top: var(--space-1);
	}
	.defs {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-3) var(--space-5);
		margin: 0;
	}
	@media (min-width: 900px) {
		.defs {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.def dt {
		font-weight: 600;
	}
	.def dd {
		margin: 2px 0 0;
		color: var(--text-2);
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
