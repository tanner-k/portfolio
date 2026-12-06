# Softer Research controls

Tanner requested cohesive rounded surfaces, depth instead of fine outside lines, and hover lift/highlighting for Contents, Flat view, header, footer and Back to the desk.

- [x] Apply a cool translucent surface, soft shadows and modest corner radii to the header/back link and navigation controls. Replace the active header underline and contents edge rules with rounded filled selections.
- [x] Restyle the footer in the same palette, removing its thin card border and divider. Give email/social/back actions rounded surfaces and hover/focus highlights.
- [x] Preserve upper-corner docking, contents navigation and flat reading. Keep movement in no-preference/fine-pointer hover only; maintain visible keyboard outlines.
- [x] Verify opening/docked controls, footer clearance, keyboard focus, hover lift and mobile wrapping in the browser, then check and build.

Validation: Astro check59files reported no errors/warnings/hints; production build and15HTML/221local-reference checks passed; git diff --check clean. Browser confirmed2px contents hover lift and active location, solid keyboard focus on email, flat/3D switching, opening controls without overlap, footer final-study clearance, and mobile354px wrapping with no horizontal page overflow. Default viewport and3D opening restored. Focused review found no actionable cascade/layering/fallback issue. Safari not separately tested; no new runtime tests for this styling-only refinement.

Local uncommitted work on codex/section-publication-design. PORT-60 holds implementation evidence; PORT-63 remains open for Tanner's visual review.

## Matching content cards

Tanner also requested softer content cards. Applied1.15rem corners to Research panels, rounded figure wells and metric boxes, removed decorative borders/dividers/offset frames and hover outlines, and used the same cool surfaces and shadows for figures/findings/notes. Section bars and the Read paper action also use rounded shapes. Keyboard focus indicators remain; print resets the dark surfaces and shadows.

Verified finding and Figure3 cards have0px borders and18.4px corner radii in the browser; full figure/caption remains visible, keyboard focus is solid, native figure click/back works, and flat reading retains rounded cards without the old offset frame. Astrocheck59files has zero diagnostics; build15HTML/221localreference checks and diffcheck passed. No new runtime tests for the styling-only change. Local uncommitted; visual review remains open.
