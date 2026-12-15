import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const svg = await readFile(new URL('./icon.svg', import.meta.url));

for (const size of [180, 192, 512]) {
  await sharp(svg, { density: 300 })
    .resize(size, size)
    .png()
    .toFile(new URL(`../public/icon-${size}.png`, import.meta.url).pathname);
}
