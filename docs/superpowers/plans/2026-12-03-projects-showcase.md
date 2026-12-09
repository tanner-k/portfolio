# Projects Showcase Implementation Plan

> **For agentic workers:** Use subagent-driven-development for the isolated placeholder component and a final independent review. Execute the page composition and verification in this chat.

**Goal:** Build a clean four-project showcase with a screen collection, app icons, feature stories, and honest placeholders.

**Architecture:** Keep `PublicationLayout` and the published product query. Compose the index in `projects.astro`, reuse a small screen-frame component for genuine images, and isolate the two draft interface illustrations in their own component. A dedicated stylesheet styles the index without affecting the rest of the portfolio.

**Tech Stack:** Astro, existing CSS and publication effects. No dependencies or new runtime controllers.

## Global Constraints

- Local work on `codex/projects-page-design`; no deployment or source-workspace edits.
- Ordinary scrolling, keyboard links, reduced-motion support, and visible content without JavaScript.
- Keep real product facts, metadata, routes, content filters, and private-client gates.
- Label Onigiri and Floor Coach interface placeholders clearly; no fabricated real screens, results, or live URLs.
- Use existing app icons when available; use typographic marks when not.

## Tasks

- [x] Build `src/components/ProjectPlaceholder.astro`: `app: 'onigiri' | 'floor-coach'`, `compact?: boolean`; presentational noninteractive art with an accessible placeholder label, scoped styles, and no JavaScript.
- [x] Build `src/components/ProjectScreen.astro`: `src`, `alt`, `width`, `height`, optional `device: 'window' | 'laptop'`, and `eager`; use `sitePath` and intrinsic dimensions. Screen links belong outside the component so decorative hero screens do not create excessive focus stops.
- [x] Replace `src/pages/projects.astro` with the four-project composition, retaining published filters and an ordinary summary fallback for any additional published products. Put draft placeholders outside the published-content collection.
- [x] Add `src/styles/projects-showcase.css`, scoped via a new optional layout variant. Use responsive grids, actual screenshot ratios, understated laptop frames, bounded overlap in the opening, and existing reveal hooks.
- [x] Extend the existing publication integration fixture to keep additional published products visible, remove deleted product content from the showcase, retain approved draft previews, and avoid invented draft detail routes. Preserve existing content-safety and link assertions.
- [x] Run `npm run check`, `npm test`, `npm run build`, `python3 tests/check-build.py --base /portfolio --site https://tanner-k.github.io`, and `python3 tests/check-metadata.py --base /portfolio --site https://tanner-k.github.io` sequentially.
- [x] Inspect desktop/mobile browser layouts, all four anchor jumps, detail navigation, image loading and overflow. Correct observed problems, obtain an independent review, and record the evidence in PORT-66. Keep PORT-63 open for Tanner's visual review.

## Verification — 2026-12-03

- Astro check: 61 files, no errors, warnings, or hints.
- All 108 runtime tests and publication/privacy/link fixtures passed. The added publication scenario failed before implementation on the missing Onigiri preview, then passed.
- Production build passed. Generated checks: 15 HTML pages, 243 local references, metadata, sitemap and 3 redirects.
- Browser inspected at actual widths 320, 355, 650 and 845 pixels. All four hero icons remain visible, with no horizontal overflow. All four section jumps and the Stories Restored detail link/back path worked. Product images loaded.
- Independent review caught a mobile Onigiri icon overlap; fixed and re-reviewed with no remaining findings. Scoped content headings so they do not resize the interface illustrations.
- Normal preview dimensions restored and Projects left open at http://localhost:4321/portfolio/projects.
- Changes remain local and uncommitted for visual review. Onigiri/Floor Coach screens are labeled placeholders; Stories Restored/Floor Coach square marks are typographic stand-ins. Safari and other browser engines were not separately tested.
# Device refinement — 2026-12-04

- [ ] Generate separate transparent, front-facing laptop and phone shells with empty screens; save the original assets and generation prompts in the workspace.
- [ ] Add `src/components/ProjectDevice.astro` with `device: 'laptop' | 'phone'`, optional `eager`, and a screen-content slot. Calibrate aperture coordinates to the generated assets.
- [ ] Use the device component from `ProjectScreen.astro` for screenshot-based laptops/phones and `ProjectPlaceholder.astro` for the existing Floor Coach interface. Retain image alt text, placeholder labels, full-size links, and intrinsic dimensions; document screenshot and slot examples.
- [ ] Increase the two existing motion scales only, preserving reduced-motion and the existing runtime handler.
- [ ] Run Astro check, publication runtime tests, production build and generated-link checks. Verify desktop/mobile screen fit, motion, layout overflow and an image replacement in the browser; obtain independent review and record evidence in PORT-66.


Verification: Astro check 62 files with zero diagnostics; all 108 Node tests plus publication/privacy/link fixtures passed; production build and 15 HTML / 248 local-reference checks passed. Browser checked at actual 320, 352, 650 and 1455px widths: all four mobile hero icons visible, no horizontal overflow, positive caption clearance, full-height phone content and aligned laptop screens. Desktop motion showed approximately 35px laptop travel across a 387px scroll, with the stage stationary. Existing reduced-motion runtime tests passed. Reused the laptop with both Foods and Stories screenshots and inspected the larger Floor Coach phone. Independent review approved. Local dev server restarted on port4321 to clear stale component CSS; default browser size restored and Projects left open. No separate Safari check.

## Approval — 2026-12-04

Tanner approved this Projects iteration and requested committing and pushing `codex/projects-page-design`. Fresh Astro check, all 108 tests and publication/link fixtures, production build, generated-link verification, and diff check passed before the commit. Onigiri follow-up PORT-67 tracks replacing Onigiri and Floor Coach interface placeholders with real app screens and replacing temporary app marks with authentic artwork. The reusable device shells remain in place. Earlier notes describing uncommitted iteration are historical; the broader publication review stays separate from this Projects approval.
