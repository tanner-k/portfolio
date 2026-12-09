// Turns the Codex source renders in design-assets/professional-archive/ into the
// web-sized files the Professional archive scene loads. Run: node scripts/build-archive-assets.mjs
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { cabinetFrame, drawerBoxes } from '../src/lib/archive-geometry.mjs';

const dir = 'public/images/professional/archive';
// Renders live outside public/ so they don't ship with the site.
const source = (name) => `design-assets/professional-archive/${name}`;

// Cabinet B, trimmed to the object; drawer boxes are measured in that trimmed frame.
const cabinet = { file: 'cabinet-b.png', crop: { left: 79, top: 123, ...cabinetFrame } };

async function buildCabinet() {
  // The body comes out at alpha 252-254; snap near-opaque pixels to solid so the room never shows through.
  const { data, info } = await sharp(source(cabinet.file))
    .extract(cabinet.crop)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) if (data[i] >= 240) data[i] = 255;
  const trimmed = sharp(data, { raw: info });
  const png = await trimmed.png().toBuffer();
  await sharp(png).webp({ quality: 84, alphaQuality: 90 }).toFile(`${dir}/cabinet.webp`);
  await Promise.all(drawerBoxes.map((box, i) =>
    sharp(png).extract(box).webp({ quality: 84, alphaQuality: 90 }).toFile(`${dir}/drawer-${i + 1}.webp`)));
}

// Light and dust were rendered on black for screen blending. Blending breaks inside the transformed
// scene, so turn brightness into transparency: alpha = brightest channel, color un-premultiplied.
// Values under `floor` are grain in the black; clearing them keeps the files small.
async function blackToAlpha(input, width, floor = 10) {
  const { data, info } = await sharp(input).resize({ width, withoutEnlargement: true })
    .removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
    const bright = Math.max(data[i], data[i + 1], data[i + 2]);
    const alpha = bright <= floor ? 0 : Math.round(((bright - floor) * 255) / (255 - floor));
    const scale = alpha ? 255 / bright : 0;
    out[j] = Math.min(255, data[i] * scale);
    out[j + 1] = Math.min(255, data[i + 1] * scale);
    out[j + 2] = Math.min(255, data[i + 2] * scale);
    out[j + 3] = alpha;
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } });
}

const plates = [
  { file: 'room-desktop.jpg', out: 'room-desktop.webp', width: 1920, quality: 72 },
  { file: 'room-mobile.jpg', out: 'room-mobile.webp', width: 1024, quality: 72 },
  { file: 'beam.png', out: 'beam.webp', width: 768, quality: 82, alphaQuality: 95, light: true },
  { file: 'dust-1.png', out: 'dust-1.webp', width: 768, quality: 70, light: true },
  { file: 'dust-2.png', out: 'dust-2.webp', width: 768, quality: 70, light: true },
  { file: 'dust-3.png', out: 'dust-3.webp', width: 768, quality: 70, light: true },
  { file: 'manila.jpg', out: 'manila.webp', width: 512, quality: 90 },
  { file: 'paper.jpg', out: 'paper.webp', width: 512, quality: 90 },
  // Inverted, so ink is white (kept) and the specks are black (cut) in a luminance mask.
  { file: 'stamp-grunge.png', out: 'stamp-grunge.webp', width: 512, quality: 80, mask: true },
];

async function buildPlates() {
  for (const { file, out, width, quality, alphaQuality = 70, light, mask } of plates) {
    if (!existsSync(source(file))) { console.warn(`skipped ${file}: not generated yet`); continue; }
    if (light) {
      await (await blackToAlpha(source(file), width)).webp({ quality, alphaQuality }).toFile(`${dir}/${out}`);
      continue;
    }
    let image = sharp(source(file)).resize({ width, withoutEnlargement: true }).removeAlpha();
    if (mask) image = image.greyscale().negate();
    await image.webp({ quality }).toFile(`${dir}/${out}`);
  }
}

// Cutouts with real transparency: the open drawer, a hanging folder, and an open folder of papers.
const cutouts = [
  { file: 'open-drawer.png', out: 'open-drawer.webp', width: 1200 },
  { file: 'hanging-folder.png', out: 'hanging-folder.webp', width: 900 },
  { file: 'open-folder.png', out: 'open-folder.webp', width: 1600 },
];

async function buildCutouts() {
  for (const { file, out, width } of cutouts) {
    if (!existsSync(source(file))) { console.warn(`skipped ${file}: not generated yet`); continue; }
    await sharp(source(file)).resize({ width, withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 90 }).toFile(`${dir}/${out}`);
  }
}

await mkdir(dir, { recursive: true });
await buildCabinet();
await buildPlates();
await buildCutouts();
console.log('archive assets built');
