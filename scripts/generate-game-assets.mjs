import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve('public/game-assets');
const svg = (width, height, body) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <filter id="grain" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" seed="19" result="noise"/>
      <feColorMatrix in="noise" type="saturate" values="0" result="mono"/>
      <feComponentTransfer in="mono"><feFuncA type="table" tableValues="0 .1"/></feComponentTransfer>
    </filter>
    <filter id="soft"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="glow"><feGaussianBlur stdDeviation="8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f7faf9"/><stop offset=".22" stop-color="#66727a"/><stop offset=".55" stop-color="#20272d"/><stop offset=".8" stop-color="#9aa5aa"/><stop offset="1" stop-color="#171c21"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#bde8f3" stop-opacity=".9"/><stop offset="1" stop-color="#163647" stop-opacity=".95"/></linearGradient>
    <radialGradient id="shine" cx="32%" cy="22%"><stop stop-color="#fff" stop-opacity=".95"/><stop offset=".2" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient>
  </defs>
  ${body}
</svg>`;

async function render(game, name, width, height, body, quality = 88) {
  const directory = path.join(root, game);
  await mkdir(directory, { recursive: true });
  const output = path.join(directory, `${name}.webp`);
  await sharp(Buffer.from(svg(width, height, body)))
    .webp({ quality, alphaQuality: 96, smartSubsample: true })
    .toFile(output);
  return output;
}

async function renderSource(game, source, width = 2048, height = 1024, removeWhite = false) {
  const directory = path.join(root, game);
  await mkdir(directory, { recursive: true });
  const output = path.join(directory, 'atlas.webp');
  const pipeline = sharp(path.resolve('assets/source', source)).resize(width, height, {
    fit: 'fill',
  });
  if (removeWhite) {
    const { data, info } = await pipeline.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let offset = 0; offset < data.length; offset += 4) {
      const low = Math.min(data[offset], data[offset + 1], data[offset + 2]);
      const high = Math.max(data[offset], data[offset + 1], data[offset + 2]);
      if (low > 238 && high - low < 22) data[offset + 3] = 0;
      else if (low > 218 && high - low < 18)
        data[offset + 3] = Math.min(data[offset + 3], Math.round(((238 - low) / 20) * 255));
    }
    await sharp(data, { raw: info })
      .webp({ quality: 88, alphaQuality: 96, smartSubsample: true })
      .toFile(output);
  } else {
    await pipeline.webp({ quality: 88, alphaQuality: 96, smartSubsample: true }).toFile(output);
  }
  return output;
}

async function renderBackgroundSource(game, source, left, top, width, height) {
  const directory = path.join(root, game);
  await mkdir(directory, { recursive: true });
  const output = path.join(directory, 'background.webp');
  await sharp(path.resolve('assets/source', source))
    .extract({ left, top, width, height })
    .resize(960, 600, { fit: 'cover' })
    .webp({ quality: 84, smartSubsample: true })
    .toFile(output);
  return output;
}

const backgrounds = {
  'air-slice': `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#101619"/><stop offset=".62" stop-color="#26302d"/><stop offset="1" stop-color="#0c0f10"/></linearGradient>
    <linearGradient id="wood" x1="0" y1="0" x2="1" y2=".2"><stop stop-color="#28170f"/><stop offset=".45" stop-color="#71422c"/><stop offset=".65" stop-color="#3c2218"/><stop offset="1" stop-color="#1b100c"/></linearGradient>
    <radialGradient id="lamp"><stop stop-color="#ffd8a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffd8a0" stop-opacity="0"/></radialGradient>
    <rect width="960" height="600" fill="url(#bg)"/><rect y="355" width="960" height="245" fill="url(#wood)"/>
    <g opacity=".35" stroke="#8f9b96" stroke-width="2">${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 80} 0v355"/>`).join('')}${Array.from({ length: 6 }, (_, i) => `<path d="M0 ${i * 70}h960"/>`).join('')}</g>
    <rect x="55" y="64" width="240" height="190" rx="8" fill="#101617" stroke="#505b57"/><rect x="665" y="58" width="245" height="198" rx="8" fill="#101617" stroke="#505b57"/>
    <g fill="#222b29" stroke="#59645e"><rect x="80" y="90" width="190" height="136"/><rect x="690" y="84" width="195" height="144"/></g>
    <ellipse cx="480" cy="210" rx="390" ry="250" fill="url(#lamp)"/><ellipse cx="485" cy="474" rx="400" ry="48" fill="#070909" opacity=".5"/>
    <g opacity=".22" stroke="#c69771">${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 95 - 70} 370q120 38 255 0t250 0t250 0" fill="none"/>`).join('')}</g>
    <rect width="960" height="600" filter="url(#grain)" opacity=".45"/>`,
  'head-runner': `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#06121d"/><stop offset=".48" stop-color="#28516a"/><stop offset=".72" stop-color="#d48c62"/><stop offset="1" stop-color="#2d3332"/></linearGradient>
    <radialGradient id="sun"><stop stop-color="#fff6cf"/><stop offset=".2" stop-color="#ffcb87" stop-opacity=".9"/><stop offset="1" stop-color="#ffcb87" stop-opacity="0"/></radialGradient>
    <rect width="960" height="600" fill="url(#sky)"/><circle cx="720" cy="155" r="120" fill="url(#sun)"/>
    <path d="M0 310 120 196l80 61 110-151 126 160 102-95 120 115 104-154 198 183v285H0z" fill="#101a20"/>
    <path d="M0 340 100 278l70 45 118-85 112 79 94-51 120 62 112-74 234 96v250H0z" fill="#172528" opacity=".92"/>
    <g fill="#f5c177" opacity=".68">${Array.from({ length: 26 }, (_, i) => `<rect x="${18 + i * 38}" y="${292 + (i % 5) * 8}" width="3" height="2"/>`).join('')}</g>
    <rect y="318" width="960" height="282" fill="#17201f" opacity=".42"/><rect width="960" height="600" filter="url(#grain)" opacity=".38"/>`,
  'finger-shot': `
    <radialGradient id="space" cx="65%" cy="38%"><stop stop-color="#44355f"/><stop offset=".27" stop-color="#1c2945"/><stop offset=".62" stop-color="#080d1b"/><stop offset="1" stop-color="#03050a"/></radialGradient>
    <radialGradient id="planet"><stop offset=".55" stop-color="#8f6d58"/><stop offset=".72" stop-color="#473948"/><stop offset="1" stop-color="#11121d"/></radialGradient>
    <rect width="960" height="600" fill="url(#space)"/><path d="M-70 470Q260 175 1030 72" stroke="#794f86" stroke-width="90" opacity=".13" fill="none" filter="url(#soft)"/>
    <circle cx="804" cy="120" r="88" fill="url(#planet)"/><ellipse cx="804" cy="126" rx="132" ry="23" fill="none" stroke="#bca17d" stroke-width="8" opacity=".48" transform="rotate(-12 804 126)"/>
    <g fill="#fff">${Array.from({ length: 90 }, (_, i) => `<circle cx="${(i * 83) % 960}" cy="${(i * i * 17 + 29) % 600}" r="${i % 11 === 0 ? 1.7 : 0.7}" opacity="${0.35 + (i % 5) * 0.12}"/>`).join('')}</g>
    <rect width="960" height="600" filter="url(#grain)" opacity=".28"/>`,
  'face-fly': `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#82b6c9"/><stop offset=".55" stop-color="#d6d9c5"/><stop offset="1" stop-color="#5b7469"/></linearGradient><rect width="960" height="600" fill="url(#sky)"/>
    <path d="M0 365 180 142l106 164L430 86l165 243 122-178 243 226v223H0z" fill="#344c4c"/>
    <path d="M0 409 140 264l107 95 120-113 151 128 117-94 158 111 167-114v323H0z" fill="#50695d"/>
    <path d="M420 600q60-180 120-280 52 110 90 280" fill="#183d45" opacity=".72"/><g fill="#eaf3ec" opacity=".5"><ellipse cx="180" cy="108" rx="150" ry="28"/><ellipse cx="655" cy="180" rx="210" ry="36"/></g><rect width="960" height="600" filter="url(#grain)" opacity=".28"/>`,
  'air-box': `
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1a1b1d"/><stop offset="1" stop-color="#090a0b"/></linearGradient><rect width="960" height="600" fill="url(#wall)"/>
    <g stroke="#3e4245" stroke-width="3" opacity=".55">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 120} 0v390"/>`).join('')}<path d="M0 130h960M0 260h960M0 390h960"/></g>
    <path d="M0 600 210 390h540l210 210z" fill="#202327"/><g stroke="#32363a"><path d="M210 390 80 600M360 390l-30 210M600 390l30 210M750 390l130 210"/><path d="M150 470h660M75 545h810"/></g>
    <rect x="72" y="72" width="206" height="230" fill="#151719" stroke="#55595b"/><text x="175" y="195" text-anchor="middle" font-family="Arial" font-size="42" font-weight="700" fill="#b64737">FIGHT</text>
    <ellipse cx="480" cy="260" rx="420" ry="280" fill="url(#shine)" opacity=".08"/><rect width="960" height="600" filter="url(#grain)" opacity=".42"/>`,
  'pose-rush': `
    <linearGradient id="studio" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#07151b"/><stop offset=".65" stop-color="#102c31"/><stop offset="1" stop-color="#071012"/></linearGradient><rect width="960" height="600" fill="url(#studio)"/>
    <g stroke="#2d6e71" stroke-width="1" opacity=".45">${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 80} 0v600"/>`).join('')}${Array.from({ length: 9 }, (_, i) => `<path d="M0 ${i * 75}h960"/>`).join('')}</g>
    <ellipse cx="480" cy="520" rx="370" ry="66" fill="#143f42" stroke="#3f8e8f" opacity=".72"/><ellipse cx="480" cy="510" rx="220" ry="30" fill="#5fc8c4" opacity=".1"/><path d="M100 600 390 310h180l290 290" fill="#fff" opacity=".03"/>
    <rect width="960" height="600" filter="url(#grain)" opacity=".25"/>`,
  'air-sketch': `
    <radialGradient id="studio"><stop stop-color="#19202c"/><stop offset=".55" stop-color="#090b12"/><stop offset="1" stop-color="#020307"/></radialGradient><rect width="960" height="600" fill="url(#studio)"/>
    <ellipse cx="480" cy="540" rx="390" ry="62" fill="#040509"/><g stroke="#ffffff" opacity=".035">${Array.from({ length: 20 }, (_, i) => `<path d="M${i * 52} 0v600"/>`).join('')}</g><rect width="960" height="600" filter="url(#grain)" opacity=".24"/>`,
  'gesture-battle': `
    <radialGradient id="arena" cx="50%" cy="36%"><stop stop-color="#52322a"/><stop offset=".34" stop-color="#211a1b"/><stop offset="1" stop-color="#070809"/></radialGradient><rect width="960" height="600" fill="url(#arena)"/>
    <g fill="#d49d62" opacity=".24">${Array.from({ length: 34 }, (_, i) => `<circle cx="${20 + i * 29}" cy="${160 + (i % 4) * 23}" r="${4 + (i % 3) * 2}"/>`).join('')}</g><path d="M0 390q480-90 960 0v210H0z" fill="#111315"/><ellipse cx="480" cy="515" rx="340" ry="70" fill="#2e2020" stroke="#845640"/><ellipse cx="480" cy="245" rx="300" ry="190" fill="url(#shine)" opacity=".09"/><rect width="960" height="600" filter="url(#grain)" opacity=".36"/>`,
  'object-hunt': `
    <linearGradient id="scan" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#061315"/><stop offset="1" stop-color="#020607"/></linearGradient><rect width="960" height="600" fill="url(#scan)"/><g stroke="#2dd4bf" opacity=".11">${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 80} 0v600"/>`).join('')}${Array.from({ length: 9 }, (_, i) => `<path d="M0 ${i * 75}h960"/>`).join('')}</g><ellipse cx="480" cy="300" rx="380" ry="245" fill="none" stroke="#2dd4bf" opacity=".14"/><rect width="960" height="600" filter="url(#grain)" opacity=".2"/>`,
  'blink-battle': `
    <radialGradient id="bio"><stop stop-color="#213447"/><stop offset=".5" stop-color="#0b141e"/><stop offset="1" stop-color="#030507"/></radialGradient><rect width="960" height="600" fill="url(#bio)"/><g stroke="#8fb3c8" opacity=".08">${Array.from({ length: 20 }, (_, i) => `<path d="M0 ${20 + i * 30}h960"/>`).join('')}</g><circle cx="480" cy="300" r="218" fill="none" stroke="#6a8fa5" opacity=".18"/><circle cx="480" cy="300" r="180" fill="none" stroke="#6a8fa5" opacity=".12" stroke-dasharray="4 12"/><rect width="960" height="600" filter="url(#grain)" opacity=".24"/>`,
};

