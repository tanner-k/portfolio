# Professional archive scene: realistic assets from Codex

**Goal:** the Professional intro (dark room, spotlight, a filing cabinet that drops and crashes, push-in, browse the files) looks like a photographed object in a real room, not CSS shapes.

**Approach:** a layered 2.5D scene. Codex generates photoreal images. The page composites them and animates the layers. All readable text stays live HTML: drawer labels, file contents, headings. That keeps it accessible and editable, and image models garble text.

**What stays:** the motion prototype on `design/professional-about-mockups`, which has the timeline, skip, once-per-visit and reduced-motion handling (`ArchiveRoom.astro`, `FilingCabinet.astro`). Only the visuals are swapped.

## Assets

| ID | What | Size (px) | Background | Notes |
|---|---|---|---|---|
| `cabinet` | 4-drawer vertical steel filing cabinet, straight-on | 1200 × 2000 | Transparent PNG | Blank label holders, no text. The 4 drawers must line up evenly so HTML labels and hit areas fit |
| `drawer` | One drawer front, **cropped from `cabinet`**, not generated separately | about 1000 × 400 | Transparent PNG | Overlaid and scaled up when a drawer is "pulled out" |
| `room-desktop` | Dark archive room, concrete floor, one pool of light at the landing spot, no cabinet | 2560 × 1440 | JPEG, then AVIF/WebP | The pool's center is recorded as x% / y% for alignment |
| `room-mobile` | Same room, portrait | 1440 × 2560 | JPEG, then AVIF/WebP | Same light and floor |
| `beam` | Volumetric warm light cone with drifting dust motes | 1600 × 2400 | Pure black (screen-blended) | Lets the beam be animated separately from the room |
| `dust-1..3` | Impact dust clouds, low and wide | 1536 × 640 each | Pure black (screen-blended) | Three variants, triggered on impact |
| `folder` | Manila file folder, front-on, with tab | 1600 × 1150 | Transparent PNG | Frames the open file |
| `paper` | Off-white document paper, subtle fiber, tileable | 1024 × 1024 | Opaque | Background of the file sheet |
| `stamp-grunge` | Rubber-stamp ink texture, black on white | 1024 × 1024 | Opaque | Used as a CSS mask on the HTML stamps (Problem / Built / Measured / Result) |

If the 4 drawers in `cabinet` come out uneven, place 4 copies of the best `drawer` crop over the cabinet body. That also gives exact hit areas.

## Style bible (shared by every prompt)

