# Research Controls, Hover and Footer Polish

**Goal:** Apply Tanner's requested quieter upper-corner controls, readable hover depth and a footer that belongs with the curved Research page.

**Design:** After the opening header passes, the contents move toward the upper left and Flat view toward the upper right. Both lose their heavy backing and become quieter, restoring emphasis on hover or keyboard focus. Real content panels gently move closer, grow slightly and gain a chapter-colored edge glow on hover/focus. Normal links, scrolling and focus remain native. The footer becomes a compact closing card with contact and return links instead of a wide horizontal bar. This remains a local experiment on the existing branch.

- [x] Derive compact control state from native scroll and existing panel positions; test reset, flat/reduced motion and resize transitions.
- [x] Add compact/focused control styles and independent CSS panel lift/glow, retaining flat/mobile/print fallbacks and avoiding scroll-transform transitions.
- [x] Add a Research-specific footer through the layout's named footer slot; other publications retain their existing footer.
- [x] Browser-review initial/scrolled controls, pointer/keyboard hover readability, real link clicks, project colors, final footer and mobile layout. Run focused/full tests, type checking, build and generated link/metadata checks. Record evidence in PORT-60; PORT-63 remains open for visual approval.

Verified 2026-12-03: 107 Node tests and publication/privacy/link fixtures passed. Astro check:58files zero diagnostics. Sequential production build,15HTML/221local references, metadata/sitemap/three redirects and whitespace checks passed. Browser: compact controls move into upper corners after the header; figure lift/glow on pointer or keyboard focus; first image click and immediate caption edge click both open the image after press-time stabilization; mobile354px footer/navigation has no horizontal overflow; native end-of-page leaves the final study link above the closing card; default736px viewport restored. Narrow desktop scene offset keeps content out of the sidebar. Print/reduced-motion rules reviewed; Safari not separately tested. No commit or deployment.
