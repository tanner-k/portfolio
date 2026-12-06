# Curved Research Surface Implementation Plan

**Goal:** Match Tanner's screenshot clarification with a continuous receding sheet, curving upward into the distance, with actual content lifted above it.

**Architecture:** A CSS3D viewport uses native page scroll position as its camera progress. Measured, nonnested content panels remain real DOM links/text/images. A segmented decorative ribbon follows a shared curved surface. Flat view is the default for small screens, reduced motion, print and no JavaScript.

- [x] Mark logical Research content panels, preserving all IDs, published filters, content and links; move the companion outside transformed ancestors.
- [x] Build the shared curved geometry, CSS3D scene, measured scroll space, mode control and focus/hash mapping. Avoid wheel interception and experimental browser APIs.
- [x] Verify geometry, scroll/focus mapping, mode toggling, resize, reduced motion and lifecycle with focused runtime tests.
- [x] Review the actual browser effect against the supplied screenshots, including normal scrolling, lifted content, flat reading, clickable figures, native keyboard scrolling and preserved landing controls.
- [x] Run type checking, full existing tests, production build, local-link and metadata checks; record the result in PORT-60 and leave PORT-63 open for visual review.

This remains local and uncommitted on `codex/section-publication-design`. The stronger 3D surface supersedes the restrained depth of the first mockup; the existing dark palette, published evidence and no-eyewear raccoon remain.

Verified 2026-12-03: 91 Node tests plus publication/privacy and local-link fixtures passed; Astro check covered 57 files with zero diagnostics; production build, 15 HTML pages/214 local references, metadata/sitemap/three redirects and diff whitespace checks passed. Running check/build simultaneously first caused an Astro temporary-file race; the sequential build passed. Browser checks covered desktop perspective, native scrolling, pointer and keyboard figure links, section focus, flat/3D switching, resize position, end-of-page footer clearance, the 389px flat fallback and companion docking, and navigation back through the preserved landing desk. Default viewport restored. Reduced motion, unsupported 3D, teardown and layout-change behavior are covered by runtime tests; print fallback is structurally guarded by screen-only 3D styles. Safari itself was not separately tested.