const fruitAtlas = `
  <rect width="1024" height="512" fill="none"/>
  <defs>
    <radialGradient id="apple"><stop stop-color="#ff8c77"/><stop offset=".48" stop-color="#c9382c"/><stop offset="1" stop-color="#591512"/></radialGradient>
    <radialGradient id="orange"><stop stop-color="#ffd06a"/><stop offset=".52" stop-color="#f07818"/><stop offset="1" stop-color="#8a300c"/></radialGradient>
    <radialGradient id="melon"><stop stop-color="#7ecb56"/><stop offset=".7" stop-color="#1e7035"/><stop offset="1" stop-color="#0d311a"/></radialGradient>
    <linearGradient id="pine" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f8d35d"/><stop offset="1" stop-color="#a46716"/></linearGradient>
  </defs>
  <g transform="translate(128 128)"><ellipse cy="72" rx="82" ry="18" fill="#000" opacity=".3"/><path d="M-7-69q-8-28 13-42" stroke="#633e22" stroke-width="12"/><path d="M4-84q34-30 61-6-30 27-61 6" fill="#4d8d3e"/><circle r="76" fill="url(#apple)"/><ellipse cx="-25" cy="-29" rx="18" ry="30" fill="#fff" opacity=".18"/><circle r="76" fill="url(#shine)" opacity=".32"/></g>
  <g transform="translate(384 128)"><ellipse cy="72" rx="82" ry="18" fill="#000" opacity=".3"/><circle r="76" fill="url(#orange)"/><g fill="#7d3d13" opacity=".34">${Array.from({ length: 28 }, (_, i) => `<circle cx="${Math.cos(i * 2.1) * (18 + (i % 5) * 11)}" cy="${Math.sin(i * 2.1) * (18 + (i % 5) * 11)}" r="2"/>`).join('')}</g><circle r="76" fill="url(#shine)" opacity=".28"/></g>
  <g transform="translate(640 128)"><ellipse cy="72" rx="92" ry="18" fill="#000" opacity=".3"/><ellipse rx="88" ry="70" fill="url(#melon)"/><path d="M-64-40q50 35 128 0M-79 0q70 35 158 0M-64 40q60 28 128 0" fill="none" stroke="#a7cf64" stroke-width="7" opacity=".55"/><ellipse rx="88" ry="70" fill="url(#shine)" opacity=".2"/></g>
  <g transform="translate(896 128)"><ellipse cy="70" rx="72" ry="16" fill="#000" opacity=".3"/><path d="M-15-46q-35-72 10-45Q5-135 18-76q42-47 25 22" fill="#3e8b45"/><path d="M0-55c62 0 70 98 0 122-70-24-62-122 0-122z" fill="#c72e32"/><g fill="#f8d06b">${Array.from({ length: 24 }, (_, i) => `<ellipse cx="${((i % 6) - 2.5) * 16}" cy="${-34 + Math.floor(i / 6) * 25}" rx="2" ry="5" transform="rotate(${(i % 3) * 20})"/>`).join('')}</g><path d="M0-55c62 0 70 98 0 122" fill="url(#shine)" opacity=".25"/></g>
  <g transform="translate(128 384)"><ellipse cy="80" rx="75" ry="16" fill="#000" opacity=".3"/><path d="M-45-58q-62-64-35-86 48 29 64 74Q-8-147 20-141q5 50-8 74 45-61 70-39-29 46-65 64" fill="#39763e"/><ellipse rx="68" ry="88" fill="url(#pine)"/><g fill="none" stroke="#76501a" stroke-width="4" opacity=".7">${Array.from({ length: 7 }, (_, i) => `<path d="M-58 ${-60 + i * 20} 58 ${-25 + i * 20}M58 ${-60 + i * 20}-58 ${-25 + i * 20}"/>`).join('')}</g><ellipse rx="68" ry="88" fill="url(#shine)" opacity=".2"/></g>
  <g transform="translate(384 384)"><ellipse cy="68" rx="82" ry="16" fill="#000" opacity=".4"/><circle r="72" fill="#11171a" stroke="url(#steel)" stroke-width="10"/><path d="M24-62q25-34 60-20" fill="none" stroke="#8e6840" stroke-width="11"/><path d="M82-82l19-17" stroke="#f0bd60" stroke-width="8" filter="url(#glow)"/><g stroke="#808b90" opacity=".32"><path d="M-38-35 44 38M-50 2 8 61"/></g><circle cx="-22" cy="-28" r="18" fill="#fff" opacity=".1"/></g>
  <g transform="translate(640 384)"><path d="M-90 45A95 95 0 0 1 88-20L-2 7z" fill="#206f32"/><path d="M-81 39A82 82 0 0 1 74-17L-2 7z" fill="#ef4f4f"/><path d="M-68 33A68 68 0 0 1 61-12L-2 7z" fill="#ff6a63"/><g fill="#261512">${Array.from({ length: 12 }, (_, i) => `<ellipse cx="${-45 + (i % 6) * 18}" cy="${20 - Math.floor(i / 6) * 22}" rx="2" ry="5" transform="rotate(${i * 13})"/>`).join('')}</g><path d="M-2 7 88-20" stroke="#d5f0b1" stroke-width="5"/></g>
  <g transform="translate(896 384)"><path d="M-80 40A82 82 0 0 1 80 40L0 0z" fill="#f08a1d"/><path d="M-67 33A69 69 0 0 1 67 33L0 0z" fill="#ffd177"/><g stroke="#e19b3f" stroke-width="2">${Array.from({ length: 8 }, (_, i) => `<path d="M0 0 ${Math.cos((i * Math.PI) / 8) * 65} ${Math.sin((i * Math.PI) / 8) * 65}"/>`).join('')}</g><path d="M-80 40H80" stroke="#fff3ca" stroke-width="5"/></g>`;

