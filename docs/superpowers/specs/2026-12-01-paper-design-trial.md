# Paper design trial

Tanner approved the site structure and requested a provisional design exploration based on DESIGN-3.md, with graph paper, handwritten details, and playful cursor effects. He chose “Compare pencil trail and runner with a switch”. This is a local trial, not a final design decision.

## Visual direction

Use the reference's Lora headings (weight500), Source Sans3 body (16px+, line-height1.65), cool paper #f2f5f9, card #fafcfd, ink #1a1d20, muted #56595d, blue #52708f, secondary #755358 and olive #4f5a43. The current user request takes precedence over the reference's linen finish: use faint graph-paper rules, a subtle paper texture, drawn underlines/circles and sparse handwritten margin notes. Keep paragraph text legible, never all-handwritten. Crisp corners, soft raised paper shadows, spacious64px sections and32px card padding; modest stagger on wide screens removed below760px. Keep personality coherent and avoid generic dashboard tiles. Include a simple hand-drawn SVG illustration where it supports the notebook feel.

## Scope and page

Create /design-study as a standalone, clearly labeled local design preview. It shows recognizable real portfolio content and the approved Professional/Projects/Research/About structure. Preserve existing published site appearance while direction is provisional. Reuse content queries and client gates; no fabricated facts/client examples. Use normal site navigation links or clearly local anchor navigation, no broken controls. Include a link back to the current site. Keep the normal design-study document metadata/canonical correct but mark it noindex and exclude it from sitemap. Preview is not published remotely.

## Interaction

Arrange the introduction and each of the four sections as separate papers on a two-dimensional desk, with a fixed desktop sidebar inspired by the layout of the MotionSites pottery-studio preview. Start with the introduction centered. Drag the empty desk to pan using bounded scroll coordinates. Links, controls, and selectable text keep their usual pointer behavior. Sidebar shortcuts move to the corresponding paper and carry an addressable fragment. The “Draggable desk” switch defaults on for eligible desktop pointers, remembers the visitor’s choice, and switches to an ordinary vertical reading view when off. Small viewports, coarse pointers, and browsers without JavaScript use the stacked view. Respect reduced motion for navigation jumps.

Embed a self-contained PaperCursor component. It provides three labeled choices: Pencil trail, Runner, Off. Default Pencil trail. Normal cursor stays visible. Pencil trail is faint, short-lived graphite strokes following pointer movement. Runner is a small original stick figure with running arms/legs, intentional inertia and directional turn, trailing the pointer and eventually settling near it. Effects must not intercept clicks or text selection. Screen-reader-hidden decorative canvas/SVG, keyboard-operable controls, visible focus, reduced-motion and touch/coarse-pointer support that safely disables decorative motion. Stop animation when idle/hidden/off and handle preference changes/leave/resize. Keep controls usable when effects are disabled and explain the state briefly. No dependencies needed for these basic drawings.

### Desk zoom

Open the desktop desk at 75%. Place minus, the current percentage, plus, and Show all below the draggable desk switch. Minus and plus move by 25 percentage points within the 20–125% range. The percentage button resets to 100%. These zoom actions keep the point under the center of the desk viewport in place wherever the scroll bounds allow. Show all centers and fits the padded arrangement, including in short windows that require less than 20%. Scale the papers within the desk viewport. The sidebar and cursor retain their sizes, and the zoom controls are available while the draggable desk is on.

## Validation

Verify dragging moves the desk in both axes. Confirm the sidebar switch, zoom controls and scroll bounds, section shortcuts, clickable links, keyboard operation, text selection, motion preferences, and responsive reading view in the browser. Unit-test fit calculations, runner and trail behavior. Run type checks, regressions, both base builds, and the strict link and metadata checks. Retain the background server on port 4322.
