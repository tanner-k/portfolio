# Research Panel Readability Refinement

Tanner requested more front-facing content and shorter panels, specifically separating the company-filings finding from its chart.

- [x] Reduce content tilt to at most 7.2 degrees while preserving the curved sheet, depth, scroll direction and hover lift.
- [x] Split the descriptive finding and Figure 3 into sibling panels with all existing numbers, caveats, links and chapter colors intact. Keep the existing contents destination on the finding and give the chart its own fragment ID.
- [x] Raise taller panels according to cached dimensions so upright panels cannot intersect the curved sheet; adjust spacing/framing to keep captions visible.
- [x] Verify front-facing figures, the split panels, native image links and flat reading in the browser; run existing tests, type checking, build and output checks. Record evidence in PORT-60 and leave visual review open.

Remain local and uncommitted on the experimental branch.

Verification: 108 Node tests plus isolated publication/privacy and local-link fixtures passed. Astro check: 58 files, zero diagnostics. Production build, 15 HTML pages / 221 local references, metadata, sitemap and three redirects passed; git diff --check clean. Browser at 945×558 confirmed the full Figure 3 title, chart and caption clear the surface, the original image opens on click, flat view keeps finding and figure as separate siblings, and the final study link clears the footer. Height-aware clearance uses measurements cached outside the scroll frame; regression covers lower-edge clearance across the curve. Safari was not separately tested. PORT-63 remains open for Tanner’s visual review.
