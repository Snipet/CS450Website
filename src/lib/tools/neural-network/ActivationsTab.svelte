<!--
@component
The activation-functions tab (slide 8): sgn (the step), sigmoid, and ReLU
with their slopes at a chosen total z, the product of slopes over many
layers (the vanishing gradient), and why a network needs a nonlinearity.
-->
<script lang="ts">
	import { Button, CitationTag, Icon, NumberField, Panel } from '$lib/components/ui';
	import { formatNumber } from '$lib/theory/neural';
	import FunctionChart from './FunctionChart.svelte';
	import { CHART_SPECS, depthRows, readingsAt } from './activation-view';
	import { MAX_DEPTH_LAYERS, Z_LIMIT, type NetworkScenario } from './state';

	interface Props {
		cfg: NetworkScenario;
		onpreset: (id: string) => void;
	}

	let { cfg = $bindable(), onpreset }: Props = $props();

	const readings = $derived(readingsAt(cfg.z));
	const depth = $derived(depthRows(cfg.layers));
	const specs = [CHART_SPECS.sgn, CHART_SPECS.sigmoid, CHART_SPECS.relu];
	const steps = [
		{ name: 'Step', text: 'slope is 0 everywhere, so nothing to learn from' },
		{ name: 'Sigmoid', text: 'smooth, but the slope fades in deep nets' },
		{ name: 'ReLU', text: 'slope is 1 for positive inputs, so signal survives' }
	];
</script>

<div class="tab">
	<Panel title="Activation functions and their slopes" subtitle="slide 8">
		<ol
			class="chain"
			aria-label="Each new activation function fixed a problem with the one before it"
		>
			{#each steps as s (s.name)}
				<li><strong>{s.name}:</strong> {s.text}</li>
			{/each}
		</ol>
		<div class="z">
			<label class="slider">
				<span>Total z</span>
				<input
					type="range"
					min={-Z_LIMIT}
					max={Z_LIMIT}
					step="0.1"
					value={cfg.z}
					oninput={(e) => (cfg.z = Number(e.currentTarget.value))}
				/>
			</label>
			<NumberField
				label="z"
				hideLabel
				size="sm"
				bind:value={cfg.z}
				min={-Z_LIMIT}
				max={Z_LIMIT}
				step={0.1}
			/>
		</div>
		<div class="charts">
			{#each specs as spec (spec.id)}
				{@const r = readings.find((x) => x.id === spec.id)!}
				<FunctionChart
					id={spec.id}
					title={spec.title}
					y={spec.y}
					ticks={spec.ticks}
					jumps={spec.jumps}
					z={cfg.z}
					ariaLabel="{spec.title}. At z = {formatNumber(
						cfg.z,
						2
					)} the value is {r.valueText} and the slope {r.slopeText}."
				/>
			{/each}
		</div>
		<p class="legend">
			<span class="key"><span class="solid"></span> function</span>
			<span class="key"><span class="dashed"></span> slope</span>
			<span class="hint"
				>The sigmoid chart is drawn with ticks 0, 0.5, 1 (the slide’s chart prints −0.1, 0.4, 0.9).</span
			>
		</p>
		<div class="scroll">
			<table class="readings">
				<caption class="visually-hidden">Values and slopes at z = {formatNumber(cfg.z, 2)}</caption>
				<thead>
					<tr>
						<th scope="col">At z = {formatNumber(cfg.z, 2)}</th>
						<th scope="col">Value</th>
						<th scope="col">Slope</th>
					</tr>
				</thead>
				<tbody>
					{#each readings as r (r.id)}
						<tr>
							<th scope="row">{r.name}</th>
							<td class="mono">{r.valueText}</td>
							<td class="mono">{r.slopeText}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="hint">
			Slopes at the corners: sgn has slope 0 everywhere (0 also at the jump), ReLU has slope 1 above
			0 and 0 at and below 0.
		</p>
	</Panel>

	<Panel title="The vanishing gradient" subtitle="slide 8">
		<p>
			Backprop multiplies slopes layer by layer. The steepest sigmoid slope is 0.25 (at z = 0), so
			across n layers the signal is multiplied by at most 0.25ⁿ. ReLU’s slope is exactly 1 for
			positive inputs.
		</p>
		<NumberField
			label="Layers n"
			size="sm"
			bind:value={cfg.layers}
			min={1}
			max={MAX_DEPTH_LAYERS}
		/>
		<div class="scroll">
			<table class="readings">
				<caption class="visually-hidden"
					>Product of the steepest slopes over {cfg.layers} layers</caption
				>
				<thead>
					<tr>
						<th scope="col">Activation</th>
						<th scope="col">Steepest slope, n times</th>
						<th scope="col">Product</th>
						<th scope="col"><span class="visually-hidden">Note</span></th>
					</tr>
				</thead>
				<tbody>
					{#each depth as d (d.id)}
						<tr>
							<th scope="row">{d.name}</th>
							<td class="num">{d.power}</td>
							<td class="num">{d.productText}</td>
							<td class="note">{d.note}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="hint">
			Ten layers: 0.25¹⁰ = 1 / 1,048,576, about one in a million (slide notes). A ReLU stuck on
			negative inputs has slope 0 and stops learning (“dead ReLU”).
		</p>
	</Panel>

	<Panel title="Why add a nonlinearity?" subtitle="slide 8">
		<p>
			Without an activation function, stacked layers collapse into one weighted sum: ten layers of
			weighted sums are still one weighted sum, which draws one straight line.
			<CitationTag cite={{ deck: 'neural-nets', slide: 8 }} />
		</p>
		<Button size="sm" onclick={() => onpreset('no-activation')}>
			{#snippet icon()}<Icon name="play" />{/snippet}
			The slide 9 network without activations
		</Button>
	</Panel>
</div>

<style>
	.tab {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.chain {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-2);
		margin: 0 0 var(--space-4);
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	@media (min-width: 760px) {
		.chain {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.chain li {
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--border);
		border-left: 3px solid var(--accent);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.z {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
		margin-bottom: var(--space-3);
	}
	.slider {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
		font-weight: 500;
		color: var(--text-2);
	}
	.slider input {
		width: min(16rem, 50vw);
		accent-color: var(--accent);
	}
	.charts {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
	}
	@media (min-width: 700px) {
		.charts {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-4);
		margin: var(--space-2) 0 var(--space-3);
		font-size: var(--text-xs);
		color: var(--text-2);
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.solid,
	.dashed {
		width: 22px;
		height: 0;
		border-top: 2.5px solid var(--accent);
	}
	.dashed {
		border-top: 2px dashed var(--tok-2);
	}
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.legend .hint {
		font-size: var(--text-xs);
	}
	.scroll {
		overflow-x: auto;
		margin: var(--space-3) 0;
	}
	.readings {
		font-size: var(--text-sm);
	}
	.readings th,
	.readings td {
		padding: 4px 16px 4px 0;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	.readings thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.readings tbody th {
		font-weight: 600;
	}
	.note {
		color: var(--text-2);
	}
	.num {
		font-variant-numeric: tabular-nums;
	}
</style>
