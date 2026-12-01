import { mkdir, writeFile, copyFile, readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
// Versioned official Google artifacts, checked against hashes recorded at implementation.
const pinned = JSON.parse(await readFile(new URL('model-manifest.json', import.meta.url), 'utf8'));
const installed = JSON.parse(
  await readFile(new URL('node_modules/@mediapipe/tasks-vision/package.json', root), 'utf8'),
);
if (pinned.package !== `@mediapipe/tasks-vision@${installed.version}`)
  throw new Error('MediaPipe package and asset manifest versions do not match.');
await mkdir(new URL('public/models/', root), { recursive: true });
await mkdir(new URL('public/wasm/', root), { recursive: true });
const manifest = { package: '@mediapipe/tasks-vision@0.10.32', files: {} };
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
for (const [file, expected] of Object.entries(pinned.files)) {
  const url = expected.source;
  const destination = new URL(`public/models/${file}`, root);
  let bytes;
  try {
    bytes = await readFile(destination);
  } catch {
    /* Cache miss. Download below. */
  }
  if (!bytes || digest(bytes) !== expected.sha256) {
    const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
    if (!response.ok) throw new Error(`${response.status}: ${url}`);
    bytes = Buffer.from(await response.arrayBuffer());
    if (digest(bytes) !== expected.sha256)
      throw new Error(`Checksum mismatch for ${file}; refusing changed or corrupted model.`);
    await writeFile(destination, bytes);
  }
  if (bytes.length !== expected.bytes) throw new Error(`Invalid model size: ${file}`);
  manifest.files[file] = {
    source: url,
    bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
  console.log(`${file}: ${bytes.length} bytes and SHA-256 verified`);
}
for (const file of await readdir(new URL('node_modules/@mediapipe/tasks-vision/wasm/', root)))
  if (/\.(wasm|js)$/.test(file))
    await copyFile(
      new URL(`node_modules/@mediapipe/tasks-vision/wasm/${file}`, root),
      new URL(`public/wasm/${file}`, root),
    );
await writeFile(
  new URL('public/models/manifest.json', root),
  JSON.stringify(manifest, null, 2) + '\n',
);
console.log('Models and matching WASM copied. Runtime assets are self-hosted.');
