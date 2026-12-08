<!--
@component
A short reference of a text format: example lines with what they mean, and
the limits.
-->
<script lang="ts">
	interface Props {
		rows: readonly (readonly [string, string])[];
		limits?: string;
	}

	let { rows, limits }: Props = $props();
</script>

<div class="format">
	<h3 class="format-title">Format</h3>
	<dl>
		{#each rows as [code, what] (code)}
			<div class="row">
				<dt><code>{code}</code></dt>
				<dd>{what}</dd>
			</div>
		{/each}
	</dl>
	{#if limits}<p class="limits">{limits}</p>{/if}
</div>

<style>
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
		gap: 4px var(--space-4);
		margin: 0;
		font-size: var(--text-xs);
	}
	@media (min-width: 640px) {
		dl {
			grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
		}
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
