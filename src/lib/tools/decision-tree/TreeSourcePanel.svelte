<!--
@component
Where the Classify and Prune views get their tree: the tree learned with
the Build settings, or a tree written as text. Shows the tree's node types
(slide 14) and size.
-->
<script lang="ts">
	import {
		Button,
		CitationTag,
		Disclosure,
		Icon,
		Panel,
		SegmentedControl
	} from '$lib/components/ui';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import { type Attribute, type DecisionTree, treeFacts } from '$lib/theory/trees';
	import type { TreeSource } from './state';
	import TreeTextEditor from './TreeTextEditor.svelte';

	interface Props {
		source: TreeSource;
		onsource: (s: TreeSource) => void;
		text: string;
		diagnostics: readonly Diagnostic[];
		classes: readonly string[];
		/** The data's attributes, for the highlighting. */
		attributes?: readonly Attribute[];
		ontext: (text: string) => void;
		/** Copy the learned tree into the text. */
		oncopy: () => void;
		/** The tree in use, or null when the text has errors. */
		tree: DecisionTree | null;
		/** A sentence on what the learned tree is (algorithm and settings). */
		learnedNote: string;
	}

	let {
		source,
		onsource,
		text,
		diagnostics,
		classes,
		attributes = [],
		ontext,
		oncopy,
		tree,
		learnedNote
	}: Props = $props();

	const facts = $derived(tree ? treeFacts(tree) : null);
	const options: { value: TreeSource; label: string }[] = [
		{ value: 'learned', label: 'Learned' },
		{ value: 'text', label: 'Written as text' }
	];
</script>

<Panel
	title="Tree"
	subtitle={facts ? `${facts.nodes} nodes · depth ${facts.depth}` : 'text has errors'}
>
	<div class="source">
		<SegmentedControl
			label="Tree"
			showLabel
			size="sm"
			{options}
			value={source}
			onchange={onsource}
		/>
		{#if source === 'learned'}
			<p class="hint">{learnedNote}</p>
			<Button size="sm" variant="ghost" onclick={oncopy}>
				{#snippet icon()}<Icon name="pencil" />{/snippet}
				Edit this tree as text
			</Button>
		{:else}
			<Disclosure summary="Edit tree" openSummary="Hide tree text" variant="boxed" open>
				<TreeTextEditor {text} {diagnostics} {classes} {attributes} oninput={ontext} />
			</Disclosure>
		{/if}
		{#if facts}
			<dl class="types">
				<div>
					<dt>Root node</dt>
					<dd>
						no incoming edge{facts.nodes > 1 ? `, ${tree!.nodes[0].children.length} outgoing` : ''}
					</dd>
				</div>
				<div>
					<dt>Internal nodes</dt>
					<dd>{Math.max(0, facts.internal - 1)}: one incoming edge, two or more outgoing</dd>
				</div>
				<div>
					<dt>Leaf nodes</dt>
					<dd>{facts.leaves}: one incoming edge, no outgoing edges, a class label</dd>
				</div>
			</dl>
			<p class="cite"><CitationTag cite={{ deck: 'decision-trees', slide: 14 }} /></p>
		{/if}
	</div>
</Panel>

<style>
	.source {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.source :global(.disclosure) {
		align-self: stretch;
	}
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.types {
		display: grid;
		gap: var(--space-1);
		margin: 0;
		font-size: var(--text-sm);
	}
	.types div {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--space-2);
	}
	.types dt {
		font-weight: 600;
	}
	.types dd {
		margin: 0;
		color: var(--text-2);
	}
	.cite {
		margin: 0;
	}
</style>