const carAtlas = `
  <rect width="1024" height="512" fill="none"/>
  ${[
    ['#9a1e24', '#42090c'],
    ['#c7cdd0', '#4d5559'],
    ['#253b5e', '#0c162a'],
    ['#c79a24', '#6a4509'],
    ['#2b2d30', '#08090a'],
    ['#7b2222', '#2d0708'],
  ]
    .map(
      (
        [body, dark],
        i,
      ) => `<g transform="translate(${128 + (i % 4) * 256} ${128 + Math.floor(i / 4) * 256})">
      <ellipse cy="82" rx="82" ry="20" fill="#000" opacity=".48"/>
      <path d="M-70 54-61-28-32-75 34-75 64-27 72 54 50 76-50 76z" fill="${body}" stroke="${dark}" stroke-width="6"/>
      <path d="M-42-23-25-61h50l42 38z" fill="url(#glass)" stroke="#0d151a" stroke-width="5"/>
      <path d="M-52 3h104M-58 48h116" stroke="${dark}" stroke-width="4" opacity=".8"/>
      <rect x="-57" y="30" width="22" height="13" rx="4" fill="#ff433e" filter="url(#glow)"/><rect x="35" y="30" width="22" height="13" rx="4" fill="#ff433e" filter="url(#glow)"/>
      <rect x="-46" y="66" width="28" height="12" rx="4" fill="#050607"/><rect x="18" y="66" width="28" height="12" rx="4" fill="#050607"/>
      <path d="M-50-10q50 20 100 0" stroke="#fff" stroke-width="3" opacity=".25" fill="none"/>
    </g>`,
    )
    .join('')}`;

