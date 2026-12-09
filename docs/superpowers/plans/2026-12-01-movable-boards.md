# Movable boards implementation plan

Spec: ../specs/2026-12-01-movable-boards-design.md. Baseline 6e13686. PORT-55 is claimed by root, PORT-58 remains human review.

## Global constraints

All four sections have titled graph-paper boards. Overview cards are summaries; explicit links open sections and items. Dragging a card never opens it. Tape and decorative graph artwork are removed site-wide. Preserve publication gates, factual content downstream, portable URLs, draft exclusion, keyboard/reading fallback, cursor persistence, zoom and sidebar mode. No new dependencies or remote deployment.

## Task 1: Shared board interaction

Own BoardLayout.astro, BoardCard.astro, Nav.astro, design-study.css, board controller/helpers and helper tests. Contract:
- BoardLayout props: title:string, description:string, boardId:string, heading:string, summary?:string, section?:SiteSection, noindex?:boolean. Default slot contains BoardCards. It wraps PaperLayout desk and renders the board title and optional summary, a back-to-overview link on section boards, controls, stage/world and one controller.
- BoardCard props: id:string, title:string, headingId?:string, kicker?:string. Default slot holds summary; named actions slot holds links. Wrapper is a section with data-board-card, stable id, study-sheet and no anchor wrapping. Render focusable move button (arrows move; Shift arrows larger; Escape cancels active pickup if applicable), h2 and slots.
- Initial positioning is generated from measured card sizes in two columns with gaps, starts below the board title, works for any card count and nonoverlapping defaults. Board title is fixed content, not a movable card. Preserve existing zoom helper and use unscaled coordinates. Positions persist per board. Reset layout clears only that board. Toggle Off stacks content at native readable size; mobile/coarse/noJS also stack.
- Existing desk attributes may be retained for shared styles/tests. Nav links always route to sections; home wordmark routes home.
- Replace obsolete position/sketch/tape styles, keeping shared typography/sidebar controls and reader styling. No content-route edits.

## Task 2: Content hierarchy

Own DeskOverview.astro and index section routes plus new reading detail routes, optionally small content-specific components. Consume contract above. Homepage has four BoardCards with explicit See more actions and concise overview title/summary. Section board cards initially show title/category only. Native details/summary See more reveals a short summary and explicit website/full-writeup links. Exclude summary from drag; remeasure card expansion. Preserve detailed facts on reading pages. Professional has Strider and client introduction/contact plus approved clients only. Move full Strider into professional/strider reading detail. Projects includes published products, Research includes nondraft writing and published case studies, About has background/working approach/role cards with reading detail routes. Preserve original detail content and approved outcomes. Do not invent facts or expose BKB. Keep legacy section/heading IDs on related cards where possible. No shared engine/style edits. Tanner clarified that cards should simplify first and expand to a short summary; full reading details are optional links behind that disclosure.

## Task 3: Regression and review

Update generated publication fixture checks to the new overview→board hierarchy, moving fact assertions downstream rather than deleting them. Assert tape/sketch removed, real action links not anchor-wrapped cards, all indexes use boards, detail pages still readers, permitted clients visible only downstream and forbidden clients/assets excluded everywhere. Run npm run check and npm test, then builds and link/metadata validators at / and /portfolio. Root verifies native UI at desktop and narrow viewport, saved movement/reset and navigation. Independent final review of baseline diff. Record evidence, keep server4322 running, commit tracked changes and close PORT-55; do not close Tanner review.

## Completion evidence

Implemented in `7e4d835`, with reviewed interaction and accessibility fixes in `fbdaf22`. Independent review is clean. All 17 Node tests passed; Astro checked 38 files with zero diagnostics; isolated generated publication fixtures and cross-page link regressions passed. Both deployment bases built and passed link/metadata validation; final `/portfolio` output has 15 HTML pages, 178 local references, 11 indexable pages, the noindex preview and three legacy redirects.

Native browser checks covered individual card dragging at 75% and 50%, position persistence and reset, explicit board navigation, native summary expansion, reflow below an expanded card, arrow movement and Escape undo, pointer pickup/drop, bounded board panning, Show all, mode persistence through history, far-right reading context and the 389px stacked fallback. New reading routes were opened successfully. The tape pseudo-element is absent. Reduced-motion/coarse-pointer and no-JavaScript behavior were reviewed in source; direct screen-reader speech was not tested.

The local server remains on port 4322. No remote publication was requested. Tanner's design review is still PORT-58.
