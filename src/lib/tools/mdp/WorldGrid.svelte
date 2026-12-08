<!--
@component
A grid world drawn as on Reinforcement Learning slides 7–22: squares (column, row) with
(1,1) at the bottom left, the wall dark, exits colored (+ blue, − red), an arrow for the
policy's action and the value in each square. Squares are a keyboard grid (one tab stop;
arrow keys move, and the focused square is the selected one).
-->
<script lang="ts">
	import { ARROWS, columnOf, rowOf, type GridAction, type GridMdp } from '$lib/theory/rl';
	import { formatSigned, formatValue } from './format';

	interface Props {
		mdp: GridMdp;
		/** Values per state, or null to hide them. */
		values?: readonly number[] | null;
		/** Action per state, or null to hide the arrows. */
		policy?: readonly (number | null)[] | null;
		/** The selected state, or null. */
		selected?: number | null;
		/** States whose arrow changed at this step (ringed). */
		changed?: readonly number[];
		/** States whose arrow differs from the optimal policy (arrow in the reject color). */
		differs?: readonly number[];
		/** States to shade (Vπ below V*, as on slide 14). */
		shaded?: readonly number[];
		/** Accessible name of the grid. */
		label: string;
		size?: 'md' | 'sm';
		/** Called when a square is selected (click or keyboard); without it squares are not focusable. */
		onselect?: (state: number) => void;
	}

	let {
		mdp,
		values = null,
		policy = null,
		selected = null,
		changed = [],
		differs = [],
		shaded = [],
		label,
		size = 'md',
		onselect
	}: Props = $props();

	const world = $derived(mdp.world);
	const columns = $derived(Array.from({ length: world.columns }, (_, i) => i + 1));
	const rows = $derived(Array.from({ length: world.rows }, (_, i) => world.rows - i));
	const changedSet = $derived(new Set(changed));
	const differsSet = $derived(new Set(differs));
	const shadedSet = $derived(new Set(shaded));
	const buttons: (HTMLElement | undefined)[] = $state([]);

	/** The cell a key moves to from `cell`, skipping walls; `cell` when there is none. */
	function step(cell: number, dc: number, dr: number): number {
		let c = columnOf(world, cell);
		let r = rowOf(world, cell);
		for (;;) {
			c += dc;
			r += dr;
			if (c < 1 || c > world.columns || r < 1 || r > world.rows) return cell;
			const i = (world.rows - r) * world.columns + (c - 1);
			if (world.cells[i].kind !== 'wall') return i;
		}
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
		const to = step(cell, d[0], d[1]);
		const s = mdp.stateOf[to];
		if (s === null || to === cell) return;
		onselect?.(s);
		buttons[to]?.focus();
	}

	/** The one square in the tab order: the selected one, else the start. */
	const tabCell = $derived(selected !== null ? mdp.cellOf[selected] : world.start);

	function describe(s: number): string {
		const parts = [mdp.states[s]];
		const exit = mdp.exits[s];
		if (exit !== null) parts.push(`exit ${formatSigned(exit)}`);
		else {
			if (mdp.cellOf[s] === world.start) parts.push('start');
			if (policy && policy[s] !== null) parts.push(`action ${mdp.actions[policy[s]!]}`);
			if (values) parts.push(`value ${formatValue(values[s])}`);
			if (changedSet.has(s)) parts.push('changed at this step');
			if (differsSet.has(s)) parts.push('differs from the optimal policy');
			if (shadedSet.has(s)) parts.push('below V*');
		}
		return parts.join(', ');
	}
</script>