const spaceAtlas = `
  <rect width="1024" height="512" fill="none"/>
  <g transform="translate(128 128)"><ellipse cy="70" rx="82" ry="20" fill="#000" opacity=".35"/><path d="M0-95 50 30 88 70 18 55 0 86-18 55-88 70-50 30z" fill="url(#steel)" stroke="#b9d3dc" stroke-width="4"/><path d="M0-65 23 20H-23z" fill="url(#glass)"/><path d="M-23 63-10 105 0 72 10 105 23 63" fill="#55d9ff" filter="url(#glow)"/></g>
  <g transform="translate(384 128)"><path d="M-86-12-48-62 45-55 88-4 50 55-48 59z" fill="#7b312c" stroke="url(#steel)" stroke-width="8"/><path d="M-40-25h80l-18 44h-44z" fill="url(#glass)"/><circle cx="-62" cy="4" r="11" fill="#ff875e" filter="url(#glow)"/><circle cx="62" cy="4" r="11" fill="#ff875e" filter="url(#glow)"/></g>
  <g transform="translate(640 128)"><path d="M0-88 35-35 91-8 46 24 58 76 0 45-58 76-46 24-91-8-35-35z" fill="#4a5962" stroke="#b3c0c5" stroke-width="5"/><circle r="28" fill="#cf5b32"/><circle r="11" fill="#ffd58b" filter="url(#glow)"/></g>
  <g transform="translate(896 128)"><ellipse cy="60" rx="105" ry="20" fill="#000" opacity=".4"/><path d="M-112 35-78-57-22-87 25-87 82-52 112 35 58 72-58 72z" fill="#454b50" stroke="url(#steel)" stroke-width="9"/><path d="M-57-29h114L34 20h-68z" fill="url(#glass)"/><g fill="#ff6f51" filter="url(#glow)"><circle cx="-78" cy="28" r="12"/><circle cx="78" cy="28" r="12"/></g></g>
  <g transform="translate(128 384)"><path d="M-78-22-50-65 5-83 59-52 83-2 56 58 2 83-55 60-88 14z" fill="#4d4845" stroke="#837c76" stroke-width="5"/><g fill="#1f1c1a" opacity=".65"><circle cx="-28" cy="-25" r="17"/><circle cx="35" cy="18" r="22"/><circle cx="5" cy="55" r="12"/></g><path d="M-65-12q60-60 122-22" stroke="#c5bbb0" stroke-width="5" opacity=".25" fill="none"/></g>
  <g transform="translate(384 384)"><circle r="68" fill="#19384b" opacity=".7"/><circle r="58" fill="none" stroke="#5ee7ff" stroke-width="7" filter="url(#glow)"/><path d="M0-42 35-20 28 30 0 49-28 30-35-20z" fill="#7ce6ff" opacity=".55" stroke="#d4f8ff" stroke-width="3"/></g>`;

