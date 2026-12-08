<!--
@component
Training set vs. test set (Decision Trees, slide 61): the training records
(with their class) go into the learning algorithm (induction); the model is
applied to the test records, whose class is "?" (deduction).
-->
<script lang="ts">
	import { SLIDE_61 } from '$lib/theory/learning';
</script>

<div class="flow">
	{#each [{ title: 'Training Set', rows: SLIDE_61.training }, { title: 'Test Set', rows: SLIDE_61.test }] as t (t.title)}
		<figure>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="scroll" tabindex="0" role="region" aria-label={t.title}>
				<table>
					<thead>
						<tr>
							<th scope="col">Tid</th>
							<th scope="col">Attrib1</th>
							<th scope="col">Attrib2</th>
							<th scope="col">Attrib3</th>
							<th scope="col">Class</th>
						</tr>
					</thead>
					<tbody>
						{#each t.rows as r (r.tid)}
							<tr>
								<td>{r.tid}</td>
								<td>{r.attrib1}</td>
								<td>{r.attrib2}</td>
								<td>{r.attrib3}</td>
								<td class="cls" class:unknown={r.cls === '?'}>{r.cls}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<figcaption>{t.title}</figcaption>
		</figure>
		{#if t.title === 'Training Set'}
			<ol class="steps" aria-label="From training set to test set">
				<li><em>Induction</em>: the training set goes to the learning algorithm</li>
				<li>Learn Model</li>
				<li>Model</li>
				<li>Apply Model to the test set: <em>Deduction</em></li>
			</ol>
		{/if}
	{/each}
</div>

<style>
	.flow {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: var(--space-4);
	}
	figure {
		margin: 0;
		min-width: 0;
		max-width: 100%;
	}
	.scroll {
		overflow-x: auto;
	}
	figcaption {
		margin-top: var(--space-1);
		color: var(--text-2);
		font-size: var(--text-sm);
		text-align: center;
	}
	table {
		border-collapse: collapse;
		font-size: var(--text-xs);
	}
	th,
	td {
		padding: 2px var(--space-2);
		border: 1px solid var(--border);
		text-align: left;
	}
	th {
		background: var(--surface-2);
		font-style: italic;
	}
	.cls {
		font-weight: 600;
	}
	.unknown {
		color: var(--reject);
	}
	.steps {
		flex: 1 1 12rem;
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		padding-left: 1.3rem;
		font-size: var(--text-sm);
	}
</style>
