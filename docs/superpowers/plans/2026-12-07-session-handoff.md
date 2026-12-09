# Handoff: portfolio launch fixes and the Professional archive mockup (2026-12-07)

Start the About page from here. Everything below is committed and pushed. Nothing is merged to `main`, which is the only branch that deploys.

## Branches

| Branch | Worktree | What's on it | Status |
|---|---|---|---|
| `fix/launch-blockers` | `.claude/worktrees/launch-fixes` | Launch fixes (below) | Pushed, no PR. Tanner wanted to review it before merging |
| `design/professional-about-mockups` | `.claude/worktrees/pro-about-mockups` | Professional archive scene, desk card redesigns, first About mockup | Pushed, no PR. A mockup for review |

The two branches touch different files, so merging both later should be clean.

## `fix/launch-blockers`

- **Stories Restored case study:** removed the WCAG claim, the live counter and a TODO comment. A test now fails if a TODO comment ships.
- **Projects page:** hid the Onigiri and Floor Coach placeholders behind `showPreviews` in `src/pages/projects.astro`. Turn it back on when PORT-67 adds real screens.
- **Favicon:** linked under the base path, with a test.
- **Cursor controls:** hidden on touch-only screens.
- **Landing page:** the desk and cursor controls moved into a collapsed **Settings** menu at the bottom of the sidebar (`Nav.astro`), with a test.
- **"See more" zoom:** slower and smoother at 720 ms, with ease-in-out, a card/page crossfade and the desk drifting away (`publication.css`). The fallback for other browsers is 300 ms out and 480 ms in.

## `design/professional-about-mockups`

### Landing desk cards

- **Projects:** a phone home screen.
- **Research:** a figure plate whose error bars redraw on hover. The chart is decorative, with no axes or numbers.
- **Desk layout:** cards now stack in two independent columns (`board-layout.mjs`, with its test updated).

### Professional page

**Intro:** a dark archive room. A spotlight flickers on, the cabinet drops and lands with a squash, dust and a screen shake, then the camera pushes in.
- It plays once per tab. Any key, click or scroll skips it.
- Reduced motion, a second visit, or a page opened at an anchor all show the finished page directly.
- The first paint is pitch black, with a 6 s failsafe in case the script doesn't run.

**Interaction:**
- **Drawers:** four drawers are tabs labeled Strider, BYU, Clients and Skills.
- **Opening a drawer:** clicking slides a photographed open drawer out of its slot. The part above the slot's top edge is clipped away, so the drawer reads as coming out of the cabinet, and a dark opening shows where it was. Clicking again, or clicking the pulled-out front, shuts it.
- **Folders:** each drawer holds hanging folders. The tabs are drawn above all papers, and the folders are clipped at the front's top edge.
- **Opening a file:** clicking a tab lifts the folder and morphs it (same-page view transition) into an open manila folder with paper stacks. The title is on the left sheet and the stamped rows are on the right. Back, Escape or a backdrop click closes it.

**Content:** in `src/pages/professional.astro`, taken from verified Strider facts.
- **BYU:** economics degree and business management minor. Coursework comes later.
- **Clients:** "opening soon", with a mailto link.
- **Skills:** confirmed tools only, plus the AI trainings.

**Code:**
- `src/components/ArchiveRoom.astro`: the room, intro timeline and skip.
- `src/components/FilingCabinet.astro`: the cabinet, drawers, folders and files.
- `src/components/RecordMerge.astro`: the record-merge animation inside the Records file.
- `src/lib/archive-geometry.mjs`: the cabinet's measurements.

**Assets:** all generated with Codex image generation.
- **Sources:** `design-assets/professional-archive/` (about 18 MB, kept out of `public/`), with prompts in the `manifest*.json` files.
- **Web files:** `public/images/professional/archive/` (about 630 KB). Rebuild them with `node scripts/build-archive-assets.mjs`.
- **More detail:** `docs/professional-archive-assets.md` and `docs/superpowers/plans/2026-12-07-professional-archive-assets.md`.
- **Cabinet:** B (brass handles) is in use. Tanner never formally picked; A is in the sources.

### About page (the first mockup; Tanner finds it underwhelming)

- **What's there:** a taped Polaroid placeholder (no photo yet), and a "How I got here" deck of three postcards (BYU → Strider → on my own) with "Next postcard" (`src/components/PostcardRoute.astro`). The original postcard header and notes are below.
- **The next step:** a concept as strong as the Professional archive, using Codex assets the same way: photoreal layers, live HTML text, a short skippable intro, and a no-JS fallback. Earlier ideas were a road-trip map that draws itself as you scroll, a scrapbook with turning pages, and a darkroom Polaroid developing. Tanner hasn't chosen one.
- **Facts still needed:** a headshot, remote/relocation preference, hobbies, and BYU coursework and graduation year.

## Codex

- Codex was updated to 0.174 with Tanner's OK. The user config (`gpt-6-astra`, `ultra` effort) works as is.
- Images were generated with `codex exec -s workspace-write -C <worktree> [-i reference.png] - < prompt.txt`. The prompts use XML blocks: task, output contract, follow-through and action safety. Image output is 1024–1536 px.

## Dev servers

- Mockup: `localhost:4331/portfolio/`, started with `npx astro dev --background --port 4331` in the mockup worktree.
- Launch fixes: `localhost:4322/portfolio/`, from `npm run dev` in its worktree.

## Onigiri (PORT)

- **Open:** PORT-73 (is All Around Foods deployed?), PORT-74 (review the launch fixes), PORT-95 (review the mockups), PORT-101 (pick a cabinet), PORT-107 (review the archive scene) and PORT-67 (real Projects screens).
- **Done this run:** PORT-69–72, 81, 92–94, 96–98 and 100, plus 102–106.
- **Story cap:** PORT-99 (the archive story) is a fifth story in progress, which Tanner allowed. An About story should be added under PORT-59 or as a new backlog story under PORT-49.
