<!--
@component
Ordering heuristics practice on a map-coloring CSP (the Australia map or a
generated map) with some regions colored: the variables with the minimum
remaining values, the degree heuristic's pick alone and as MRV's
tie-breaker, and one variable's least-constraining-value order with the
legal values its neighbors keep. "Show answer" tabulates the legal values
and degrees, works out each value's effect, and links to the backtracking
tool at that point of the search.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import Select from '$lib/components/ui/Select.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import { formatValue, neighbors, type Value } from '$lib/theory/csp';
	import AustraliaMap from '$lib/tools/csp/AustraliaMap.svelte';
	import ValueChip from '$lib/tools/csp/ValueChip.svelte';
	import { listText, plural } from '$lib/tools/csp/view';
	import { toolLink } from '$lib/tools/links';
	import { feedbackTone } from './answers';
	import GridMapView from './GridMapView.svelte';
	import MarkChips from './MarkChips.svelte';
	import {
		gradeOrdering,
		orderingDrill,
		orderingFeedback,
		partialText,
		toolStep,
		variableName,
		type MapSource,
		type OrderingGrade
	} from './ordering-drill';

	let source = $state<MapSource>('australia');
	let seed = $state(1);
	let mrv = $state<string[]>([]);
	let degree = $state(-1);
	let mrvDegree = $state(-1);
	let left = $state<string[]>([]);
	let order = $state('');
	let grade = $state<OrderingGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(orderingDrill(seed, source));
	const csp = $derived(drill.csp);
	const name = (v: number) => variableName(drill, v);
	const x = $derived(name(drill.lcvVariable));
	const nb = $derived(neighbors(csp));
	const lines = $derived(grade ? orderingFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const wrongLeft = $derived(new Set(grade?.wrongLeft ?? []));
	const href = $derived(
		toolLink('backtracking', {
			text: drill.text,
			first: partialText(drill),
			variableOrdering: 'mrv-degree',
			valueOrdering: 'lcv',
			inference: 'none',
			step: toolStep(drill)
		})
	);

	const sourceOptions = [
		{ value: 'australia' as const, label: 'Australia' },
		{ value: 'generated' as const, label: 'Generated map' }
	];
	const variableOptions = $derived([
		{ value: -1, label: '—' },
		...drill.unassigned.map((v) => ({ value: v, label: name(v) }))
	]);
	const mrvItems = $derived(drill.unassigned.map((v) => ({ key: String(v), label: name(v) })));
	const record = $derived(
		Object.fromEntries(csp.variables.map((v, i) => [v.name, drill.values[i]])) as Record<
			string,
			Value | undefined
		>
	);
	const listOrder = $derived(csp.variables.map((v) => v.name).join(', '));
	const colors = $derived(csp.variables[0].domain.map(formatValue).join(', '));
	const colorSet = $derived(`{${colors}}`);

	function reset() {
		mrv = [];
		degree = -1;
		mrvDegree = -1;
		left = [];
		order = '';
		grade = null;
		revealed = false;
	}

	function next() {
		seed++;
		reset();
	}

	function submit() {
		grade = gradeOrdering(drill, {
			mrv: mrv.map(Number),
			degree: degree < 0 ? null : degree,
			mrvDegree: mrvDegree < 0 ? null : mrvDegree,
			left: drill.lcvValues.map((_, i) => left[i] ?? ''),
			order
		});
	}

	function setLeft(i: number, value: string) {
		const next = drill.lcvValues.map((_, k) => left[k] ?? '');
		next[i] = value;
		left = next;
		grade = null;
	}

	const unassignedNeighbors = (v: number) => nb[v].filter((u) => drill.values[u] === undefined);
	const candidate = (v: number) => drill.state.candidates.find((c) => c.variable === v)!;
	const fewest = $derived(candidate(drill.mrvSet[0]).legal);
	const most = $derived(candidate(drill.state.degree.variable).degree);
	const names = (list: readonly number[]) => listText(list.map(name));

	const mapLabel = $derived(
		`Map with ${partialText(drill)} colored; ${x} is outlined. The other regions are not colored.`
	);
</script>

<div class="drill">
	<div class="controls">
		<SegmentedControl
			label="Map"
			showLabel
			options={sourceOptions}
			bind:value={source}
			size="sm"
			onchange={() => {
				seed = 1;
				reset();
			}}
		/>
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">
		Map coloring with the colors {colorSet}; adjacent regions must have different colors. {partialText(
			drill
		)}
		{drill.partial.length === 1 ? 'is' : 'are'} assigned{drill.cite
			? ' (the state of slide 25)'
			: ''}. Which variables have the fewest legal values (MRV)? Which variable does the degree
		heuristic (most constraining variable) pick, and which does MRV pick with the degree heuristic
		as its tie-breaker? For {x}, how many legal values do its unassigned neighbors keep after each
		of its values, and in which order does least constraining value try them?
	</p>
	<p class="rules">
		No inference: a legal value is a color no assigned neighbor has. Degree: the number of
		unassigned neighbors. Ties go to the variable listed first ({listOrder}); least constraining
		value breaks ties in the order {colors}.
	</p>

	<div class="map">
		{#if drill.map}
			<GridMapView
				map={drill.map}
				values={drill.values}
				current={drill.lcvVariable}
				label={mapLabel}
			/>
		{:else}
			<AustraliaMap values={record} current={x} label={mapLabel} maxWidth={420} />
		{/if}
	</div>
	<p class="constraints">
		Constraints: {csp.constraints.map((c) => c.label).join(', ')}.
	</p>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<fieldset>
			<legend>Variables with the fewest legal values (MRV): mark all of them</legend>
			<MarkChips
				items={mrvItems}
				marked={new Set(mrv)}
				ontoggle={(key) => {
					mrv = mrv.includes(key) ? mrv.filter((k) => k !== key) : [...mrv, key];
					grade = null;
				}}
				label="Variables with the fewest legal values"
				answer={revealed ? new Set(drill.mrvSet.map(String)) : null}
			/>
		</fieldset>

		<div class="picks">
			<Select
				label="Degree heuristic picks"
				options={variableOptions}
				bind:value={degree}
				size="sm"
				onchange={() => (grade = null)}
			/>
			<Select
				label="MRV with the degree tie-breaker picks"
				options={variableOptions}
				bind:value={mrvDegree}
				size="sm"
				onchange={() => (grade = null)}
			/>
		</div>

		<fieldset>
			<legend>Least constraining value for {x}</legend>
			<div class="lcv">
				{#each drill.lcvValues as value, i (value)}
					<div class={['count', { wrong: wrongLeft.has(i) }]}>
						<TextField
							label="Values left after {x} = {formatValue(value)}"
							value={left[i] ?? ''}
							oninput={(e) => setLeft(i, e.currentTarget.value)}
							size="sm"
							inputmode="numeric"
							maxlength={4}
						/>
					</div>
				{/each}
				<div class="order">
					<TextField
						label="LCV order"
						bind:value={order}
						placeholder={drill.lcvValues.map(formatValue).join(', ')}
						size="sm"
						maxlength={80}
						oninput={() => (grade = null)}
					/>
				</div>
			</div>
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
				{#each lines as line, i (i)}<span class="line">{line.text}</span>{/each}
			</Callout>
		{/if}
	</div>

	{#if revealed}
		<div class="reveal">
			<p class="key">A green bar marks the answer in the fields above.</p>
			<h4 class="after-key">Variables</h4>
			<div class="table-wrap">
				<table>
					<caption class="visually-hidden">
						Legal values and unassigned neighbors of each unassigned variable
					</caption>
					<thead>
						<tr>
							<th scope="col">Variable</th>
							<th scope="col">Legal values</th>
							<th scope="col">Unassigned neighbors</th>
						</tr>
					</thead>
					<tbody>
						{#each drill.state.candidates as c (c.variable)}
							<tr
								class={{
									mrv: drill.mrvSet.includes(c.variable),
									pick: c.variable === drill.state.mrvDegree.variable
								}}
							>
								<th scope="row">{name(c.variable)}</th>
								<td>
									<span class="values">
										{#each drill.state.legal[c.variable] as v (v)}<ValueChip
												value={v}
												compact
											/>{/each}
										{#if !c.legal}<span class="none">none</span>{/if}
									</span>
									<span class="n">{c.legal}</span>
								</td>
								<td>
									<span class="nbrs">{names(unassignedNeighbors(c.variable)) || '—'}</span>
									<span class="n">{c.degree}</span>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p>
				<strong>MRV:</strong>
				{drill.mrvSet.length === 1
					? `${names(drill.mrvSet)} has ${plural(fewest, 'legal value')}, the fewest.`
					: `${names(drill.mrvSet)} have ${plural(fewest, 'legal value')} each, the fewest; MRV alone takes ${name(drill.mrvSet[0])}, the first listed.`}
			</p>
			<p>
				<strong>Degree heuristic:</strong>
				{drill.state.degree.tied.length
					? `${names(drill.state.degree.tied)} have ${plural(most, 'unassigned neighbor')} each, the most; ${name(drill.state.degree.variable)} is listed first.`
					: `${name(drill.state.degree.variable)} has ${plural(most, 'unassigned neighbor')}, the most.`}
			</p>
			<p>
				<strong>MRV with the degree tie-breaker:</strong>
				{#if drill.mrvSet.length === 1}
					{name(drill.mrvSet[0])}: MRV alone decides.
				{:else}
					among {names(drill.mrvSet)}, {drill.mrvSet
						.map((v) => `${name(v)} has ${candidate(v).degree}`)
						.join(', ')} unassigned neighbors: {name(drill.state.mrvDegree.variable)}{drill.state
						.mrvDegree.tied.length
						? ' (listed first among the tied)'
						: ''}.
				{/if}
			</p>

			<h4>Least constraining value for {x}</h4>
			<div class="table-wrap">
				<table>
					<caption class="visually-hidden">
						Legal values each neighbor of {x} keeps for each of {x}’s values
					</caption>
					<thead>
						<tr>
							<th scope="col">Value</th>
							{#each drill.lcvNeighbors as n (n.variable)}<th scope="col">{name(n.variable)}</th
								>{/each}
							<th scope="col">Left</th>
							<th scope="col">Ruled out</th>
						</tr>
					</thead>
					<tbody>
						<tr class="before">
							<th scope="row">Before</th>
							{#each drill.lcvNeighbors as n (n.variable)}
								<td>
									<span class="values"
										>{#each n.legal as v (v)}<ValueChip value={v} compact />{/each}</span
									>
								</td>
							{/each}
							<td>{drill.lcvNeighbors.reduce((s, n) => s + n.legal.length, 0)}</td>
							<td></td>
						</tr>
						{#each drill.lcv as row (row.value)}
							<tr>
								<th scope="row">{x} = {formatValue(row.value)}</th>
								{#each row.neighbors as n (n.variable)}
									<td>
										<span class="values">
											{#each n.kept as v (v)}<ValueChip value={v} compact />{/each}
											{#each n.removed as v (v)}<ValueChip value={v} compact removed />{/each}
											{#if !n.kept.length}<span class="none">none</span>{/if}
										</span>
									</td>
								{/each}
								<td class="strong">{row.left}</td>
								<td>{row.ruledOut}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p>
				Least constraining value tries {listText(
					drill.lcv.map((r) => `${x} = ${formatValue(r.value)}`),
					'then'
				)}: the more values the neighbors keep, the earlier.
				{#if drill.cite}
					Slide 25 shows the same choice: Q = red allows 1 value for SA, Q = blue allows 0.
				{/if}
			</p>

			<p class="cites">
				<CitationTag cite={{ deck: 'csp', slide: [20, 21] }} />
				<CitationTag cite={{ deck: 'csp', slide: [22, 23] }} />
				<CitationTag cite={{ deck: 'csp', slide: [24, 25] }} />
			</p>
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" {href}>
					Open in the backtracking tool (MRV with the degree tie-breaker, LCV) <Icon
						name="arrow-right"
						size={15}
					/>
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
	.rules,
	.constraints {
		margin: 0;
	}
	.rules,
	.constraints {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.map {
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
	.picks,
	.lcv {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-4);
	}
	.count {
		width: 11rem;
		border-radius: var(--radius);
	}
	.count.wrong :global(input) {
		border-color: var(--reject);
		box-shadow: 0 0 0 1px var(--reject);
	}
	.order {
		width: 12rem;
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
		border: 1px solid var(--border);
		text-align: left;
		vertical-align: middle;
	}
	thead th {
		color: var(--text-2);
		font-weight: 500;
	}
	tbody th {
		font-weight: 600;
		white-space: nowrap;
	}
	tr.mrv th {
		color: var(--accent);
	}
	tr.pick {
		background: var(--accent-soft);
	}
	tr.before {
		color: var(--text-2);
	}
	.values {
		display: inline-flex;
		flex-wrap: nowrap;
		gap: 3px;
		vertical-align: middle;
	}
	td:has(.values) {
		white-space: nowrap;
	}
	.n {
		margin-left: 6px;
		font-weight: 600;
	}
	.nbrs {
		color: var(--text-2);
	}
	.none {
		color: var(--text-3);
		font-style: italic;
	}
	td.strong {
		font-weight: 700;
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
