# Four-section Portfolio Implementation Plan

> **For agentic workers:** Use subagent-driven-development for the implementation and independent review.

**Goal:** Reorganize the existing portfolio into the four approved sections.
**Architecture:** Keep existing Astro content collections, published-project filtering, detail routes and visual components. Introduce Professional and Projects index routes; combine research and published writing. Pass a typed active section through the shared layout where detail-route URLs do not identify the section. Use native Astro static redirects for retired index routes, preserving base portability.
**Tech Stack:** Astro, TypeScript, Tailwind; Node and Python validation scripts.

## Global constraints

Follow the approved design in ../specs/2026-12-01-four-sections-design.md. No new dependencies, fabricated proof, résumé PDF or publication-rule changes. Main remains untouched. Work in codex/portfolio-domain-links; root owns PORT-50/51/52 claims.

## Implementation sequence

- [x] PORT-50: Update src/components/Nav.astro and src/layouts/Base.astro for exactly four primary links. Add src/pages/professional.astro and src/pages/projects.astro; update research.astro with independently classified case studies/research and non-draft posts, counting the layoff paper once. Update work/[...slug].astro and writing/[...slug].astro parent links and active section. Redirect only retired indexes /work, /client-work, /writing; preserve detail routes. Keep category mapping centralized where shared.
- [x] PORT-51: Move existing detailed Strider copy from about.astro into Professional. Update index.astro category sections and links. Keep the current ClientWork component’s truthful introduction/contact and gated content. Preserve original facts and personal About content. Document new content destinations in README.md.
- [x] PORT-52: Adapt tests/check-build.py and tests/check-metadata.py for checked, known redirects without silently ignoring broken target URLs or weakening ordinary page validation. Update tests/check-client-publication.py for the new public surfaces while retaining private-marker/image/cache tests. Add generated-output checks for four nav items, correct parent activity, exclusive product/case-study/client grouping, retained detail URLs, and draft exclusion.
- [ ] Run npm run check and npm test. Build at --base / --site https://portfolio.example and then the default build; run generated link and metadata checks on each. Review the diff, commit the scoped implementation, then obtain independent review. Root verifies the live browser and records evidence in Onigiri, leaving Tanner’s review open.

Existing background preview on port 4322 is user-requested; do not stop it at final teardown.