const simpleAtlases = {
  'face-fly': `<rect width="768" height="256" fill="none"/>${[-1, 0, 1]
    .map(
      (wing, i) =>
        `<g transform="translate(${128 + i * 256} 128)"><ellipse cy="66" rx="92" ry="16" fill="#000" opacity=".3"/><path d="M-15-10q${-90 + wing * 10}-${50 - wing * 18} -120 ${wing * 20} 68 22 120 20 62-12 60-45z" fill="#4a3425" stroke="#a98963" stroke-width="5"/><path d="M25-22q45-28 78 3L43 7z" fill="#8f6b42"/><path d="M96-12l28 12-31 12" fill="#d7b25f"/><circle cx="82" cy="-10" r="5" fill="#f5df9c"/><path d="M-12-2q40 32 80 8" fill="none" stroke="#dbc3a2" stroke-width="4" opacity=".5"/></g>`,
    )
    .join('')}`,
  'air-box': `<rect width="768" height="256" fill="none"/><g transform="translate(128 128)"><ellipse cy="74" rx="74" ry="15" fill="#000" opacity=".4"/><path d="M-55 30q-36-24-20-75 16-51 66-55 54 8 68 55 10 36-13 64L18 74h-58z" fill="#8f221c" stroke="#3d0b09" stroke-width="8"/><path d="M-49-45q38-41 78 1" stroke="#e75a49" stroke-width="13" opacity=".55" fill="none"/><path d="M-38 50h61" stroke="#d9b079" stroke-width="8"/></g><g transform="translate(384 128)"><ellipse cy="72" rx="75" ry="16" fill="#000" opacity=".35"/><circle r="72" fill="#14191c" stroke="#6f7477" stroke-width="8"/><circle r="52" fill="#a32b22"/><circle r="29" fill="#e8b943"/><circle r="10" fill="#f6e0a1"/></g><g transform="translate(640 128)"><ellipse cy="72" rx="78" ry="17" fill="#000" opacity=".4"/><path d="M-48-79h96l25 32v115H-73V-47z" fill="#4d2520" stroke="#b68a60" stroke-width="8"/><path d="M-44-48h88v83h-88z" fill="#7d2a22"/><path d="M-30-30h60M-30-10h60M-30 10h60" stroke="#c24b3b" stroke-width="4"/></g>`,
};

