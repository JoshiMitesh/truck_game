import { mkdir, access } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import https from 'node:https';
import { promisify } from 'node:util';

const file = new URL('../public/kiara_9_dusk_1k.hdr', import.meta.url);
const url = 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/kiara_9_dusk_1k.hdr';
await mkdir(new URL('../public/', import.meta.url), { recursive: true });
try {
  await access(file);
  console.log('Dusk HDRI already exists:', file.pathname);
} catch {
  console.log('Downloading CC0 Poly Haven Kiara 9 Dusk HDRI (1K)...');
  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok || !response.body) throw new Error(`HDRI download failed: HTTP ${response.status}`);
  const { Readable } = await import('node:stream');
  await pipeline(Readable.fromWeb(response.body), createWriteStream(file));
  console.log('Saved:', file.pathname);
}
