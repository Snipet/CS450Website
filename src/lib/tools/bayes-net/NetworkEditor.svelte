<!--
@component
The network text editor (src/lib/theory/probability/network.ts) with
highlighting, diagnostics and a short reference of the format.
-->
<script lang="ts">
	import CodeEditor from '$lib/components/ui/CodeEditor.svelte';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import { MAX_NET_NODES, MAX_PARENTS, highlightNetwork } from '$lib/theory/probability';

	interface Props {
		text: string;
		diagnostics: readonly Diagnostic[];
		oninput: (text: string) => void;
	}

	let { text, diagnostics, oninput }: Props = $props();

	const FORMAT: [string, string][] = [
		['Burglary (B): .001', 'a node, its short name, P(B = true)'],
		[
			'Alarm (A) | Burglary, Earthquake: .95 .94 .29 .001',
			'parents after |, then the CPT: P(A = true | T T, T F, F T, F F)'
		],
		['JohnCalls | Alarm', 'no numbers: structure only'],
		['"battery age"', 'quotes for names with spaces'],
		['at: Alarm 1 1', 'where to draw a node (used when every node has one)'],
		['# comment', 'to the end of the line']
	];
</script>

<div class="network-editor">
	<CodeEditor
		label="Network text"
		value={text}
		language="bayes-net"
		highlight={highlightNetwork}
		{diagnostics}
		minRows={6}
		maxRows={18}
		oninput={(v) => oninput(v)}
	/>
	<div class="format">
		<h3 class="format-title">Format</h3>
		<dl>
			{#each FORMAT as [code, what] (code)}
				<div class="row">
					<dt><code>{code}</code></dt>
					<dd>{what}</dd>
				</div>
			{/each}
		</dl>
		<p class="limits">
			Boolean variables; a node with k parents has 2ᵏ CPT rows. At most {MAX_NET_NODES} nodes and {MAX_PARENTS}
			parents per node; the arcs must not form a cycle.
		</p>
	</div>
</div>

<style>
	.network-editor {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.format-title {
		margin: 0 0 var(--space-1);
		color: var(--text-3);
		font-family: var(--font-sans);
		font-size: var(--text-xs);
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	dl {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2px var(--space-4);
		margin: 0;
		font-size: var(--text-xs);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--space-2);
		min-width: 0;
	}
	dt code {
		font-size: 0.95em;
		overflow-wrap: anywhere;
	}
	dd {
		margin: 0;
		color: var(--text-2);
	}
	.limits {
		margin: var(--space-2) 0 0;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
</style>
