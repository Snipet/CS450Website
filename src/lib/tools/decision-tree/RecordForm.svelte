<!--
@component
The record to classify: one field per attribute (a list of the attribute's
values, or a number), and a list to load a record of the data.
-->
<script lang="ts">
	import Select from '$lib/components/ui/Select.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import type { Dataset } from '$lib/theory/trees';
	import { recordText } from './classify';

	interface Props {
		data: Dataset;
		record: readonly string[];
		onchange: (record: string[]) => void;
	}

	let { data, record, onchange }: Props = $props();

	const rows = $derived([
		...data.test.map((e, i) => ({ value: `test:${i}`, label: `Test: ${e.id}`, e })),
		...data.validation.map((e, i) => ({
			value: `validation:${i}`,
			label: `Validation: ${e.id}`,
			e
		})),
		...data.training.map((e, i) => ({ value: `training:${i}`, label: `Training: ${e.id}`, e }))
	]);
	const current = $derived(
		rows.find((r) => recordText(r.e, data.attributes).join('\u0000') === record.join('\u0000'))
			?.value ?? ''
	);
	const options = $derived([
		...(current ? [] : [{ value: '', label: 'Edited record' }]),
		...rows.map((r) => ({ value: r.value, label: r.label }))
	]);

	function load(value: string) {
		const r = rows.find((x) => x.value === value);
		if (r) onchange(recordText(r.e, data.attributes));
	}

	function set(j: number, value: string) {
		const next = [...record];
		next[j] = value;
		onchange(next);
	}
</script>

<div class="record-form">
	<div class="load">
		<Select label="Load a record" size="sm" {options} value={current} onchange={load} />
	</div>
	<div class="fields">
		{#each data.attributes as a, j (a.name)}
			{#if a.kind === 'numeric'}
				<TextField
					label={a.name}
					size="sm"
					value={record[j] ?? ''}
					description={a.unit ? `A number; ${a.unit} optional` : 'A number'}
					oninput={(e) => set(j, e.currentTarget.value.slice(0, 20))}
				/>
			{:else}
				<Select
					label={a.name}
					size="sm"
					options={[
						...a.values.map((v) => ({ value: v, label: v })),
						{ value: '?', label: '? (unknown)' }
					]}
					value={record[j] ?? '?'}
					onchange={(v) => set(j, v)}
				/>
			{/if}
		{/each}
	</div>
</div>

<style>
	.record-form {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}
	.load {
		max-width: 20rem;
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
		gap: var(--space-2) var(--space-3);
	}
</style>
