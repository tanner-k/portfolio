# Research dashboard — design proposal

Status: the curved-surface revision is implemented and locally verified following Tanner's screenshots. This design refines the Research part of the section-publications experiment on `codex/section-publication-design`. PORT-60 tracks the implementation, and PORT-63 remains the visual review. Existing publication implementation and its verification are documented separately.

## Tanner's direction

- Apply the dark technical dashboard reference in `/Users/tannerkunz/Downloads/DESIGN-6.md` to Research. Its original Professional label is superseded by Tanner's request.
- Display real graphs, figures and metrics prominently.
- Use “Normal scrolling with depth and playful effects.”
- Simplify the character to a natural raccoon, without clothes, human props or eyewear. Tanner selected the raccoon and said: “lose the monocle.”
- The animal runs downward when scrolling down, upward when scrolling up, and sits along the side when scrolling stops. It stays within a small area. Clicking it can cause a short hop or dance.

The raccoon is selected; the assembled page is the next visual review. The first four detailed, clothed character concepts are superseded by the request for a simpler animal.

## Visual direction

A research console with warm dark surfaces, copper highlights, crisp outlines and occasional pixel details. The design reference supplies background `#18120f`, surface `#201a17`, text `#f8ece5`, muted text `#b9afa9`, primary copper `#c06e35`, secondary peach `#d6936a`, and border `#6b6563`. Use Space Grotesk for headings and IBM Plex Sans for reading text. Verify actual contrast pairs during implementation.

Keep text, chart labels, confidence bands and figures sharp and readable. Pixel styling belongs in the animal, small icons and frame details. Use the reference's generous spacing and square, thinly outlined panels.

The supplied gallery link is https://uiuxshowcase.com/resources/godly-website/. Shopify's actual reference is https://www.shopify.com/editions/fall2026. Tanner's later screenshots clarify that shallow decorative depth is insufficient: the page should read as a continuous receding runway, curving upward at the back, with figures and text lifted above it. Use a shared CSS3D scene and curved decorative sheet. Native browser scrolling moves through the sequence; actual DOM content remains clickable and selectable. A Flat view control returns to ordinary reading, and mobile/reduced-motion/no-JavaScript/print use that reading view. This requires no experimental HTML-in-Canvas dependency.

## Proposed page sequence

1. **Research masthead.** A short statement of research interests, compact section navigation, and the small animal companion.
2. **Featured investigation: layoffs, AI and new businesses.** A large existing figure, a plain-language finding, a few scoped metrics, and clear links to the paper, PDF and code.
3. **Independent case studies.** Deere gets a specific question, its key comparison, a broad figure panel and a link to the full analysis. Keep its independent status explicit.
4. **Writing.** A compact dated list when additional published writing exists; omit empty or draft-only sections.

Start the featured investigation with the finding: “No detectable increase in business applications after layoffs,” followed by the qualification that this is after accounting for each state's overall shift and that estimates still allow a modest positive effect. Preserve the paper's distinction between pre-registered and post-hoc analyses.

Candidate metrics, with context visible:

| Metric | Meaning and source |
| --- | --- |
| 34 states · 1,506 state-months | Consistent WARN coverage, January 2023–September 2026; `src/content/posts/new-ai-businesses.md` |
| 8,484 filings collected | Restructuring filings since 2004; extraction covers 2,217 since 2019; same paper |
| 17.0% cite AI | 26 of 153 restructuring filings, January–September 2026; company-stated reasons, not a causal estimate; same paper |
| κ 0.83 · 92% agreement | Methodology detail: Tanner's human audit of 60 filings, blinded to model labels; not an independent benchmark; same paper |
| 4,800 versus about 9,073 acres/year | Deere case-study example sprayed acreage versus modeled ownership break-even under its stated Iowa corn/soy assumptions; `src/content/projects/deere-farm-roi-copilot.md` |

