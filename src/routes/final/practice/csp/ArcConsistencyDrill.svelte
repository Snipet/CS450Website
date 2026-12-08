<!--
@component
Arc consistency practice on a generated constraint network (CSPs and Arc
Consistency, slides 9–16): the domains when the to-do list TDA is empty, the
values one arc deletes from the starting domains, the arcs that must then be
revisited, and what the outcome means. "Show answer" gives the domains, the
whole trace with TDA after every arc, the outcome with domain splitting, and
a link to the arc-consistency tool.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import Select from '$lib/components/ui/Select.svelte';
	import { formatDomain, formatValue, type Outcome, type RevisitRule } from '$lib/theory/csp';
	import { OUTCOME_TEXT } from '$lib/tools/arc-consistency/describe';
	import DomainTable from '$lib/tools/csp/DomainTable.svelte';
	import { listText } from '$lib/tools/csp/view';
	import { toolLink } from '$lib/tools/links';
	import { feedbackTone } from './answers';
	import {
		acDrill,
		acFeedback,
		arcKey,
		arcLabel,
		gradeAc,
		removedValues,
		solutionText,
		traceRows,
		type AcGrade
	} from './arc-consistency-drill';
	import MarkChips from './MarkChips.svelte';
	import NetworkDiagram from './NetworkDiagram.svelte';

	let seed = $state(1);
	let revisit = $state<RevisitRule>('other');
	let deleted = $state<string[][]>([]);
	let arcDeleted = $state<string[]>([]);
	let revisitMarks = $state<string[]>([]);
	let outcome = $state<Outcome | ''>('');
	let grade = $state<AcGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(acDrill(seed, revisit));
	const csp = $derived(drill.csp);
	const name = (v: number) => csp.variables[v].name;
	const x = $derived(name(drill.arc.variable));
	const arc = $derived(arcLabel(drill, drill.arc));
	const removed = $derived(removedValues(drill));
	const trace = $derived(revealed ? traceRows(drill) : []);
	const lines = $derived(grade ? acFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const wrongVariables = $derived(new Set(grade?.wrongVariables ?? []));
	const href = $derived(
		toolLink('arc-consistency', {
			text: drill.text,
			algorithm: 'gac',
			revisit,
			split: drill.outcome === 'several'
		})
	);

	const ruleOptions = [
		{ value: 'other' as const, label: 'c′ ≠ c (textbook)' },
		{ value: 'all' as const, label: 'Slide 14 as written' }
	];
	const outcomeOptions: { value: Outcome | ''; label: string }[] = [
		{ value: '', label: '—' },
		{ value: 'empty', label: 'No solution' },
		{ value: 'unique', label: 'A unique solution' },
		{ value: 'several', label: 'There may or may not be a solution' }
	];

	function reset() {
		deleted = [];
		arcDeleted = [];
		revisitMarks = [];
		outcome = '';
		grade = null;
		revealed = false;
	}

	function next() {
		seed++;
		reset();
	}

	const toggled = (list: readonly string[], key: string) =>
		list.includes(key) ? list.filter((k) => k !== key) : [...list, key];

	function toggleDomain(v: number, key: string) {
		const next = csp.variables.map((_, i) => deleted[i] ?? []);
		next[v] = toggled(next[v], key);
		deleted = next;
		grade = null;
	}

	function submit() {
		const byKey = (v: number, keys: readonly string[]) =>
			drill.start[v].filter((val) => keys.includes(formatValue(val)));
		grade = gradeAc(drill, {
			deleted: csp.variables.map((_, v) => byKey(v, deleted[v] ?? [])),
			arcDeleted: byKey(drill.arc.variable, arcDeleted),
			revisit: revisitMarks,
			outcome: outcome === '' ? null : outcome
		});
	}

	const valueItems = (v: number) =>
		drill.start[v].map((val) => ({
			key: formatValue(val),
			label: formatValue(val),
			name: `${name(v)} = ${formatValue(val)}`
		}));
	const arcItems = $derived(drill.arcs.map((a) => ({ key: arcKey(a), label: arcLabel(drill, a) })));

	const networkLabel = $derived(
		`Constraint network: ${csp.variables
			.map((v, i) => `${v.name} ${formatDomain(drill.start[i])}`)
			.join(
				', '
			)}; constraints ${csp.constraints.map((c) => c.label).join(', ')}. The arc ${arc} is drawn heavy.`
	);
	const rules = $derived(
		[
			'TDA starts with every arc ⟨X, c⟩ in constraint order (each constraint’s variables as written), first in, first out',
			'an arc already on TDA is not added again',
			'the algorithm runs until TDA is empty, also past an empty domain',
			revisit === 'other'
				? 'when processing ⟨X, c⟩ reduces dom(X), every arc ⟨Z, c′⟩ with X among the other variables of c′ goes back on TDA, except for c′ = c (the textbook’s rule)'
				: 'when processing ⟨X, c⟩ reduces dom(X), every arc ⟨Z, c′⟩ with X among the other variables of c′ goes back on TDA, c′ = c included (slide 14 as written)'
		].join('; ') + '.'
	);

	/** "C = 1 (D = 2), C = 3 (D = 4)": each kept value with its support. */
	const supports = $derived(
		drill.arcKept
			.map((k) => {
				const c = csp.constraints[drill.arc.constraint];
				const other = c.scope.findIndex((v) => v !== drill.arc.variable);
				return `${x} = ${formatValue(k.value)} (${name(c.scope[other])} = ${formatValue(k.support[other])})`;
			})
			.join(', ')
	);
	/** "A = 4 has no value of C in dom(C) = {1, 2, 4} that satisfies A < C: delete it. …" */
	const arcSentence = $derived.by(() => {
		const c = csp.constraints[drill.arc.constraint];
		const y = c.scope.find((v) => v !== drill.arc.variable)!;
		const one = drill.arcRemoved.length === 1;
		const vals = listText(drill.arcRemoved.map((v) => `${x} = ${formatValue(v)}`));
		return `${vals} ${one ? 'has' : 'have'} no value of ${name(y)} in dom(${name(y)}) = ${formatDomain(
			drill.start[y]
		)} that satisfies ${c.label}: delete ${one ? 'it' : 'them'}. The other values have a support: ${supports}.`;
	});
	const sameConstraint = $derived(
		drill.arcs.filter(
			(a) => a.constraint === drill.arc.constraint && a.variable !== drill.arc.variable
		)
	);
</script>

<div class="drill">
	<div class="controls">
		<SegmentedControl
			label="Revisit rule"
			showLabel
			options={ruleOptions}
			bind:value={revisit}
			size="sm"
			onchange={() => (grade = null)}
		/>
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">
		Run the arc consistency algorithm on this constraint network. What are the domains when TDA is
		empty? Making the heavy arc {arc} arc consistent with the starting domains deletes which values of
		{x}, and which arcs then need to be revisited? What does the outcome say about solutions?
	</p>
	<p class="rules">{rules}</p>

	<div class="network">
		<NetworkDiagram
			{csp}
			domains={revealed ? drill.final : drill.start}
			removed={revealed ? removed : []}
			arc={drill.arc}
			label={networkLabel}
		/>
	</div>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<fieldset>
			<legend>Domains when TDA is empty (press the values that are deleted)</legend>
			<div class="domains">
				{#each csp.variables as v, i (v.name)}
					<div class="domain-row">
						<span class="dom-name">dom({v.name})</span>
						<MarkChips
							items={valueItems(i)}
							marked={new Set(deleted[i] ?? [])}
							ontoggle={(key) => toggleDomain(i, key)}
							variant="strike"
							label="Values of {v.name}: press to delete"
							answer={revealed ? new Set(removed[i].map(formatValue)) : null}
							invalid={wrongVariables.has(i)}
							mono
						/>
					</div>
				{/each}
			</div>
		</fieldset>

		<fieldset>
			<legend>Values {arc} deletes from the starting dom({x})</legend>
			<MarkChips
				items={valueItems(drill.arc.variable)}
				marked={new Set(arcDeleted)}
				ontoggle={(key) => {
					arcDeleted = toggled(arcDeleted, key);
					grade = null;
				}}
				variant="strike"
				label="Values of {x} deleted by {arc}"
				answer={revealed ? new Set(drill.arcRemoved.map(formatValue)) : null}
				mono
			/>
		</fieldset>

		<fieldset>
			<legend>Arcs to revisit after that deletion</legend>
			<MarkChips
				items={arcItems}
				marked={new Set(revisitMarks)}
				ontoggle={(key) => {
					revisitMarks = toggled(revisitMarks, key);
					grade = null;
				}}
				label="Arcs to revisit"
				answer={revealed ? new Set(drill.revisitArcs.map(arcKey)) : null}
			/>
		</fieldset>

		<div class="last">
			<Select
				label="When TDA is empty, there is"
				options={outcomeOptions}
				bind:value={outcome}
				size="sm"
				onchange={() => (grade = null)}
			/>
			<div class="buttons">
				<Button type="submit" variant="primary" size="sm">Check</Button>
				<Button size="sm" onclick={() => (revealed = !revealed)}>
					{revealed ? 'Hide answer' : 'Show answer'}
				</Button>
			</div>
		</div>
	</form>

	<div aria-live="polite">
		{#if lines}
			<Callout {tone}>
				{#each lines as line, i (i)}<span class="line">{line.text}</span>{/each}
			</Callout>
		{/if}
	</div>

	{#if revealed}
		<div class="reveal">
			<p class="key">A green bar marks the answer in the fields above.</p>
			<h4 class="after-key">Domains</h4>
			<DomainTable
				{csp}
				caption="Domains at the start and when TDA is empty"
				rows={[
					{ label: 'Start', domains: drill.start },
					{ label: 'TDA empty', domains: drill.final, removed, current: true }
				]}
			/>
			<p>
				<strong>{OUTCOME_TEXT[drill.outcome]}.</strong>
				{#if drill.outcome === 'unique'}
					The solution is {solutionText(drill, drill.solutions[0])}.
				{:else if drill.outcome === 'empty'}
					Once one domain is empty, the arcs into it empty its neighbors’ domains as well.
				{:else if drill.solutions.length}
					Domain splitting (split a domain in half, solve each half) finds {drill.solutions
						.length === 1
						? 'one solution'
						: `${drill.solutions.length} solutions`}: {drill.solutions
						.map((s) => solutionText(drill, s))
						.join('; ')}.
				{:else}
					Domain splitting finds no solution: every arc is arc consistent, yet the network has no
					solution (arc consistency does not always detect the lack of a solution).
				{/if}
			</p>

			<h4>The arc {arc}</h4>
			<p>
				With the starting domains, {arcSentence}
			</p>
			<p>
				dom({x}) was reduced, so every arc ⟨Z, c′⟩ with {x} among the other variables of c′ needs to be
				revisited: {listText(drill.revisitArcs.map((a) => arcLabel(drill, a)))}.
				{#if revisit === 'other'}
					{listText(sameConstraint.map((a) => arcLabel(drill, a)))} is left out (c′ ≠ c): the values {x}
					lost had no support there, so they supported nothing.
				{:else}
					This includes {listText(sameConstraint.map((a) => arcLabel(drill, a)))}, as slide 14
					states the rule; the textbook leaves it out (c′ ≠ c).
				{/if}
			</p>

			<h4>Trace ({drill.run.checks} arc checks)</h4>
			<ol class="trace">
				{#each trace as row, i (i)}
					<li class={{ removes: row.removes, note: row.check === null }}>
						<span class="num">{row.check ?? '·'}</span>
						<div>
							<span>{row.text}</span>
							{#if row.todo.length}
								<span class="todo">TDA: {row.todo.join(', ')}</span>
							{:else if row.check !== null}
								<span class="todo">TDA: empty</span>
							{/if}
						</div>
					</li>
				{/each}
			</ol>

			<p class="cites">
				<CitationTag cite={{ deck: 'csp-pm', slide: [11, 12] }} />
				<CitationTag cite={{ deck: 'csp-pm', slide: [13, 15] }} />
				<CitationTag cite={{ deck: 'csp-pm', slide: 16 }} />
				{#if drill.kind === 'several-unsolvable'}<CitationTag
						cite={{ deck: 'csp', slide: 42 }}
					/>{/if}
			</p>
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" {href}>
					Open in the arc-consistency tool <Icon name="arrow-right" size={15} />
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
	.prompt,
	.rules {
		margin: 0;
	}
	.rules {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.network {
		min-width: 0;
	}
	.answers {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: var(--space-2);
		padding: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 500;
	}
	.domains {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
	.domain-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-2);
	}
	.dom-name {
		min-width: 4.5rem;
		font-family: var(--font-serif);
		font-style: italic;
	}
	.last {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-4);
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
	h4 {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	h4:first-child,
	h4.after-key {
		margin-top: 0;
	}
	.key {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.trace {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	.trace li {
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr);
		gap: var(--space-2);
		overflow-wrap: anywhere;
	}
	.trace li > div {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.num {
		color: var(--text-3);
		font-variant-numeric: tabular-nums;
		text-align: right;
	}
	.trace li.removes .num {
		color: var(--reject);
		font-weight: 700;
	}
	.trace li.note {
		color: var(--text-2);
	}
	.todo {
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.cites {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
	.tool-link {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		align-self: flex-start;
		font-weight: 500;
	}
</style>
