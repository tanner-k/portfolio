# Research space backdrop

Tanner requested a space-like background with more depth while retaining the current graphics. Use a dark sky, sparse stars at two apparent distances and broad violet/teal/copper atmospheric glows. The sky stays fixed as the curved page moves in front of it; no idle animation or new motion controls are needed.

- [x] Add a decorative, noninteractive Astro backdrop scoped to the Research overview, behind the existing runway and controls.
- [x] Keep static reduced-motion behavior, quieter stars on mobile, and no backdrop in print. Preserve the existing figures, panel geometry, chapter colors and links.
- [x] Verify desktop scrolling, flat view, mobile and build output; record completion in PORT-60 with PORT-63 open for visual review.

Local preview only on the existing experimental branch. No dependencies, external imagery or client-side background loop.

Implementation: a body-level background slot keeps the fixed backdrop outside the page’s transformed/transitioning content. Body isolation keeps its negative stacking layer above the page background and below all controls/content. Screen-only background styling preserves the existing print palette.

Verification: 108 existing Node tests and isolated publication/privacy/link fixtures passed; Astro check found zero errors/warnings/hints in 59 files; build and 15 HTML / 221 local-reference checks passed. Browser verified the sky behind both opening and evidence panels, working contents/flat-mode controls, and a narrow mobile viewport with subdued stars and no horizontal overflow. Default viewport and 3D opening restored. Static decoration has no animation or input handlers and is hidden from accessibility and print. Safari not separately tested. No commit or deployment; PORT-63 remains open.

## Scroll motion refinement

Tanner then requested: “Can we make the stars move as we scroll?” Reuse the runway’s scroll frame to move the near stars farther than distant stars. Clamp progress over the runway length and overscan the star layers so the viewport never exposes an edge. Motion reverses when scrolling up and stops when scrolling stops. Flat view, mobile and reduced motion keep a static sky; cleanup removes the offset. No independent animation loop or scroll interception.

- [x] Add regression coverage for direction, bounds, no additional layout reads/idle frames, mode reset and cleanup.
- [x] Implement shared scroll progress and two CSS depth speeds.
- [x] Verify in the browser and run final checks.

Scroll refinement verification: 32 runway runtime tests and all 110 Node tests pass; Astro check59files has no diagnostics, production build and15HTML/221local-reference checks pass. Browser measured one PageDown moving distant stars8.27px and near stars20.68px; PageUp restored both, End retained20px overscan below the viewport, and Flat view reset the offset. Default3D opening restored. Refreshed a stale Astro development stylesheet by touching the component/page. Still local and uncommitted.

## Transparent edges and denser stars

Tanner requested transparent runway edges and more stars. Each decorative strip now fades through its outer 20% on either side, with no hard border. Masks apply only to the empty surface strips, preserving the 3D content layers and opaque figures. Increased distant/near stars from 180/36 to 270/54 while retaining their scroll speeds and fallback behavior.

Browser verified the fade and 324 stars on the opening, clear figures above the faded surface, working contents jumps and continued star movement. Focused review found no blocking layering/fallback issue. Astro check59files has zero diagnostics; build and15HTML/221local-reference checks passed; diffcheck clean. No new runtime tests for this visual-only change. Local and uncommitted; PORT-63 remains open.
