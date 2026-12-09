# Professional archive scene assets

The Professional page opens in a dark archive room: a spotlight flickers on, a filing cabinet drops into its pool of light, and the camera pushes in. Each drawer opens one Strider file. Everything readable (drawer labels, file text, headings) is live HTML over photographs, so changing the content never needs new images.

- `src/components/ArchiveRoom.astro` holds the room, the intro timeline, skip, and once-per-visit logic.
- `src/components/FilingCabinet.astro` holds the cabinet, its drawers (tabs) and the file panels.

## Rebuild the web images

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

`src/lib/archive-geometry.mjs` is the single source for the cabinet's measurements:

- **Trimmed cabinet:** 738 × 1505 px, cropped from `cabinet-b.png` at x 79, y 123.
- **Drawer fronts:** x 37, width 664. Their tops and heights are 112/330, 450/319, 778/314 and 1101/316.
- **Label cards:** the cream card sits at the same spot on every drawer. As a share of the drawer it is left 37.8%, top 25.6%, width 24.7%, height 18.4%.
- **Beam:** `beam.webp` is 2:3, and its pool of light is centered 10% up from the bottom. FilingCabinet anchors that point at the cabinet's feet.

If the cabinet is ever replaced, measure the new render and update this module. The build script and the component both read from it.

## Files

| Web file | From | Notes |
|---|---|---|
| `cabinet.webp`, `drawer-1..4.webp` | `cabinet-b.png` | Option B: brass hardware. `cabinet-a.png` (silver handles) is kept as the alternative |
| `room-desktop.webp`, `room-mobile.webp` | `room-*.jpg` | Nearly black room, no light pool; the light is a separate layer |
| `beam.webp` | `beam.png` | Warm volumetric beam, black turned into transparency |
| `dust-1..3.webp` | `dust-*.png` | Impact clouds, black turned into transparency |
| `manila.webp`, `paper.webp` | `manila.jpg`, `paper.jpg` | Tileable folder and sheet textures |
| `stamp-grunge.webp` | `stamp-grunge.png` | Inverted luminance mask for the Problem / Built / Measured / Result stamps |

All renders were generated with Codex image generation (Codex CLI 0.174) on 2026-12-07. The prompts and source sizes are in `design-assets/professional-archive/manifest*.json`. The brief and run plan are in `docs/superpowers/plans/2026-12-07-professional-archive-assets.md`.
