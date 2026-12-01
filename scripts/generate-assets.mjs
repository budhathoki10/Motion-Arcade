import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
await mkdir('public/icons', { recursive: true });
const mark = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="100" fill="#101211"/><path d="M120 352V176l136 136 136-136v176" fill="none" stroke="#d5f36b" stroke-width="40" stroke-linejoin="miter"/><circle cx="256" cy="124" r="28" fill="#d5f36b"/></svg>`;
await writeFile('public/favicon.svg', mark);
for (const size of [180, 192, 512])
  await sharp(Buffer.from(mark)).resize(size, size).png().toFile(`public/icons/icon-${size}.png`);
const social = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#101211"/><path d="M65 90V45l34 34 34-34v45" fill="none" stroke="#d5f36b" stroke-width="8"/><circle cx="99" cy="26" r="6" fill="#d5f36b"/><text x="160" y="80" fill="#f3f3ed" font-size="36" font-family="sans-serif" font-weight="bold">MOTIONARCADE</text><text x="65" y="270" fill="#f3f3ed" font-size="82" font-family="sans-serif" font-weight="bold">Your body is</text><text x="65" y="365" fill="#f3f3ed" font-size="82" font-family="sans-serif" font-weight="bold">the controller.</text><path d="M65 430H1135" stroke="#46513d"/><text x="65" y="500" fill="#d5f36b" font-size="28" font-family="sans-serif">10 free browser games. Camera, keyboard, mouse and touch.</text><text x="65" y="550" fill="#abb3a8" font-size="24" font-family="sans-serif">Local computer vision. No account. No video uploads.</text><circle cx="970" cy="270" r="105" fill="#d5f36b"/><path d="m910 305 115-115m-75 0h75v75" fill="none" stroke="#1a2116" stroke-width="13"/></svg>`;
await sharp(Buffer.from(social)).png().toFile('public/social.png');
await writeFile(
  'public/site.webmanifest',
  JSON.stringify(
    {
      name: 'MotionArcade',
      short_name: 'MotionArcade',
      description: 'Ten free browser games with local camera tracking and alternative controls.',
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