{#snippet content(s: number, cell: number, exit: number | null, action: GridAction | null)}
	{#if exit !== null}
		<span class="exit-value">{formatSigned(exit)}</span>
	{:else}
		{#if cell === world.start && size === 'md'}<span class="start">Start</span>{/if}
		{#if action}
			<span class={['arrow', { differs: differsSet.has(s) }]} aria-hidden="true"
				>{ARROWS[action]}</span
			>
		{/if}
		{#if values}
			<span class="value" aria-hidden="true">{formatValue(values[s])}</span>
		{/if}
	{/if}
{/snippet}

<div class={['world-grid', size]} style="--cols: {world.columns}">
	<div class="grid" role={onselect ? 'grid' : 'img'} aria-label={label}>
		{#each rows as r (r)}
			<div class="row" role={onselect ? 'row' : undefined}>
				<span class="axis row-axis" aria-hidden="true">{r}</span>
				{#each columns as c (c)}
					{@const cell = (world.rows - r) * world.columns + (c - 1)}
					{@const kind = world.cells[cell].kind}
					{@const s = mdp.stateOf[cell]}
					{#if s === null}
						{#if onselect}
							<div class="cell wall" role="gridcell" aria-label="wall"></div>
						{:else}
							<div class="cell wall"></div>
						{/if}
					{:else}
						{@const exit = mdp.exits[s]}
						{@const action =
							policy && policy[s] !== null ? (mdp.actions[policy[s]!] as GridAction) : null}
						{@const classes = [
							'cell',
							kind,
							exit !== null && (exit > 0 ? 'good' : exit < 0 ? 'bad' : 'zero'),
							{
								selected: s === selected,
								changed: changedSet.has(s),
								shaded: shadedSet.has(s),
								clickable: !!onselect
							}
						]}
						{#if onselect}
							<div
								bind:this={buttons[cell]}
								class={classes}
								role="gridcell"
								tabindex={cell === tabCell ? 0 : -1}
								aria-selected={s === selected}
								aria-label={describe(s)}
								onclick={() => onselect(s)}
								onkeydown={(e) => onkeydown(e, cell)}
							>
								{@render content(s, cell, exit, action)}
							</div>
						{:else}
							<div class={classes}>{@render content(s, cell, exit, action)}</div>
						{/if}
					{/if}
				{/each}
			</div>
		{/each}
		<div class="row axis-row" aria-hidden="true">
			<span class="axis row-axis"></span>
			{#each columns as c (c)}<span class="axis col-axis">{c}</span>{/each}
		</div>
	</div>
</div>

<style>
	.world-grid {
		--cell-max: 92px;
		min-width: 0;
		max-width: calc(var(--cols) * var(--cell-max) + 24px);
	}
	.world-grid.sm {
		--cell-max: 44px;
	}
	.grid {
		display: flex;
		flex-direction: column;
		gap: 3px;
	}
	.row {
		display: grid;
		grid-template-columns: 18px repeat(var(--cols), minmax(0, 1fr));
		gap: 3px;
	}
	.sm .row {
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		gap: 2px;
	}
	.sm .axis-row {
		display: none;
	}
	.axis {
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--text-3);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
	}
	.sm .axis {
		display: none;
	}
	.cell {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0;
		aspect-ratio: 1 / 0.86;
		min-width: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		color: var(--text);
		line-height: 1.1;
		overflow: hidden;
	}
	.sm .cell {
		aspect-ratio: 1;
	}
	.cell.clickable {
		cursor: pointer;
	}
	.cell.clickable:hover:not(.selected) {
		border-color: var(--border-strong);
	}
	.cell:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
		z-index: 1;
	}
	.cell.wall {
		border-color: transparent;
		background: var(--wall);
	}
	.cell.exit {
		border-color: transparent;
		color: var(--accent-contrast);
		font-weight: 700;
	}
	.cell.exit.good {
		background: var(--info);
	}
	.cell.exit.bad {
		background: var(--reject);
	}
	.cell.exit.zero {
		background: var(--dead);
	}
	.cell.shaded {
		background: var(--tok-2-soft);
	}
	.cell.changed {
		box-shadow: inset 0 0 0 2px var(--active);
	}
	.cell.selected {
		border-color: var(--accent);
		box-shadow: inset 0 0 0 2px var(--accent);
	}
	.cell.selected.changed {
		box-shadow:
			inset 0 0 0 2px var(--accent),
			inset 0 0 0 4px var(--active);
	}
	.exit-value {
		font-size: clamp(0.8rem, 3.4vw, 1.15rem);
	}
	.sm .exit-value {
		font-size: var(--text-xs);
	}
	.start {
		position: absolute;
		top: 2px;
		left: 4px;
		color: var(--text-3);
		font-size: 0.625rem;
		font-weight: 600;
		letter-spacing: 0.02em;
		text-transform: uppercase;
	}
	.arrow {
		font-size: clamp(1rem, 4.2vw, 1.45rem);
		font-weight: 600;
		line-height: 1.1;
	}
	.sm .arrow {
		font-size: clamp(0.85rem, 3vw, 1.1rem);
	}
	.arrow.differs {
		color: var(--reject);
	}
	.value {
		font-family: var(--font-mono);
		font-size: clamp(0.62rem, 2.6vw, 0.8rem);
		font-variant-numeric: tabular-nums;
		color: var(--text-2);
	}
	@media (max-width: 400px) {
		.start {
			display: none;
		}
	}
</style>
