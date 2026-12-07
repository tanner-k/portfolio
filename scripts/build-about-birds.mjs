// Turns the Codex renders in design-assets/about-birds/ into the web files the About scene loads.
// Run: node scripts/build-about-birds.mjs
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const src = (name) => `design-assets/about-birds/${name}`;
const out = 'public/images/about/birds';

await mkdir(out, { recursive: true });
await sharp(src('sky.png')).webp({ quality: 82 }).toFile(`${out}/sky.webp`);

// Sprites come out on transparency; trim to the bird so CSS sizes match what you see.
const sprites = ['stork', 'owl', 'pigeon'].flatMap((bird) => [`${bird}-perch`, `${bird}-fly`]);
await Promise.all(sprites.map(async (name) => {
  const trimmed = await sharp(src(`${name}.png`)).ensureAlpha().trim({ threshold: 1 }).png().toBuffer();
  const { width, height } = await sharp(trimmed).metadata();
  await sharp(trimmed).resize({ width: Math.min(width, 520) }).webp({ quality: 84, alphaQuality: 90 }).toFile(`${out}/${name}.webp`);
  console.log(name, `${width}x${height}`, 'aspect', (width / height).toFixed(3));
}));
