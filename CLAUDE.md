# CMSC450 AI Tools

Static SvelteKit (Svelte 5 runes, TypeScript) site of interactive tools for the CMSC450
artificial intelligence course. Read `docs/ARCHITECTURE.md` before changing anything: it
defines the notation canon (lecture fidelity), the engine API in `src/lib/theory/`, the
UI contracts, and the quality bar.

## Rules

- Site copy states what a tool does. It never describes the site's teaching purpose
  ("helps you understand", "learn by exploring", "build intuition", "common mistake", …).
- Presets cite lecture decks with `formatCitation` (deck title + slide). Never name the
  instructor or university.
- Engine code in `src/lib/theory/` is pure TS (no DOM, no Svelte) with unit tests next to
  it (`*.spec.ts`). User-input problems become `Diagnostic`s, not exceptions.
- Every route must prerender: no `window`/`document`/`localStorage` access at module top
  level; read the URL hash in `onMount` or `$effect`.
- Colors come from the tokens in `src/app.css`; both light and dark themes must work.
- Search traces follow the defaults in ARCHITECTURE §3.4 (alphabetical successors, goal
  test on expansion, FIFO ties); the golden tests pin the slide traces.
- Text that reaches the page never writes notation raw (`D_B`, `e^z`): use the inline markup
  rendered by `RichText` (`X_{i}`, `e^{z}`, `` `max_depth` ``; §5.4), Unicode sub- and
  superscripts, or `<sub>`/`<sup>`. Review sheets keep the reading budget of §5.6 (short key
  points with a bold lead; the rest in folds).
- A tool keeps its view in the URL hash with `syncToHash` and a `validate` guard (§5.1);
  links between tools go through `toolLink` and the `LinkStates` in `links.ts` (§5.2).

## Commands

`npm run dev` · `npm run lint` · `npm run check` · `npm test` · `npm run build`
(`npm run format` fixes Prettier issues.)

## Workflow

Feature branches (`feat/…`, `fix/…`, `chore/…`, `docs/…`) → PR → CI green → squash merge.
Cloudflare Pages builds every pushed branch through its GitHub integration (preview
URL per branch) and deploys `main` to production; see `docs/DEPLOYMENT.md`. There are no
deploy scripts to run.
