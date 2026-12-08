<!--
@component
The Q table of a grid world drawn on the grid: each square split into four triangles (Up,
Down, Left, Right) holding Q(s, a), shaded by sign and size, with the greedy arrow in the
middle, the agent's square marked, and the entry just updated outlined. Squares are a
keyboard grid (one tab stop; arrow keys move; the focused square is selected).
-->
<script lang="ts">
	import { ARROWS, columnOf, rowOf, type GridAction, type GridMdp } from '$lib/theory/rl';
	import { formatFixed, formatNumber, formatSigned } from './format';

	interface Props {
		mdp: GridMdp;
		q: readonly (readonly number[])[];
		policy: readonly (number | null)[];
		/** The square the agent is in, or null. */
		agent: number | null;
		/** The entry updated at this step. */
		current: { state: number; action: number } | null;
		selected: number;
		/** Squares whose greedy arrow differs from value iteration's. */
		differs: readonly number[];
		label: string;
		onselect: (state: number) => void;
	}

	let { mdp, q, policy, agent, current, selected, differs, label, onselect }: Props = $props();

	const world = $derived(mdp.world);
	const columns = $derived(Array.from({ length: world.columns }, (_, i) => i + 1));
	const rows = $derived(Array.from({ length: world.rows }, (_, i) => world.rows - i));
	const differsSet = $derived(new Set(differs));
	const scale = $derived(Math.max(1e-9, ...q.flatMap((row) => row.map((v) => Math.abs(v)))));
	const cells: (HTMLElement | undefined)[] = $state([]);

	// Up, Down, Left, Right in a 100 × 86 box.
	const TRIANGLES = [
		'0,0 100,0 50,43',
		'0,86 100,86 50,43',
		'0,0 0,86 50,43',
		'100,0 100,86 50,43'
	];
	const TEXT: [number, number][] = [
		[50, 15],
		[50, 79],
		[17, 46],
		[83, 46]
	];

	function fill(v: number): string {
		if (v === 0) return 'var(--surface-2)';
		const pct = Math.round(12 + 48 * Math.min(1, Math.abs(v) / scale));
		return `color-mix(in srgb, var(${v > 0 ? '--accept' : '--reject'}) ${pct}%, var(--surface-2))`;
	}

	const KEYS: Record<string, [number, number]> = {
		ArrowUp: [0, 1],
		ArrowDown: [0, -1],
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0]
	};

	function onkeydown(event: KeyboardEvent, cell: number) {
		const d = KEYS[event.key];
		if (!d) return;
		event.preventDefault();
		let c = columnOf(world, cell);
		let r = rowOf(world, cell);
		for (;;) {
			c += d[0];
			r += d[1];
			if (c < 1 || c > world.columns || r < 1 || r > world.rows) return;
			const i = (world.rows - r) * world.columns + (c - 1);
			const s = mdp.stateOf[i];
			if (s !== null) {
				onselect(s);
				cells[i]?.focus();
				return;
			}
		}
	}

	function describe(s: number): string {
		const exit = mdp.exits[s];
		if (exit !== null) return `${mdp.states[s]}, exit ${formatSigned(exit)}`;
		const parts = [
			mdp.states[s],
			...mdp.actions.map((a, i) => `${a} ${formatNumber(q[s][i])}`),
			policy[s] !== null ? `greedy ${mdp.actions[policy[s]!]}` : ''
		];
		if (s === agent) parts.push('the agent is here');
		if (differsSet.has(s)) parts.push('differs from value iteration');
		return parts.filter(Boolean).join(', ');
	}
</script>