Show only a few relevant metrics per study. Dates, units, assumptions and denominators remain attached to the numbers. These are research results and dataset descriptions, not live monitoring counters.

Existing figures to reuse:

- `public/papers/new-ai-businesses/main_sensitivity.png` — main investigation figure; preserve its legend and uncertainty.
- `public/papers/new-ai-businesses/ai_reason_share.png` — supporting context with denominators.
- `public/images/projects/deere-farm-roi-copilot/landscape-quadrants.png` — wide case-study figure.
- `public/images/projects/deere-farm-roi-copilot/combine-shared-use.png` — optional methodology detail.

Use pale plotting panels inside the dark interface for the existing white-background images. Do not invert their colors or pixelate their labels. Redrawing charts from verified source data can be a later decision.

## Companion behavior proposal

The companion is a small animal sprite with simple anatomy and a few flat colors. Idle is a natural seated pose. The selected third-round raccoon has no eyewear and four poses: down, up, sitting and a hop. The mockup uses these poses with a small CSS trot and hop, keeping movement within the side lane.

Round-two previews and exact generation prompts are saved in `docs/design-options/research-companion/v2/`. The panda's glasses are clearer; the raccoon output has a single-lens treatment that would need correction if glasses are selected. Both are substantially simpler than round one, but still need a consistent pixel grid and animation frames before production use.

The selected cleaned atlas is `public/images/research/raccoon-poses-v3.png`; built-in image-generation prompts are recorded in `docs/design-options/research-companion/v3-prompts.json`. The background-removal pass removes the pale halo from the first no-eyewear result. Original generated files are retained.

Reserve a narrow outer gutter on wide screens. Keep the animal at roughly the same viewport height, with only a small bounded vertical movement. Animate its gait and orientation to convey travel rather than sending it across the content. It never covers a graph, caption or link.

| Input | Proposed response |
| --- | --- |
| Scroll position increases | Face down the page and play the downward run cycle |
| Scroll position decreases | Face up the page and play the upward run cycle |
| Scrolling stops briefly | Settle into the seated idle frame |
| Click, Enter or Space | Play one short hop, then return to idle or the current scrolling state |
| Repeated clicks during the hop | Finish the current gesture without queuing repeated animations |
| Reduced motion | Show a static seated animal; a subtle immediate expression change can acknowledge activation |
| Narrow screen without a safe gutter | Keep the small animal in the masthead with its optional interaction |

Observe actual scroll position so wheel, trackpad, scrollbar, touch and keyboard scrolling behave consistently. Ignore tiny position jitter. Use a short stop delay to avoid rapid running/sitting flicker. Pause work in a hidden tab, clean up listeners on navigation, and ensure the resting animal does not need a continuous animation loop. Give the interaction a keyboard-accessible button and visible focus treatment.

## Implementation sequence after visual selection

1. Apply the Research tokens and build the readable page composition using existing published content and real figures.
2. Add restrained panel entrance and depth effects with a reduced-motion alternative.
3. Produce consistent frames for the selected animal and add the scroll/idle/activation behavior.
4. Update the draggable Research cover to preview this design, then carry the Research theme into its full write-ups.
5. Verify Safari and desktop/mobile layouts, keyboard navigation, chart legibility, ordinary scrolling, reduced motion, navigation cleanup and preserved publishing gates. Include scrollbar/keyboard input, direction jitter, Home/End and anchor jumps, repeated activation, and changing reduced-motion preferences while the page is open. Run the existing checks, tests and production build for implementation changes.

The landing desk retains its sidebar, zoom, camera panning, movable cards, ink and footsteps. Other sections retain their separate publication designs. This work is a local mockup; deployment and committing are outside this turn's scope.

## Mockup verification — 2026-12-03

