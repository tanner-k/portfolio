# Paper design trial implementation plan

**Goal:** Compare a Fieldnotes-inspired paper portfolio in a draggable desk and vertical reading view, with pencil-trail and chasing-runner effects in a local preview.
**Architecture:** Dedicated Astro /design-study page and scoped styles; self-contained PaperCursor component with small pure motion helpers. Existing portfolio stays available. No new dependencies.

- PORT-55: Build the paper page and styles using docs/design/fieldnotes-source.md and the approved trial spec. Use a bounded two-dimensional desktop desk with an accessible sidebar switch, anchor shortcuts, and a stacked reading view. Own preview metadata, sitemap exclusion, and generated-output checks. Import PaperCursor in the sidebar outside the desk viewport. Coordinate final type and build checks with the cursor implementation.
- PORT-56: Build PaperCursor.astro plus a pure src/lib/paper-motion.mjs helper and tests/paper-motion.test.mjs as needed. Only these files belong to the motion implementation. Cover eventual runner settling, short-lived trail and animation lifecycle; no browser automation outside CUA. Supply clear status and leave drawing overlays noninteractive.
- PORT-57: Curate verified references with specific reasons to inspect them. Run integrated type/test/build/link/metadata checks sequentially after both components land. Root performs live browser QA, code review and Onigiri bookkeeping.
- PORT-58: Tanner reviews the provisional direction and chooses what to refine. Do not mark this human review complete automatically.

Root holds task claims. Keep existing preview4322 running, main checkout untouched, and do not publish. Agents coordinate interface through the fixed PaperCursor import; neither stops the server or mutates Onigiri.
