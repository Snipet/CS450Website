<!--
@component
Building a decision tree with ID3: a generated data set of 6–10 examples with
three or four categorical attributes and two classes. Part 1 asks for the
entropy of the set, the information gain of each attribute and the root split
(slides 28, 31, 44–47); part 2, which opens once the root split is right (or
on request), asks the same for the largest mixed branch of the root (slide 48).
"Show answer" writes out every count and logarithm, draws the finished ID3
tree, and links to the decision-tree tool with the data loaded.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Select from '$lib/components/ui/Select.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import ExamplesTable from '$lib/tools/decision-tree/ExamplesTable.svelte';
	import TreeDiagram from '$lib/tools/decision-tree/TreeDiagram.svelte';
	import { toolLink } from '$lib/tools/links';
	import { formatMeasure } from '$lib/theory/trees';
	import { feedbackTone } from './answers';
	import {
		ENTROPY_TOLERANCE,
		blankTreeAnswer,
		bestRow,
		countsLabel,
		decisionTreeDrill,
		drillDataText,
		entropyWork,
		gainWork,
		gradeTree,
		examplesText,
		mixedLeaves,
		treeFeedback,
		weightedWork,
		type NodeQuestion,
		type TreeGrade
	} from './decision-tree-drill';

	interface Fields {
		entropy: string;
		gains: string[];
		branchEntropy: string;
		branchGains: string[];
	}

	const FIRST_SEED = 1;
	/** Select value for "not answered". */
	const NONE = -1;

	function blankFields(seed: number): Fields {
		const a = blankTreeAnswer(decisionTreeDrill(seed));
		return {
			entropy: '',
			gains: [...a.gains],
			branchEntropy: '',
			branchGains: [...a.branchGains]
		};
	}

	let seed = $state(FIRST_SEED);
	let fields = $state<Fields>(blankFields(FIRST_SEED));
	let root = $state(NONE);
	let branchSplit = $state(NONE);
	let grade = $state<TreeGrade | null>(null);
	/** Whether part 2 was open when the answers were checked. */
	let gradedPart2 = $state(false);
	/** Part 2 opened by the last check. */
	let justOpened = $state(false);
	let part2 = $state(false);
	let revealed = $state(false);

	const drill = $derived(decisionTreeDrill(seed));
	const data = $derived(drill.data);
	const rootRow = $derived(bestRow(drill.root));
	const branch = $derived(drill.branch.question);
	const branchName = $derived(`${rootRow.name} = ${drill.branch.value}`);
	const names = $derived(data.attributes.map((a) => a.name));
	const lines = $derived(grade ? treeFeedback(drill, grade, gradedPart2, justOpened) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const href = $derived(
		toolLink('decision-tree', {
			view: 'build',
			data: drillDataText(drill),
			algorithm: 'id3',
			measure: 'entropy'
		})
	);

	const option = (label: string) => ({ value: NONE, label });
	const rootOptions = $derived([
		option('Choose an attribute'),
		...drill.root.gains.map((g) => ({ value: g.attribute, label: g.name }))
	]);
	const branchOptions = $derived([
		option('Choose an attribute'),
		...branch.gains.map((g) => ({ value: g.attribute, label: g.name }))
	]);

	/** Leaves that are not pure, with why ID3 stopped there. */
	const otherLeaves = $derived(mixedLeaves(drill));

	function reset() {
		fields = blankFields(seed);
		root = NONE;
		branchSplit = NONE;
		grade = null;
		gradedPart2 = false;
		justOpened = false;
		part2 = false;
		revealed = false;
	}

	function next() {
		seed++;
		reset();
	}

	function changed() {
		grade = null;
	}

	function submit() {
		const wasOpen = part2;
		grade = gradeTree(drill, {
			...fields,
			root: root === NONE ? null : root,
			branchSplit: branchSplit === NONE ? null : branchSplit
		});
		gradedPart2 = wasOpen;
		justOpened = !wasOpen && grade.root === 'right';
		if (justOpened) part2 = true;
	}

	function toggleAnswer() {
		revealed = !revealed;
		if (revealed) part2 = true;
	}

	function wrong(id: 'gains' | 'branchGains', i: number): 'true' | undefined {
		return grade?.[id].wrong.includes(i) ? 'true' : undefined;
	}
	const invalid = (bad: boolean | undefined) => (bad ? 'true' : undefined);

	const g3 = (x: number) => formatMeasure(x, 3);
	const tol = formatMeasure(ENTROPY_TOLERANCE, 3);
</script>

{#snippet work(q: NodeQuestion, setName: string)}
	<p>
		{setName} has {q.rows.length} examples, {countsLabel(data, q.counts)}:
	</p>
	<p class="mono">Entropy = {entropyWork(q.counts)}</p>
	{#each q.gains as row, i (row.attribute)}
		<div class={['attr', { best: i === q.best }]}>
			<h5>
				{row.name}{i === q.best
					? q.ties.length
						? ' (highest gain, listed first)'
						: ' (highest gain)'
					: q.ties.includes(i)
						? ' (ties for the highest gain)'
						: ''}
			</h5>
			<ul>
				{#each row.branches as b (b.value)}
					<li>
						<span class="value">{row.name} = {b.value}</span>: {examplesText(data, b.rows)},
						{countsLabel(data, b.counts)}
						<span class="mono formula">E = {entropyWork(b.counts)}</span>
					</li>
				{/each}
			</ul>
			{#if row.branches.length === 1}
				<p class="note">
					Every example here has {row.name} = {row.branches[0].value}: one branch, so the split
					changes nothing and the gain is 0.
				</p>
			{/if}
			<p class="mono">
				Weighted: Σ (|S<sub>i</sub>|/|S|) E(S<sub>i</sub>) = {weightedWork(row)}
			</p>
			<p class="mono">Information gain = {gainWork(q, row)}</p>
		</div>
	{/each}
	<div class="table-wrap">
		<table>
			<caption class="visually-hidden">Information gain of each attribute for {setName}</caption>
			<thead>
				<tr>
					<th scope="col">Attribute</th>
					<th scope="col" class="n">Information gain</th>
				</tr>
			</thead>
			<tbody>
				{#each q.gains as row, i (row.attribute)}
					<tr class={{ top: i === q.best }}>
						<th scope="row">{row.name}</th>
						<td class="n">{g3(row.gain)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/snippet}

<div class="drill">
	<div class="controls">
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">
		A data set of {data.training.length} examples with the attributes {names.join(', ')} and the class
		{data.className} ({data.classes.join(' or ')}). Build a decision tree from it with ID3.
	</p>
	<p class="rules">
		Entropy(S) = −Σ p<sub>i</sub> log₂ p<sub>i</sub>, with 0 log 0 = 0. Information gain =
		Entropy(S) − Σ (|S<sub>i</sub>|/|S|) E(S<sub>i</sub>), over one branch per value seen. ID3
		splits on the attribute with the highest gain; ties go to the attribute listed first (the
		leftmost column). Write entropies and gains with three decimals: answers within {tol} count (decimals
		or fractions such as 3/4).
	</p>

	<ExamplesTable
		{data}
		examples={data.training}
		caption="The data set: {data.training.length} examples"
		highlight={part2 ? new Set(branch.rows) : null}
		dimOthers={false}
		maxHeight={420}
	/>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<fieldset>
			<legend>1. The whole set</legend>
			<div class="pairs">
				<span class="label">Entropy(S)</span>
				<TextField
					label="Entropy of the whole set"
					hideLabel
					size="sm"
					mono
					inputmode="decimal"
					bind:value={fields.entropy}
					aria-invalid={invalid(grade?.entropy.status === 'wrong')}
					oninput={changed}
				/>
				{#each drill.root.gains as g, i (g.attribute)}
					<span class="label">Information gain of {g.name}</span>
					<TextField
						label="Information gain of {g.name}"
						hideLabel
						size="sm"
						mono
						inputmode="decimal"
						bind:value={fields.gains[i]}
						aria-invalid={wrong('gains', i)}
						oninput={changed}
					/>
				{/each}
			</div>
			<Select
				label="ID3 splits the root on"
				options={rootOptions}
				bind:value={root}
				size="sm"
				onchange={changed}
			/>
		</fieldset>

		<fieldset>
			<legend>2. One branch of the root</legend>
			{#if part2}
				<p class="sub">
					ID3 splits the root on <strong>{rootRow.name}</strong>. Take the branch
					<strong>{branchName}</strong>: {examplesText(data, branch.rows)} (shaded in the table). What
					is their entropy, the information gain of each attribute not used yet, and the attribute ID3
					splits this branch on?
				</p>
				<div class="pairs">
					<span class="label">Entropy of the branch</span>
					<TextField
						label="Entropy of the branch {branchName}"
						hideLabel
						size="sm"
						mono
						inputmode="decimal"
						bind:value={fields.branchEntropy}
						aria-invalid={invalid(grade?.branchEntropy.status === 'wrong')}
						oninput={changed}
					/>
					{#each branch.gains as g, i (g.attribute)}
						<span class="label">Information gain of {g.name}</span>
						<TextField
							label="Information gain of {g.name} in the branch {branchName}"
							hideLabel
							size="sm"
							mono
							inputmode="decimal"
							bind:value={fields.branchGains[i]}
							aria-invalid={wrong('branchGains', i)}
							oninput={changed}
						/>
					{/each}
				</div>
				<Select
					label="ID3 splits this branch on"
					options={branchOptions}
					bind:value={branchSplit}
					size="sm"
					onchange={changed}
				/>
			{:else}
				<p class="sub">
					Part 2 takes one branch of the root split, so it names the root attribute. It opens when
					your root split checks right.
				</p>
				<Button size="sm" onclick={() => (part2 = true)}>Show the root split and go on</Button>
			{/if}
		</fieldset>

		<div class="buttons">
			<Button type="submit" variant="primary" size="sm">Check</Button>
			<Button size="sm" onclick={toggleAnswer}>
				{revealed ? 'Hide answer' : 'Show answer'}
			</Button>
		</div>
	</form>

	<div aria-live="polite">
		{#if lines}
			<Callout {tone}>
				{#each lines as l, i (i)}<span class="line">{l.text}</span>{/each}
			</Callout>
		{/if}
	</div>

	{#if revealed}
		<div class="reveal">
			<h4>1. The whole set</h4>
			{@render work(drill.root, 'S')}
			<p>
				<strong>{rootRow.name}</strong> has the highest information gain ({g3(rootRow.gain)}), so
				ID3 splits the root on it, with one branch per value: {rootRow.branches
					.map((b) => b.value)
					.join(', ')}.
				<CitationTag cite={{ deck: 'decision-trees', slide: 31 }} />
				<CitationTag cite={{ deck: 'decision-trees', slide: [46, 47] }} />
			</p>

			<h4>2. The branch {branchName}</h4>
			{@render work(branch, `The branch ${branchName}`)}
			<p>
				{#if branch.ties.length}
					{branch.ties.map((i) => branch.gains[i].name).join(' and ')} tie for the highest gain ({g3(
						bestRow(branch).gain
					)}); ties go to the attribute listed first, so ID3 splits this branch on
					<strong>{bestRow(branch).name}</strong>.
					<CitationTag cite={{ deck: 'decision-trees', slide: 45 }} />
				{:else}
					<strong>{bestRow(branch).name}</strong> has the highest information gain ({g3(
						bestRow(branch).gain
					)}), so ID3 splits this branch on it. Gain is recomputed from scratch at each node, on its
					examples only.
					<CitationTag cite={{ deck: 'decision-trees', slide: [47, 48] }} />
				{/if}
			</p>

			<h4>The finished ID3 tree</h4>
			<div class="tree">
				<TreeDiagram
					tree={drill.result.tree}
					attributes={data.attributes}
					counts
					maxHeight={380}
					ariaLabel="The ID3 tree for this data set, rooted at {rootRow.name}, with the class counts at each node"
				/>
			</div>
			<p>
				ID3 repeats the same steps in every branch until each one stops.
				{#if otherLeaves.length}
					{#each otherLeaves as leaf (leaf.node)}
						The leaf {leaf.path} ({countsLabel(data, leaf.counts)}) stops because {leaf.reason}; it
						takes the majority class, {leaf.tie
							? `a tie, which goes to ${leaf.label}, the class listed first`
							: leaf.label}.
					{/each}
				{:else}
					Every leaf is pure, so the recursion stops.
				{/if}
				<CitationTag cite={{ deck: 'decision-trees', slide: 44 }} />
			</p>
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" {href}>
					Step through this tree, node by node, in the decision-tree
					<span class="last">tool <Icon name="arrow-right" size={15} /></span>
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
	.sub {
		margin: 0;
	}
	.rules {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.sub {
		font-size: var(--text-sm);
	}
	.answers {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	fieldset {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
		margin: 0;
		padding: var(--space-2) var(--space-3) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	legend {
		padding: 0 var(--space-1);
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.pairs {
		display: grid;
		grid-template-columns: minmax(0, auto) 7rem;
		align-items: center;
		gap: 4px var(--space-3);
		max-width: 100%;
	}
	.label {
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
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
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
		padding: var(--space-3) var(--space-4);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.reveal > :global(*) {
		max-width: 100%;
	}
	.reveal p {
		margin: 0;
	}
	.reveal h4 {
		margin: var(--space-2) 0 0;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.attr {
		display: flex;
		flex-direction: column;
		gap: 4px;
		width: 100%;
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface);
	}
	.attr.best {
		border-color: var(--accept);
	}
	.attr h5 {
		margin: 0;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.attr ul {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding-left: var(--space-5);
		font-size: var(--text-sm);
	}
	.value {
		font-weight: 500;
	}
	.formula {
		display: block;
	}
	.note {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-variant-ligatures: none;
		overflow-wrap: anywhere;
	}
	.tree {
		width: 100%;
		min-width: 0;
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
		padding: 4px 10px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	tbody th {
		font-weight: 500;
	}
	th.n,
	td.n {
		text-align: right;
	}
	tbody td.n {
		font-family: var(--font-mono);
	}
	tr.top > * {
		font-weight: 700;
	}
	.tool-link {
		display: inline;
		font-weight: 500;
	}
	.tool-link .last {
		white-space: nowrap;
	}
	.tool-link :global(svg) {
		vertical-align: -2px;
	}
</style>