- `npm run check`: 52 files, zero errors/warnings/hints.
- `npm test`: 69 Node tests, isolated publication/permission builds, and link fixtures passed.
- `npm run build`: passed. Generated-output checks covered 15 HTML pages, 212 local references, metadata, sitemap and three redirects.
- Browser: running down/up, idle after stopping, click hop, keyboard activation, phone stationary response, narrow/desktop layouts, no horizontal overflow, figure/companion separation, and retained landing controls. Default preview viewport restored. Reduced-motion and lifecycle behavior covered by the companion runtime tests.
- Review fixes: sprite frame positions account for uneven atlas padding; print CTA has dark underlined text; very narrow headings fit on one line.
- Local preview: http://127.0.0.1:4322/portfolio/research. No commit or deployment.

## Curved-surface revision — 2026-12-03

Native scroll now advances real content along a continuous CSS3D ribbon that recedes and curves upward. Headings, metrics and figures have separate elevation and perspective, with figure shadows. A Flat view control restores ordinary reading; small screens, reduced motion, print and no JavaScript retain flat content. The raccoon remains outside the transformed scene. Actual figure and paper links remain native; keyboard focus and fragment links bring their content into view.

The full suite passes 91 Node tests plus publication/privacy and local-link fixtures. Astro check: 57 files, zero diagnostics. Production output: 15 HTML pages/214 local references, metadata, sitemap and three redirects verified. Browser verification and review fixes are recorded in `../plans/2026-12-03-research-runway.md`. This supersedes the first mockup's subtle depth treatment; no commit or deployment.

## Reverse motion, slope companion and project colors — 2026-12-03

Tanner requested the opposite travel direction: scrolling down now moves content upward and away, with later panels entering from the foreground. The raccoon is smaller and its feet share the curved surface in a reserved side margin; its body remains upright enough to read as an animal. Scroll direction changes its pose and short steps; idle and click-hop remain. A fixed contents sidebar highlights the current milestone and links to the overview, paper, main evidence, company filings and Deere study. In flat/mobile mode this becomes a compact sticky contents strip. Copper and teal surface bands distinguish the layoffs research and Deere, with matching labels/markers; chapter changes also have named headings. The footer follows the final panel without empty screens of extra travel.

Verification: 99 Node tests plus publication/privacy and link fixtures; clean Astro check57files; production build and15HTML/220reference metadata/link checks; focused browser evidence recorded in `../plans/2026-12-03-research-reverse-scroll.md`. Local and uncommitted; PORT-63 remains the visual review.

## Quieter controls, hover depth and closing card — 2026-12-03

After the opening header, the contents and view control move to the upper corners and use quieter backgrounds; hover or keyboard focus restores emphasis. Content panels move slightly closer, scale gently and gain a chapter-colored edge glow. A press freezes the interpolated hover pose until native click dispatch completes, preserving first-click navigation. A Research-only named footer slot supplies a compact closing invitation, contact links and a route back to the desk; other publications retain their existing footer. Extra end spacing keeps the final study action visible. Narrow desktop layouts reserve sidebar clearance; mobile remains flat.

Verified107Node tests plus publication/privacy/link fixtures; Astrocheck58files with zero diagnostics; build15HTML/221references, metadata/sitemap/3redirects; browser first-click/edge-click, keyboard glow, compact controls, footer and mobile layout. Evidence is in `../plans/2026-12-03-research-depth-polish.md`. Local uncommitted experiment; PORT-63 remains open.

## More upright, shorter reading panels — 2026-12-03

Content now tilts at most 7.2 degrees while the curved sheet retains its shape and direction. The company-filings finding and Figure 3 are separate sibling panels, preserving the date range, denominator, caveat and original image links. Cached panel heights determine sufficient elevation to keep their lower edges above the surface. More spacing and adjusted camera framing keep figure titles and captions visible.

Verified 108 Node tests, publication/privacy/link fixtures, clean Astro diagnostics and production build/output checks. Browser verification covered the upright figure, flat layout, native image navigation and final footer clearance. Details: `../plans/2026-12-03-research-readability.md`. Local, uncommitted; PORT-63 remains open.
