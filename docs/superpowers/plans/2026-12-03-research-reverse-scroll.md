# Research Direction and Navigation Refinement

**Goal:** Apply Tanner's requested reverse scrolling, smaller slope-running raccoon, jump navigation and distinct project colors to the local Research experiment.

**Design:** Native scrolling down moves current content upward and away along the existing curved sheet; the next panel enters from the foreground. The smaller raccoon shares the sheet's perspective in a reserved right margin, facing downhill/uphill with scrolling and sitting when stopped. A left-side milestone list uses real fragment links and indicates the current section. The layoffs paper uses copper and the Deere study uses teal; labels and boundaries also distinguish projects. Mobile and Flat view retain ordinary reading and compact navigation. No changes to published evidence, landing desk controls or deployment.

**Implementation:**

- [x] Reverse `scrollY - position` in the runway controller, update trailing clearance, preserve focus/hash/resize mappings; add direction regressions.
- [x] Add `data-runway-stop` fragment links in `ResearchRunway.astro`, with stops supplied only for published content from `research.astro`. Update active stop in 3D and flat layouts without changing history while scrolling.
- [x] Mark content groups with `data-runway-chapter`. Map surface strips to their document chapter on scroll, with copper/teal CSS bands and matching navigation markers. Keep readable text and named project headings.
- [x] Portal the smaller companion into the shared 3D world, using `runwayPoint` and the paper's right margin. Restore flat/mobile positioning and test scroll direction, cleanup and mode changes.
- [x] Review code and browser-test reverse movement, slope placement, colored boundaries, sidebar jumps, keyboard links, flat/mobile modes and the footer. Run tests, type checking and production/link checks sequentially where Astro cache is shared. Update PORT-60; leave PORT-63 open for Tanner's visual review.

This is a refinement on `codex/section-publication-design`; leave it uncommitted.

Verified 2026-12-03: all 99 Node tests plus publication/privacy and link fixtures passed; Astro check covered 57 files with no diagnostics. Final production build, 15 HTML pages/220 local references, metadata/sitemap/three redirects and whitespace checks passed. The final shorter-ending change also passed all 26 runway tests. Browser verified actual upward/away movement, copper-to-teal boundaries, active and clickable milestones, figure navigation/back, slope raccoon hop, mobile389px navigation with no overflow or hidden target headings, desktop945px restoration, and end-of-page sidebar/footer access. Review fixes included flat anchor spacing, print contrast, unwrapped milestone numbers, standing sprite projection, short final travel and removing the main view-transition stacking context in active3D. Safari was not separately tested.
