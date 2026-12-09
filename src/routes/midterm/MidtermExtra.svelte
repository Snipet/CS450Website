<!--
@component
The midterm sheet's extra content by id, each part folded until opened:
environment types, the algorithm and pros-and-cons tables, the definitions
glossary, and the Lisp examples (with links that run them in the Lisp
evaluator).
-->
<script lang="ts">
	import CodeBlock from '$lib/components/review/CodeBlock.svelte';
	import Fold from '$lib/components/review/Fold.svelte';
	import ReviewTable from '$lib/components/review/ReviewTable.svelte';
	import TermList from '$lib/components/review/TermList.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import { toolLink } from '$lib/tools/links';
	import {
		ALGORITHMS,
		ENVIRONMENT_TYPES,
		GLOSSARY,
		LISP_FORMS,
		LISP_PATTERNS,
		LISP_TRACE,
		PROS_CONS,
		type Extra
	} from './sheet';

	interface Props {
		kind: Extra;
	}

	let { kind }: Props = $props();

	const lispHref = (code: string) => toolLink('lisp', { code });
	const termCount = (n: number) => `${n} ${n === 1 ? 'term' : 'terms'}`;
	const glossarySize = GLOSSARY.reduce((n, g) => n + g.terms.length, 0);
	const traceText = [LISP_TRACE.call, ...LISP_TRACE.steps.map((step) => `= ${step}`)].join('\n');
</script>

{#snippet runLink(code: string)}
	{@const href = lispHref(code)}
	{#if href}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
		<a class="tool-link" {href}
			>Run it in the Lisp evaluator <Icon name="arrow-right" size={15} /></a
		>
	{/if}
{/snippet}

{#if kind === 'environments'}
	<Fold label="Environment types" count={termCount(ENVIRONMENT_TYPES.length)}>
		<TermList terms={ENVIRONMENT_TYPES} />
	</Fold>
{:else if kind === 'algorithms'}
	<Fold label="What each algorithm takes next" count="table">
		<ReviewTable
			columns={['Algorithm', 'Frontier', 'Takes next']}
			rows={ALGORITHMS.map((a) => ({ cells: [a.name, a.frontier, a.next], cite: a.cite }))}
		/>
	</Fold>
{:else if kind === 'pros-cons'}
	<Fold label="Pros and cons of the methods" count="table">
		<ReviewTable
			columns={['Method', 'Pros', 'Cons']}
			rows={PROS_CONS.map((p) => ({ cells: [p.name, p.pros, p.cons] }))}
		/>
	</Fold>
{:else if kind === 'glossary'}
	<Fold label="Glossary" count={termCount(glossarySize)}>
		{#each GLOSSARY as g (g.group)}
			<TermList heading={g.group} terms={g.terms} />
		{/each}
	</Fold>
{:else if kind === 'lisp-basics'}
	<Fold label="Lisp forms and a traced call" count="example">
		<div class="forms">
			<ReviewTable
				caption="Lisp forms and their values"
				columns={['Form', 'Value']}
				rows={LISP_FORMS.map((f) => ({ cells: [f.form, f.value] }))}
				mono
			/>
		</div>
		<h4 class="sub">A traced call</h4>
		<CodeBlock code={LISP_TRACE.code} />
		<CodeBlock code={traceText} label="Trace of the call" />
		{@render runLink(`${LISP_TRACE.code}\n\n${LISP_TRACE.call}`)}
	</Fold>
{:else if kind === 'lisp-patterns'}
	<Fold label="Patterns for writing functions" count="{LISP_PATTERNS.length} examples">
		{#each LISP_PATTERNS as p (p.title)}
			<h4 class="sub">{p.title}</h4>
			<CodeBlock code={p.code} />
			<p class="call"><span class="mono">{p.call}</span> → <span class="mono">{p.value}</span></p>
			{@render runLink(`${p.code}\n\n${p.call}`)}
		{/each}
	</Fold>
{/if}

<style>
	.sub {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-family: var(--font-sans);
		font-size: var(--text-sm);
		font-weight: 600;
		letter-spacing: 0.01em;
	}
	.forms {
		max-width: 32rem;
	}
	.mono {
		font-family: var(--font-mono);
		font-variant-ligatures: none;
	}
	.call {
		margin: 0;
		font-size: var(--text-sm);
	}
	.tool-link {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		align-self: flex-start;
		font-weight: 500;
	}
</style>
