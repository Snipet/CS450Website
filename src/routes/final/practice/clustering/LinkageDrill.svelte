<!--
@component
The next merge of agglomerative clustering: a distance matrix of four to six
points and the clusters after the first merges, posed as slide 42 poses it
("Let's say we now have … What's the next merge?"). For MIN (single link),
MAX (complete link) and group average the answers are the pair merged next
and the merge distance (slides 34–37, 41–42). "Show answer" shows each
proximity matrix of the current clusters with its smallest entry marked,
writes every entry out from the point-to-point distances, and links to the
hierarchical clustering tool at that merge.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Select from '$lib/components/ui/Select.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import ProximityMatrix from '$lib/tools/hierarchical-clustering/ProximityMatrix.svelte';
	import { stepDigits } from '$lib/tools/hierarchical-clustering/view';
	import { toolLink } from '$lib/tools/links';
	import { feedbackTone } from './answers';
	import {
		DISTANCE_TOLERANCE,
		DRILL_LINKAGES,
		DRILL_LINKAGE_NAMES,
		DRILL_LINKAGE_SLIDES,
		blankLinkageAnswer,
		clusterText,
		dist,
		drillPointsText,
		drillRun,
		gradeLinkage,
		linkageDrill,
		linkageFeedback,
		madeText,
		pairText,
		proximityWork,
		type DrillLinkage,
		type LinkageAnswer,
		type LinkageGrade
	} from './linkage-drill';

	/** A pair chosen in a select (-1 = not answered). */
	const NONE = -1;

	let seed = $state(1);
	let pairs = $state<Record<DrillLinkage, number>>({ min: NONE, max: NONE, average: NONE });
	let heights = $state<LinkageAnswer['heights']>(blankLinkageAnswer().heights);
	let grade = $state<LinkageGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(linkageDrill(seed));
	const runs = $derived({
		min: drillRun(drill, 'min'),
		max: drillRun(drill, 'max'),
		average: drillRun(drill, 'average')
	});
	const lines = $derived(grade ? linkageFeedback(grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const n = $derived(drill.matrix.length);
	const pairOptions = $derived([
		{ value: NONE, label: 'Choose a pair' },
		...drill.pairs.map((_, p) => ({ value: p, label: pairText(drill, p) }))
	]);
	const text = $derived(drillPointsText(drill));
	const hrefs = $derived({
		min: toolLink('hierarchical-clustering', {
			points: text,
			linkage: 'min',
			k: drill.clusters.length,
			step: drill.step
		}),
		max: toolLink('hierarchical-clustering', {
			points: text,
			linkage: 'max',
			k: drill.clusters.length,
			step: drill.step
		}),
		average: toolLink('hierarchical-clustering', {
			points: text,
			linkage: 'average',
			k: drill.clusters.length,
			step: drill.step
		})
	});

	function next() {
		seed++;
		pairs = { min: NONE, max: NONE, average: NONE };
		heights = blankLinkageAnswer().heights;
		grade = null;
		revealed = false;
	}

	function changed() {
		grade = null;
	}

	function submit() {
		const chosen = (l: DrillLinkage) => (pairs[l] === NONE ? null : pairs[l]);
		grade = gradeLinkage(drill, {
			pairs: { min: chosen('min'), max: chosen('max'), average: chosen('average') },
			heights
		});
	}

	const invalid = (wrong: boolean) => (wrong ? 'true' : undefined);
	const list = (items: readonly string[]) =>
		items.length <= 1
			? items.join('')
			: `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
	/** Lowercase linkage name inside a sentence ("group average"). */
	const inline = (l: DrillLinkage) => (l === 'average' ? 'group average' : DRILL_LINKAGE_NAMES[l]);
</script>

<div class="drill">
	<div class="controls">
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">
		Agglomerative clustering of the {n} points p1 … p{n} with this distance matrix: merge the two closest
		clusters, update the proximity matrix, repeat.
		<CitationTag cite={{ deck: 'clustering', slide: 34 }} />
	</p>

	<div class="matrix">
		<ProximityMatrix run={runs.min} step={0} digits={2} label="Distance matrix" />
	</div>

	<p class="prompt">
		The first {drill.made.length === 1 ? 'merge is' : 'two merges are'} the same under all three cluster
		proximities: {list(drill.made.map((m) => madeText(drill, m)))}. Let’s say we now have the
		clusters {list(drill.clusters.map((_, c) => clusterText(drill, c)))}. What’s the next merge, and
		at what distance, under MIN, MAX and group average?
		<CitationTag cite={{ deck: 'clustering', slide: [41, 42] }} />
	</p>

	<p class="rules">
		MIN (single link): the distance of the closest pair of points, one from each cluster. MAX
		(complete link): the farthest pair. Group average: the average of all |A|·|B| distances between
		the two clusters’ points. Use the distances as printed. No two pairs of clusters tie for the
		smallest proximity here. Merge distances within {DISTANCE_TOLERANCE} count (decimals or fractions
		such as 0.37/2).
	</p>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		{#each DRILL_LINKAGES as l (l)}
			<fieldset class={{ bad: grade?.pairs[l] === 'wrong' }}>
				<legend>{DRILL_LINKAGE_NAMES[l]}</legend>
				<div class="row">
					<Select
						label="Next merge"
						options={pairOptions}
						bind:value={pairs[l]}
						size="sm"
						onchange={changed}
					/>
					<TextField
						label="Merge distance"
						size="sm"
						mono
						inputmode="decimal"
						bind:value={heights[l]}
						aria-invalid={invalid(grade?.heights[l].status === 'wrong')}
						oninput={changed}
					/>
				</div>
			</fieldset>
		{/each}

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
				{#each lines as l, i (i)}<span class="line">{l.text}</span>{/each}
			</Callout>
		{/if}
	</div>

	{#if revealed}
		<div class="reveal">
			{#each DRILL_LINKAGES as l (l)}
				{@const a = drill.answers[l]}
				{@const run = runs[l]}
				{@const href = hrefs[l]}
				<h4>
					{DRILL_LINKAGE_NAMES[l]}
					<CitationTag cite={{ deck: 'clustering', slide: DRILL_LINKAGE_SLIDES[l] }} />
				</h4>
				<div class="matrix">
					<ProximityMatrix
						{run}
						step={drill.step}
						digits={stepDigits(run, drill.step)}
						label="{DRILL_LINKAGE_NAMES[l]}: proximity matrix of the current clusters"
					/>
				</div>
				<ul class="work">
					{#each drill.pairs, p (p)}
						<li class={['mono', { pick: p === a.next }]}>{proximityWork(drill, l, p)}</li>
					{/each}
				</ul>
				<p>
					Next merge: <strong>{pairText(drill, a.next)}</strong> at
					<strong>{dist(a.height)}</strong>, the smallest entry (the next smallest is {pairText(
						drill,
						a.second
					)} at {dist(a.values[a.second])}).
				</p>
				{#if href}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
					<a class="tool-link" {href}>
						This merge with {inline(l)} in the hierarchical clustering
						<span class="last">tool <Icon name="arrow-right" size={15} /></span>
					</a>
				{/if}
			{/each}
			<p class="note">
				Group average is a compromise between MIN and MAX: for any two clusters MIN ≤ group average
				≤ MAX. A pair of single points has the same proximity under all three; they differ only for
				clusters with more than one point.
				<CitationTag cite={{ deck: 'clustering', slide: 39 }} />
			</p>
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
	.matrix {
		max-width: 100%;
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
		padding: var(--space-2) var(--space-3) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	fieldset.bad {
		border-color: var(--reject);
	}
	legend {
		padding: 0 var(--space-1);
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
	}
	.row :global(.field) {
		min-width: 0;
	}
	.row > :global(.field:last-child) {
		width: 8rem;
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
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-2);
		margin: var(--space-3) 0 0;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.reveal h4:first-child {
		margin-top: 0;
	}
	.work {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding-left: var(--space-5);
	}
	.work .pick {
		font-weight: 700;
	}
	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-variant-ligatures: none;
		overflow-wrap: anywhere;
	}
	.note {
		margin-top: var(--space-2) !important;
		color: var(--text-2);
		font-size: var(--text-sm);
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
