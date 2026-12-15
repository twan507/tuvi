/**
 * Local-only addition: download release assets once, verified against SHA256SUMS.txt.
 */
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { DATA_DIR, RELEASE_BASE } from './paths';

let sumsCache: Map<string, string> | null = null;

async function expectedSha256(file: string): Promise<string | undefined> {
  if (!sumsCache) {
    const sumsPath = path.join(DATA_DIR, 'SHA256SUMS.txt');
    if (!existsSync(sumsPath)) await downloadRaw('SHA256SUMS.txt', sumsPath);
    const text = await readFile(sumsPath, 'utf8');
    sumsCache = new Map(
      text.split('\n').map(l => l.trim().split(/\s+\*?/)).filter(p => p.length >= 2).map(([h, f]) => [f, h]),
    );
  }
  return sumsCache.get(file);
}

async function downloadRaw(file: string, dest: string, onProgress?: (done: number, total: number) => void) {
  await mkdir(path.dirname(dest), { recursive: true });
  const res = await fetch(`${RELEASE_BASE}/${file}`);
  if (!res.ok || !res.body) throw new Error(`Download failed for ${file}: HTTP ${res.status}`);
  const total = Number(res.headers.get('content-length') || 0);
  const hash = createHash('sha256');
  let done = 0;
  let lastReport = 0;
  const body = Readable.fromWeb(res.body as import('node:stream/web').ReadableStream<Uint8Array>);
  body.on('data', (c: Buffer) => {
    hash.update(c);
    done += c.length;
    if (onProgress && done - lastReport > 32 * 1024 * 1024) {
      lastReport = done;
      onProgress(done, total);
    }
  });
  const part = `${dest}.part`;
  await pipeline(body, createWriteStream(part));
  await rename(part, dest);
  return hash.digest('hex');
}

/** Returns the local path of a release asset, downloading it if missing. */
export async function ensureAsset(
  file: string,
  onProgress?: (done: number, total: number) => void,
): Promise<string> {
  const dest = path.join(DATA_DIR, file);
  if (existsSync(dest)) return dest;
  const actual = await downloadRaw(file, dest, onProgress);
  const expected = await expectedSha256(file);
  if (expected && expected !== actual) {
    await rm(dest, { force: true });
    throw new Error(`Checksum mismatch for ${file}`);
  }
  return dest;
}