- **Camera:** 50 mm equivalent, eye level slightly above, about 5° down; the cabinet straight-on and symmetric.
- **Light:** one hard overhead spotlight, warm (about 3200 K), from directly above and slightly in front; deep black falloff; no fill light.
- **Materials:** powder-coated steel in deep forest/olive green (about #3d4b43), lightly worn edges and fine scratches, brushed brass label holders, satin handles.
- **Palette:** matches the site's Professional theme (forest green, brass #e8c77d, warm paper).
- **Always:** photoreal, subtle film grain, no text, no letters, no logos, no people.

## Codex workflow

- **How to run:** `codex exec -c model_reasoning_effort=xhigh --cd .claude/worktrees/pro-about-mockups`.
  - The override is needed because `~/.codex/config.toml` sets `model_reasoning_effort = "ultra"`, which Codex 0.134 rejects. Editing that line to `xhigh` fixes it for good. That's Tanner's call.
- **Where output goes:** `design-assets/professional-archive/`, plus `manifest.json` (file, prompt, size, alpha yes/no).
- **One asset family per run.**
  - Claude reviews every image before the next run: alpha edges, symmetry, drawer alignment, light direction, any stray text.
  - Corrections go to the same thread with `--resume-last`.

| Run | Produces | Gate |
|---|---|---|
| 1. Smoke test | `cabinet` (2 variants) | Confirms Codex saves real transparent PNGs at full size. **Tanner picks the cabinet look** before anything else |
| 2 | `room-desktop`, `room-mobile`, `beam` | Light direction and color match the chosen cabinet |
| 3 | `dust-1..3`, `folder`, `paper`, `stamp-grunge` | — |

### Run 1 prompt (smoke test)

```xml
<task>
Generate 2 variants of one image asset with your image generation tool and save them as files.
Use case: product-mockup. Create a high-quality photorealistic four-drawer vertical steel filing
cabinet for a website scene, transparent PNG background. Viewed straight-on, centered, perfectly
symmetric, eye level slightly above (about 5 degrees down), no yaw or roll. Deep forest-olive green
powder-coated steel (about #3d4b43) with lightly worn edges and fine scratches. Four identical,
evenly spaced drawers, each with a brushed brass label holder holding a BLANK cream card, and a
satin metal pull handle below it. Small dark feet. One hard warm overhead spotlight (about 3200 K)
from above and slightly in front: bright top edge and drawer lips, falloff toward the base.
Photoreal, subtle film grain. NO text, letters, numbers or logos anywhere, including the label
cards. Isolated cutout on actual transparency, no floor, no background, no cast shadow beyond a
very close contact shadow. Tall portrait composition, 1200 x 2000, 3% transparent padding, all
edges intact.
</task>
<structured_output_contract>
Save to design-assets/professional-archive/cabinet-a.png and cabinet-b.png.
Write design-assets/professional-archive/manifest.json listing file, prompt, pixel size and
whether the PNG has an alpha channel. Reply with the file paths and one line per variant.
</structured_output_contract>
<default_follow_through_policy>
Do not ask questions. If transparency is not supported, save on pure white and say so.
</default_follow_through_policy>
<action_safety>
Write only inside design-assets/professional-archive/. Change no code and no other files.
</action_safety>
```

Runs 2 and 3 reuse the same blocks, with each asset's line from the table plus the style bible.

## Post-processing (Claude)

- Check alpha with `sharp` (already installed through Astro). Trim padding, clean up halos, crop `drawer` from `cabinet`.
- Serve through Astro's `<Picture>` as AVIF/WebP at 1× and 2×. No new dependencies.
- **Size budget:** hero at most about 900 KB on desktop and 500 KB on phones. Source renders live in `design-assets/professional-archive/`, outside `public/`, so they don't ship.
- Record prompts, sizes and the light-pool / drawer measurements in `docs/professional-archive-assets.md`, the same way the device frames are documented.

## Integration (Claude)

- **Room:** the room becomes a `<picture>` background. The cabinet's landing spot is set from the recorded pool center, so the drop lands in the light.
- **Cabinet:** `<img>` with alt="" (decorative). The 4 drawers stay real links/tabs, positioned over the drawer fronts in percentages, with live label text on the label holders.
- **Selected drawer:** the `drawer` crop overlays it, scaled about 1.06 with a deeper shadow.
- **Beam and dust:** blended with `mix-blend-mode: screen`. The beam flickers on and its motes drift slowly. Dust plays on impact.
- **File panel:** the `folder` frames the sheet, `paper` is its background, and stamps get the grunge mask.
- **Start condition:** the intro waits for the room and cabinet images (`img.decode()`, at most 1.2 s). Otherwise it skips straight to the end state.
- **Unchanged:** skip on any key/click/scroll, once per visit, reduced motion, and no-JavaScript fallbacks.

## Risks

| Risk | Mitigation |
|---|---|
| Codex can't save true transparency or full size | Run 1 checks it first. Fallback: white background plus a matte in `sharp`, or regenerate |
| Drawers uneven or warped | Crop the best drawer and repeat it 4 times over the body |
| Room and cabinet light don't match | Generate the room after the cabinet is chosen, describing that light |
| Page weight | AVIF/WebP, art-directed mobile plate, decode before play |
| Too dramatic for hiring managers | About 3.5 s intro, skippable, once per visit, content readable from the first frame |
