<!--
@component
A single neuron drawn as on slide 3: input circles with their values, edges
labelled with the weights, the neuron (Σ + b and the activation), and the
output arrow with its value.
-->
<script lang="ts">
	import { ACTIVATIONS, formatSlide, type ActivationId } from '$lib/theory/neural';
	import { outputText, totalText } from './describe';
	import { sub } from './view';

	interface Props {
		x: readonly number[];
		w: readonly number[];
		b: number;
		activation: ActivationId;
		total: number;
		output: number;
	}

	let { x, w, b, activation, total, output }: Props = $props();

	const uid = $props.id();
	const arrowId = `neuron-arrow-${uid}`;

	const ROW = 54;
	const PAD = 30;
	const R_IN = 19;
	const R_N = 46;
	const IN_X = 30;
	const N_X = 222;
	const OUT_X = 392;

	const n = $derived(w.length);
	const height = $derived(Math.max(180, PAD * 2 + (n - 1) * ROW));
	const cy = $derived(height / 2);
	const inputs = $derived(
		w.map((wi, i) => {
			const y = cy + (i - (n - 1) / 2) * ROW;
			const dx = N_X - IN_X;
			const dy = cy - y;
			const len = Math.hypot(dx, dy);
			const ux = dx / len;
			const uy = dy / len;
			const x1 = IN_X + ux * R_IN;
			const y1 = y + uy * R_IN;
			const x2 = N_X - ux * (R_N + 6);
			const y2 = cy - uy * (R_N + 6);
			// Weight label at 40 % along the edge, lifted off the line.
			const lx = x1 + (x2 - x1) * 0.42;
			const ly = y1 + (y2 - y1) * 0.42 - 8;
			return {
				i,
				y,
				x1,
				y1,
				x2,
				y2,
				lx,
				ly,
				weight: wi,
				width: 1.25 + Math.min(3, Math.abs(wi) / 2)
			};
		})
	);
	const label = $derived(
		`A neuron with ${n} input${n === 1 ? '' : 's'}: ${w
			.map((wi, i) => `x${i + 1} = ${formatSlide(x[i] ?? 0)} with weight ${formatSlide(wi)}`)
			.join(
				', '
			)}; bias ${formatSlide(b)}; ${ACTIVATIONS[activation].name} of the total ${totalText(total)} gives ${outputText(activation, output)}.`
	);
</script>

<svg class="diagram" viewBox="0 0 400 {height}" role="img" aria-label={label}>
	<defs>
		<marker
			id={arrowId}
			viewBox="0 0 10 10"
			refX="9"
			refY="5"
			markerWidth="11"
			markerHeight="11"
			markerUnits="userSpaceOnUse"
			orient="auto-start-reverse"
		>
			<path d="M0 0 L10 5 L0 10 Z" class="arrow-head" />
		</marker>
	</defs>
	{#each inputs as e (e.i)}
		<line
			class={['edge', { negative: e.weight < 0 }]}
			x1={e.x1}
			y1={e.y1}
			x2={e.x2}
			y2={e.y2}
			stroke-width={e.width}
			marker-end="url(#{arrowId})"
		/>
		<text class="weight" x={e.lx} y={e.ly} text-anchor="middle"
			>w{sub(e.i + 1)} = {formatSlide(e.weight)}</text
		>
		<circle class="input" cx={IN_X} cy={e.y} r={R_IN} />
		<text class="value" x={IN_X} y={e.y} text-anchor="middle" dominant-baseline="central"
			>{formatSlide(x[e.i] ?? 0, 2)}</text
		>
		<text class="name" x={IN_X} y={e.y - R_IN - 5} text-anchor="middle">x{sub(e.i + 1)}</text>
	{/each}
	<circle class="neuron" cx={N_X} {cy} r={R_N} />
	<text class="neuron-text" x={N_X} y={cy - 9} text-anchor="middle" dominant-baseline="central"
		>Σ + b</text
	>
	<text
		class="neuron-text small"
		x={N_X}
		y={cy + 12}
		text-anchor="middle"
		dominant-baseline="central">{ACTIVATIONS[activation].name}</text
	>
	<text class="bias" x={N_X} y={cy + R_N + 18} text-anchor="middle">b = {formatSlide(b)}</text>
	<line class="edge out" x1={N_X + R_N} y1={cy} x2={OUT_X} y2={cy} marker-end="url(#{arrowId})" />
	<text class="name" x={(N_X + R_N + OUT_X) / 2} y={cy - 26} text-anchor="middle">output</text>
	<text class="out-value" x={(N_X + R_N + OUT_X) / 2} y={cy - 8} text-anchor="middle"
		>{outputText(activation, output)}</text
	>
	<text class="name" x={(N_X + R_N + OUT_X) / 2} y={cy + 20} text-anchor="middle"
		>total {totalText(total)}</text
	>
</svg>

<style>
	.diagram {
		display: block;
		width: 100%;
		max-width: 460px;
		height: auto;
		margin: 0 auto;
	}
	.edge {
		stroke: var(--edge);
		fill: none;
	}
	.edge.negative {
		stroke: var(--reject);
		stroke-dasharray: 5 3;
	}
	.edge.out {
		stroke-width: 2;
	}
	.arrow-head {
		fill: var(--edge);
	}
	.input {
		fill: var(--surface-2);
		stroke: var(--node-stroke);
		stroke-width: 1.5;
	}
	.neuron {
		fill: var(--info-soft);
		stroke: var(--info);
		stroke-width: 2;
	}
	.neuron-text {
		fill: var(--text);
		font-size: 17px;
		font-weight: 600;
	}
	.neuron-text.small {
		font-size: 14px;
		font-weight: 600;
		fill: var(--info);
	}
	.value {
		fill: var(--text);
		font-family: var(--font-mono);
		font-size: 12px;
	}
	.name,
	.bias {
		fill: var(--text-2);
		font-size: 13px;
	}
	.bias {
		font-family: var(--font-mono);
	}
	.weight {
		fill: var(--accent);
		font-family: var(--font-mono);
		font-size: 13px;
		font-weight: 600;
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.out-value {
		fill: var(--text);
		font-family: var(--font-mono);
		font-size: 16px;
		font-weight: 700;
	}
</style>