<div class="q-grid" style="--cols: {world.columns}">
	<div class="grid" role="grid" aria-label={label}>
		{#each rows as r (r)}
			<div class="row" role="row">
				<span class="axis" aria-hidden="true">{r}</span>
				{#each columns as c (c)}
					{@const cell = (world.rows - r) * world.columns + (c - 1)}
					{@const s = mdp.stateOf[cell]}
					{#if s === null}
						<div class="cell wall" role="gridcell" aria-label="wall"></div>
					{:else}
						{@const exit = mdp.exits[s]}
						<div
							bind:this={cells[cell]}
							class={[
								'cell',
								exit !== null && (exit > 0 ? 'good' : exit < 0 ? 'bad' : 'zero'),
								{ selected: s === selected }
							]}
							role="gridcell"
							tabindex={s === selected ? 0 : -1}
							aria-selected={s === selected}
							aria-label={describe(s)}
							onclick={() => onselect(s)}
							onkeydown={(e) => onkeydown(e, cell)}
						>
							{#if exit !== null}
								<span class="exit">{formatSigned(exit)}</span>
								{#if s === agent}<span class="agent-dot exit-dot" aria-hidden="true"></span>{/if}
							{:else}
								<svg viewBox="0 0 100 86" aria-hidden="true">
									{#each TRIANGLES as points, a (a)}
										<polygon
											{points}
											style="fill: {fill(q[s][a])}"
											class={{ now: current?.state === s && current.action === a }}
										/>
									{/each}
									{#each TEXT as [x, y], a (a)}
										<text {x} {y} class="qv">{formatFixed(q[s][a], 2)}</text>
									{/each}
									{#if policy[s] !== null}
										<text x="50" y="48" class={['greedy', { differs: differsSet.has(s) }]}
											>{ARROWS[mdp.actions[policy[s]!] as GridAction]}</text
										>
									{/if}
									{#if s === agent}<circle cx="9" cy="9" r="6" class="agent" />{/if}
								</svg>
							{/if}
						</div>
					{/if}
				{/each}
			</div>
		{/each}
		<div class="row" aria-hidden="true">
			<span class="axis"></span>
			{#each columns as c (c)}<span class="axis">{c}</span>{/each}
		</div>
	</div>
</div>

<style>
	.q-grid {
		max-width: calc(var(--cols) * 118px + 24px);
		min-width: 0;
	}
	.grid {
		display: flex;
		flex-direction: column;
		gap: 3px;
	}
	.row {
		display: grid;
		grid-template-columns: 16px repeat(var(--cols), minmax(0, 1fr));
		gap: 3px;
	}
	.axis {
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.cell {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		aspect-ratio: 100 / 86;
		min-width: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		overflow: hidden;
		cursor: pointer;
	}
	.cell:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
		z-index: 1;
	}
	.cell.selected {
		border-color: var(--accent);
		box-shadow: 0 0 0 2px var(--accent);
		z-index: 1;
	}
	.wall {
		border-color: transparent;
		background: var(--wall);
		cursor: default;
	}
	.good,
	.bad,
	.zero {
		border-color: transparent;
		color: var(--accent-contrast);
		font-weight: 700;
	}
	.good {
		background: var(--info);
	}
	.bad {
		background: var(--reject);
	}
	.zero {
		background: var(--dead);
	}
	.exit {
		font-size: clamp(0.8rem, 3.4vw, 1.1rem);
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	polygon {
		stroke: var(--border);
		stroke-width: 0.8;
	}
	polygon.now {
		stroke: var(--active);
		stroke-width: 4;
		stroke-linejoin: round;
	}
	.qv {
		fill: var(--text);
		font-family: var(--font-mono);
		font-size: 11.5px;
		text-anchor: middle;
		dominant-baseline: middle;
	}
	.greedy {
		fill: var(--text);
		font-size: 17px;
		font-weight: 700;
		text-anchor: middle;
		dominant-baseline: middle;
	}
	.greedy.differs {
		fill: var(--reject);
	}
	.agent {
		fill: var(--accent);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.agent-dot {
		position: absolute;
		top: 5px;
		left: 5px;
		width: 10px;
		height: 10px;
		border: 1.5px solid var(--surface);
		border-radius: 50%;
		background: var(--accent);
	}
</style>
