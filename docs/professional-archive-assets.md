# Professional archive scene assets

The Professional page opens at a desk with three Strider files. A two-drawer filing cabinet holds Experience and Education. The headings, tabs, drawer labels and file contents are HTML.

- Edit the files in `src/lib/professional.ts`. `src/components/ArchiveRoom.astro` renders each file once. `src/lib/professional-room.ts` moves the selected file into a dialog and returns it to Reading view on close.
- `src/components/FilingCabinet.astro` builds the cabinet from the top and bottom of `cabinet.webp`. It uses `open-drawer.webp` and `hanging-folder.webp` for the pull animation.
- `src/styles/professional-room.css` positions the furniture and lamp controls. The cover comes from `public/images/desk/folder.webp`. Wide dialogs use `open-folder.webp` and compact dialogs use the paper and manila textures.

## Room artwork

These finished backgrounds from the approved desk prototype live in `public/images/professional/archive/`. The original archive build script does not regenerate them.

| Image | Layout |
|---|---|
| `study.webp` | Desk and cabinet side by side |
| `study-panorama.webp` | Phone and portrait screens, with the desk on the right half and the cabinet on the left |
| `study-portrait.webp` | Static narrow layout for reduced motion, short viewports and browsers without scripting |

The panorama moves with its controls inside a sticky stage. The first three quarters of the extra scroll distance move the camera. The final quarter holds on the cabinet before Client work enters. When changing a background, check both lamp states and all five links at each end of the pan. The lamp gradients use coordinates in the full image.

## Rebuild the original archive assets

```bash
node scripts/build-archive-assets.mjs
```

The script reads the Codex renders in `design-assets/professional-archive/` and writes the web files to `public/images/professional/archive/`:

- Trims the cabinet and makes its body fully opaque.
- Crops one image per drawer front.
- Turns the light beam and dust, which were rendered on black, into transparency.
- Inverts the stamp texture into a mask.

The renders are kept outside `public/` so they don't ship with the site.

## Calibration

`src/lib/archive-geometry.mjs` records the four-drawer source measurements used by the build script.

- **Trimmed cabinet:** 738 × 1505 px, cropped from `cabinet-b.png` at x 79, y 123.
- **Drawer fronts:** x 37, width 664. Their tops and heights are 112/330, 450/319, 778/314 and 1101/316.
- **Label cards:** the cream card sits at the same spot on every drawer. As a share of the drawer it is left 37.8%, top 25.6%, width 24.7%, height 18.4%.

If the cabinet render changes, update the source measurements and the two crop positions in `FilingCabinet.astro`. The beam, dust, dark room and stamp textures belong to the earlier intro.

## Files

| Web file | From | Notes |
|---|---|---|
| `cabinet.webp`, `drawer-1..4.webp` | `cabinet-b.png` | Option B: brass hardware. `cabinet-a.png` (silver handles) is kept as the alternative |
| `room-desktop.webp`, `room-mobile.webp` | `room-*.jpg` | Nearly black room, no light pool; the light is a separate layer |
| `beam.webp` | `beam.png` | Warm volumetric beam, black turned into transparency |
| `dust-1..3.webp` | `dust-*.png` | Impact clouds, black turned into transparency |
| `manila.webp`, `paper.webp` | `manila.jpg`, `paper.jpg` | Tileable folder and sheet textures |
| `stamp-grunge.webp` | `stamp-grunge.png` | Inverted luminance mask for the Problem / Built / Measured / Result stamps |

The original archive renders were generated with Codex image generation (Codex CLI 0.174) on 2026-12-07. The prompts and source sizes are in `design-assets/professional-archive/manifest*.json`. The brief and run plan are in `docs/superpowers/plans/2026-12-07-professional-archive-assets.md`.