const written = [];
void fruitAtlas;
void carAtlas;
void spaceAtlas;
void simpleAtlases;
const sourcedBackgrounds = new Set([
  'air-slice',
  'head-runner',
  'face-fly',
  'air-box',
  'pose-rush',
  'gesture-battle',
]);
for (const [game, body] of Object.entries(backgrounds))
  if (!sourcedBackgrounds.has(game)) written.push(await render(game, 'background', 960, 600, body));
for (const [game, source, left, top, width, height] of [
  ['air-slice', 'flagship-background-atlas.png', 0, 0, 887, 887],
  ['head-runner', 'flagship-background-atlas.png', 887, 0, 887, 887],
  ['face-fly', 'environment-atlas.png', 0, 0, 887, 443],
  ['air-box', 'environment-atlas.png', 887, 0, 887, 443],
  ['pose-rush', 'environment-atlas.png', 0, 443, 887, 444],
  ['gesture-battle', 'environment-atlas.png', 887, 443, 887, 444],
])
  written.push(await renderBackgroundSource(game, source, left, top, width, height));
written.push(await renderSource('air-slice', 'air-slice-atlas.png'));
written.push(await renderSource('head-runner', 'head-runner-atlas.png'));
written.push(await renderSource('finger-shot', 'finger-shot-atlas.png'));
for (const [game, source, width, height, removeWhite] of [
  ['face-fly', 'face-fly-atlas.png', 2048, 1024, true],
  ['air-box', 'air-box-atlas.png', 2048, 1024],
  ['pose-rush', 'pose-rush-atlas.png', 2048, 1536],
  ['gesture-battle', 'gesture-battle-atlas.png', 2048, 1024],
  ['object-hunt', 'object-hunt-atlas.png', 2048, 1024],
])
  written.push(await renderSource(game, source, width, height, removeWhite));

const manifest = {
  generatedAt: new Date().toISOString(),
  license: 'Original MotionArcade procedural artwork; no external source or attribution required.',
  files: written.map((file) => path.relative(path.resolve('public'), file).replaceAll('\\', '/')),
};
await writeFile(path.join(root, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Generated ${written.length} original game-art assets.`);
