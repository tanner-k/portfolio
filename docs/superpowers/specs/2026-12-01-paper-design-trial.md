# Paper design trial

Latest interaction and content arrangement: [Movable portfolio boards](2026-12-01-movable-boards-design.md) supersedes this document’s original fixed-paper positions, sidebar fragment shortcuts, decorative graph and full-content homepage. The shared visual/cursor direction below remains applicable.

Tanner approved the site structure and requested a provisional design exploration based on DESIGN-3.md, with graph paper, handwritten details, and playful cursor effects. He chose “Compare pencil trail and runner with a switch”. This is a local trial, not a final design decision.

## Visual direction

Use the reference's Lora headings (weight500), Source Sans3 body (16px+, line-height1.65), cool paper #f2f5f9, card #fafcfd, ink #1a1d20, muted #56595d, blue #52708f, secondary #755358 and olive #4f5a43. The current user request takes precedence over the reference's linen finish: use faint graph-paper rules, a subtle paper texture, drawn underlines/circles and sparse handwritten margin notes. Keep paragraph text legible, never all-handwritten. Crisp corners, soft raised paper shadows, spacious64px sections and32px card padding; modest stagger on wide screens removed below760px. Keep personality coherent and avoid generic dashboard tiles. Include a simple hand-drawn SVG illustration where it supports the notebook feel.

## Scope and page

Apply the same paper design throughout the local portfolio, following Tanner's subsequent instruction: “Each of the pages should have the same look, not just the landing page”. This supersedes the original standalone-preview scope. The real homepage uses the draggable paper overview, and /design-study remains a noindex preview alias excluded from the sitemap. Professional, Projects, Research, About, project details, and writing details share the graph-paper background, literary typography, sidebar navigation, paper surfaces, handwritten accents, and cursor controls. Long content uses ordinary readable scrolling. Reuse content queries and client gates; preserve existing content, URLs, metadata, section grouping, and draft filtering. No fabricated facts/client examples or old résumé PDF. Keep changes local; no remote deployment requested.

## Interaction

Arrange the introduction and each of the four sections as separate papers on a two-dimensional desk, with a fixed desktop sidebar inspired by the layout of the MotionSites pottery-studio preview. Start with the introduction centered. Drag the empty desk to pan using bounded scroll coordinates. Links, controls, and selectable text keep their usual pointer behavior. Sidebar shortcuts move to the corresponding paper and carry an addressable fragment. The “Draggable desk” switch defaults on for eligible desktop pointers, remembers the visitor’s choice, and switches to an ordinary vertical reading view when off. Small viewports, coarse pointers, and browsers without JavaScript use the stacked view. Respect reduced motion for navigation jumps.

Embed a self-contained PaperCursor component. It provides three labeled choices: Pencil trail, Runner, Off. Default Pencil trail. Normal cursor stays visible. Pencil trail is faint, short-lived graphite strokes following pointer movement. Runner is a small original stick figure with running arms/legs, intentional inertia and directional turn, trailing the pointer and eventually settling near it. Effects must not intercept clicks or text selection. Screen-reader-hidden decorative canvas/SVG, keyboard-operable controls, visible focus, reduced-motion and touch/coarse-pointer support that safely disables decorative motion. Stop animation when idle/hidden/off and handle preference changes/leave/resize. Keep controls usable when effects are disabled and explain the state briefly. No dependencies needed for these basic drawings.

### Desk zoom

Open the desktop desk at 75%. Place minus, the current percentage, plus, and Show all below the draggable desk switch. Minus and plus move by 25 percentage points within the 20–125% range. The percentage button resets to 100%. These zoom actions keep the point under the center of the desk viewport in place wherever the scroll bounds allow. Show all centers and fits the padded arrangement, including in short windows that require less than 20%. Scale the papers within the desk viewport. The sidebar and cursor retain their sizes, and the zoom controls are available while the draggable desk is on.

## Validation

Verify dragging moves the desk in both axes. Confirm the sidebar switch, zoom controls and scroll bounds, section shortcuts, clickable links, keyboard operation, text selection, motion preferences, and responsive reading view in the browser. Unit-test fit calculations, runner and trail behavior. Run type checks, regressions, both base builds, and the strict link and metadata checks. Retain the background server on port 4322.

For site-wide consistency, verify the homepage, all four section indexes, at least one product detail, the Deere case study and the research article. Check shared navigation/active sections, full-size reading text, imagery and tables, narrow-screen overflow, and cursor choice persistence across navigation. Keep permission fixtures meaningful on the new homepage. The user is reviewing local design; PORT-58 remains open.
