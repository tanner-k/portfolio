# Research Scrolling Mockup Implementation Plan

> Use subagent-driven-development for the independent page and companion tasks; review the assembled preview before delivery.

**Goal:** A local, normally scrolling Research dashboard with depth and a simple raccoon that follows scroll direction and hops on activation.

**Architecture:** Keep the existing Astro publication layout and published-content queries. Add a Research-only stylesheet and a small companion component/controller; use the generated transparent pose atlas as a CSS sprite. Reuse the existing reveal/parallax hooks for content depth.

**Tech stack:** Astro, TypeScript, CSS, Node's existing test runner. No new dependencies.

## Constraints

- Preserve the landing desk's drag, zoom, sidebar, ink and footprints.
- Preserve publication filters, draft exclusions, case-study labels, URLs and existing content facts.
- Raccoon has no clothes, props or eyewear. Normal browser scrolling; no scroll interception.
- Reserve a side gutter for the companion, with a stationary inline fallback on small screens.
- Reduced motion disables running, travel and depth; activation still gets a nonmoving response.
- Local uncommitted experiment on `codex/section-publication-design`; no deployment.

## Tasks

- [x] **Dashboard:** update `src/pages/research.astro`, create `src/styles/research.css`, and update the Research tokens/font loading and Research cover style. Use the existing paper figure and published case studies; present scoped metrics with dates and captions. Mount `ResearchCompanion.astro` in the masthead. Verify with Astro check and browser inspection.
- [x] **Companion behavior:** create `src/lib/research-companion.ts` exporting `initResearchCompanion(button: HTMLButtonElement): () => void`. Actual scroll deltas set `data-state` to `up` or `down`; quiet input returns `idle`; activation plays one `hop`; reduced motion uses a static `hello`. Set `--raccoon-offset` for bounded movement. Write meaningful runtime tests first in `tests/research-companion-runtime.test.mjs`, covering direction, stop, jitter, large jumps, repeated activation, preference changes and cleanup.
- [x] **Companion asset/component:** remove eyewear using image generation; save a versioned PNG in `public/images/research/`. Create `src/components/ResearchCompanion.astro` with accessible activation, the four-pose atlas, running bob/hop keyframes and reduced-motion styles. Inspect the actual atlas and cell alignment before integration.
- [x] **Review and verification:** run `npm run check`, `npm test`, `npm run build`, and generated-output checks as provided by the repository. Review desktop/narrow/mobile layouts, figure links, scroll up/down/stop, keyboard hop, reduced motion and the landing desk. Keep PORT-63 open for Tanner's visual review.
