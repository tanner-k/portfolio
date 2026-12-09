# Site-wide paper design implementation plan

> **For agentic workers:** Use subagent-driven-development for implementation and independent review.

**Goal:** Every portfolio route looks like part of the Fieldnotes design Tanner is trying.

**Architecture:** Reuse the paper overview on the actual homepage and preview route. Share the sidebar, font loading, visual tokens and decorative cursor between the overview and the reading layout. Keep long pages as scrollable paper documents and preserve their existing content and public URLs.

**Tech stack:** Existing Astro, TypeScript, CSS/Tailwind; no new dependencies.

## Constraints

- Follow the updated paper-design-trial spec, including existing client permission and draft gates.
- Keep `/design-study` noindex and excluded from sitemap; the homepage remains indexable with its own canonical.
- Preserve draggable overview, zoom, ordinary reading fallback and reduced-motion behavior.
- Reuse existing real text; keep the master résumé dependency unresolved.
- Keep the server on4322; no push, merge or deployment.

## Shared design implementation

- [x] Extract shared paper layout/sidebar resources and the reusable desk overview; make `src/pages/index.astro` and `src/pages/design-study.astro` use the same overview with route-appropriate metadata.
- [x] Apply the paper reading layout through `src/layouts/Base.astro`, replacing the old warm palette, fonts and glow styling. Adapt navigation, project cards, footer and page surface styles as necessary for a coherent look.
- [x] Preserve page content and semantics on Professional, Projects, Research, About, `work/[...slug]`, and `writing/[...slug]`; ensure the long article and its print styles remain readable.
- [x] Keep one decorative cursor canvas per page and persist the chosen Pencil/Runner/Off option so navigating does not re-enable an effect someone disabled.

## Verification and review

- [x] Update generated-output tests to check the shared layout and active route grouping while retaining client-publication, draft, metadata and link protections.
- [x] Run `npm run check`, `npm test`, and both deployment-base builds with existing link and metadata validators. Restore the default build output.
- [x] Check the real homepage, section indexes, product/case-study/article pages, navigation and a narrow layout in the browser. Verify cursor preference across navigation and desk controls on returning home.
- [x] Complete independent review, record accurate Onigiri results, and leave the local preview ready for Tanner.
