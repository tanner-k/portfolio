// Turns the Codex renders in design-assets/desk-covers/ into the desk card art.
// Run: node scripts/build-desk-covers.mjs
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const out = 'public/images/desk';
await mkdir(out, { recursive: true });

for (const name of ['folder', 'postcard', 'phone', 'clipboard']) {
  const { data, info } = await sharp(`design-assets/desk-covers/${name}.png`)
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // The renders come out at alpha 240-254 with a faint glow around them: make the object solid
  // and drop the glow, so the card edge is crisp and its shadow comes from CSS.
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] >= 200) data[i] = 255;
    else if (data[i] <= 96) data[i] = 0;
  }
  const png = await sharp(data, { raw: info }).trim({ threshold: 1 }).png().toBuffer();
  const { width, height } = await sharp(png).metadata();
  await sharp(png).resize({ width: 960, height: 960, fit: 'inside' }).webp({ quality: 84, alphaQuality: 90 }).toFile(`${out}/${name}.webp`);
  console.log(name, `${width}x${height}`, 'aspect', (width / height).toFixed(4));
}
