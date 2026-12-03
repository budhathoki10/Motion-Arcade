import sharp from 'sharp';
import { mkdir, writeFile, readdir } from 'node:fs/promises';
await mkdir('public/icons', { recursive: true });
const mark = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="100" fill="#101211"/><path d="M144 96v320M376 96 144 280m104-80 136 216" fill="none" stroke="#d5f36b" stroke-width="40" stroke-linejoin="miter"/></svg>`;
await writeFile('public/favicon.svg', mark);
// Raster search favicon plus a conventional ICO fallback, both using the same mark.
await sharp(Buffer.from(mark)).resize(96, 96).png().toFile('public/favicon.png');
const faviconPng = await sharp(Buffer.from(mark)).resize(48, 48).png().toBuffer();
const icoHeader = Buffer.alloc(22);
icoHeader.writeUInt16LE(1, 2); // ICO image type
icoHeader.writeUInt16LE(1, 4); // One image
icoHeader[6] = 48;
icoHeader[7] = 48;
icoHeader.writeUInt16LE(1, 10);
icoHeader.writeUInt16LE(32, 12);
icoHeader.writeUInt32LE(faviconPng.length, 14);
icoHeader.writeUInt32LE(22, 18);
await writeFile('public/favicon.ico', Buffer.concat([icoHeader, faviconPng]));
for (const size of [180, 192, 512])
  await sharp(Buffer.from(mark)).resize(size, size).png().toFile(`public/icons/icon-${size}.png`);
const social = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#101211"/><path d="M75 24v72M129 24 75 66m24-19 32 49" fill="none" stroke="#d5f36b" stroke-width="8"/><text x="160" y="80" fill="#f3f3ed" font-size="36" font-family="sans-serif" font-weight="bold">KINECADE</text><text x="65" y="270" fill="#f3f3ed" font-size="82" font-family="sans-serif" font-weight="bold">Your body is</text><text x="65" y="365" fill="#f3f3ed" font-size="82" font-family="sans-serif" font-weight="bold">the controller.</text><path d="M65 430H1135" stroke="#46513d"/><text x="65" y="500" fill="#d5f36b" font-size="28" font-family="sans-serif">10 free desktop browser games. Your camera is the controller.</text><text x="65" y="550" fill="#abb3a8" font-size="24" font-family="sans-serif">Local computer vision. No account. No video uploads.</text><circle cx="970" cy="270" r="105" fill="#d5f36b"/><path d="m910 305 115-115m-75 0h75v75" fill="none" stroke="#1a2116" stroke-width="13"/></svg>`;
await sharp(Buffer.from(social)).png().toFile('public/social.png');
await mkdir('public/social/games', { recursive: true });
for (const file of await readdir('public/game-assets/thumbnails')) {
  if (!file.endsWith('.webp') || file.endsWith('-400.webp')) continue;
  const id = file.slice(0, -5);
  const title = id
    .split('-')
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join('');
  const source = `public/game-assets/thumbnails/${file}`;
  await sharp(source)
    .resize(400, 225)
    .webp({ quality: 78 })
    .toFile(`public/game-assets/thumbnails/${id}-400.webp`);
  const caption = `<svg width="1200" height="630"><rect x="0" y="480" width="1200" height="150" fill="#101211"/><text x="42" y="545" fill="#f3f3ed" font-family="sans-serif" font-size="44" font-weight="bold">${title} | Kinecade</text><text x="42" y="592" fill="#d5f36b" font-family="sans-serif" font-size="26">Free desktop webcam game. Camera processing stays local.</text></svg>`;
  await sharp(source)
    .resize(1200, 630, { fit: 'cover' })
    .composite([{ input: Buffer.from(caption) }])
    .png()
    .toFile(`public/social/games/${id}.png`);
}
await writeFile(
  'public/site.webmanifest',
  JSON.stringify(
    {
      name: 'Kinecade',
      short_name: 'Kinecade',
      description: 'Ten free desktop browser games controlled by local camera tracking.',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: '#101211',
      theme_color: '#101211',
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      ],
    },
    null,
    2,
  ),
);
console.log(
  'Generated original social PNG, favicon, app icons and manifest. No service worker or offline caching installed.',
);
