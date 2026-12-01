# Paper / notebook portfolio references

Verified by live page fetches on 2026-12-01. These are authors' pages and gallery records; I did not test the animations in an interactive browser. The references below support different parts of the direction.

## Current interaction reference

Tanner selected [MotionSites — Pottery Studio](https://motionsites.ai/?prompt=pottery-studio) for its drag-to-move presentation. The gallery video shows a fixed sidebar next to a large grid-backed surface with loosely arranged paper/photo cards and a “Drag to move” hint. The reference was inspected visually in the browser; it is a video preview, not a live drag test. Our adaptation uses portfolio papers, section shortcuts, and the explicitly requested sidebar toggle back to ordinary scrolling. No reference source code or artwork was copied.

## Additional inspiration

1. **[Classic Notebook Portfolio — live demo](https://simplenotebook.vercel.app/)** — visual inspiration. Look at the notebook treatment, loose borders, and handwritten hierarchy. Its [official Astro listing](https://astro.build/themes/details/classic-notebook-portfolio/) describes sketchbook pages and ballpoint typography; this is the closest direct notebook reference. Suggestion for Tanner: borrow the paper structure, but preserve Lora / Source Sans 3 for the main reading text. The official listing currently marks the template paid.

2. **[Maggie Appleton](https://maggieappleton.com/)** — visual/editorial inspiration. Look at how essays and illustrations share a personal site; the [colophon](https://maggieappleton.com/colophon) confirms classical Canela display/text type with supporting Lato. This is the best reference for pairing a literary reading experience with drawn explanations, while keeping handwriting an accent. Her [illustration case study](https://maggieappleton.com/drawinginvisibles1) is especially relevant for making portfolio graphics communicate an idea.

3. **[Tim Holman's Cursor Effects](https://tholman.com/cursor-effects/)** — interactive demo and implementation library. Try **Following Dot** for delayed pursuit, **Trailing** for elastic lag, and **Ants** for a tiny creature following the pointer. The author's descriptions explicitly identify those behaviors. This is the closest useful motion reference for Tanner's trailing pencil / chasing character; a pencil or stick figure would still require custom art and behavior.

4. **[Siteinspire — Typographic](https://www.siteinspire.com/websites/category/typographic)** — design gallery. Compare readable type hierarchy and the amount of empty space around it; use the [Grid Layout category](https://www.siteinspire.com/websites/category/grid-layout) for content arrangement. These are layout galleries, not evidence of graph-paper backgrounds, and provide a restrained counterweight when evaluating notebook ornament.

5. **[Awwwards — Miranda Paper Portfolio](https://www.awwwards.com/sites/miranda-paper-portfolio)** — archived design showcase. Look at its desktop/mobile screenshots and the editorial-aesthetic clip. This supplies a stronger paper/editorial direction to compare against the quieter notebook concept; the gallery records the 2021 version, so treat it as a reference rather than assuming the current live portfolio is unchanged.

6. **[Rough.js](https://roughjs.com/)** — implementation library with visual examples. Look at lines, circles, hatching, and the roughness/bowing examples. It renders hand-drawn-style primitives and SVG paths to SVG or Canvas, making it relevant to sparse pencil circles, arrows, and small drawn graphics; it is not a whole-page template.

7. **[Scroll Buddy](https://scrollbuddy.com/)** — live interaction inspiration. The site documents a walking stick figure at the scrollbar, direction changes on up/down scroll, and reduced-motion hiding. It is useful for the scale and personality of a little companion, but it responds to scrolling rather than chasing the cursor.

## Suggested synthesis

Keep the existing cool paper and ink palette (`#f2f5f9` / `#52708f`) and readable Lora / Source Sans 3. Explore a very faint square grid, sparse pencil arrows/circles, one handwritten marginal note, and one small optional follower. The grid, sparse annotation, and combined stick-figure pursuit are design proposals; no source above verifies that exact combination as an existing site.
