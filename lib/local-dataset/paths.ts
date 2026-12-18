/**
 * Local-only addition (not part of upstream): paths and zstd helpers for the
 * on-demand dataset lookup. Supports external sibling `../tuvi-dataset` by default.
 */
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import type { Transform } from 'node:stream';

function resolveDataDir(): string {
  const fromEnv = process.env.LOCAL_DATASET_DIR?.trim();
  if (fromEnv) return path.resolve(fromEnv);

  const sibling = path.resolve(process.cwd(), '..', 'tuvi-dataset');
  if (existsSync(/*turbopackIgnore: true*/ sibling)) return sibling;

  const legacy = path.join(process.cwd(), 'local-data', 'dataset');
  if (existsSync(/*turbopackIgnore: true*/ legacy)) return legacy;

  return sibling;
}

export const DATA_DIR = resolveDataDir();

/** One small compressed file per viewed chart, cached lazily from shards. */
export const CHARTS_DIR = path.join(DATA_DIR, 'charts');

export const RELEASE_BASE =
  'https://github.com/Renhuai123/ziwei-doushu/releases/download/final-edition';

export interface DatasetStatus {
  dataDir: string;
  exists: boolean;
  hasManifest: boolean;
  hasCalendar: boolean;
  downloadedShards: number;
  totalShards: number;
  cachedCharts: number;
}

export function getDatasetStatus(): DatasetStatus {
  const exists = existsSync(/*turbopackIgnore: true*/ DATA_DIR);
  if (!exists) {
    return {
      dataDir: DATA_DIR,
      exists: false,
      hasManifest: false,
      hasCalendar: false,
      downloadedShards: 0,
      totalShards: 60,
      cachedCharts: 0,
    };
  }

  let downloadedShards = 0;
  try {
    for (const entry of readdirSync(/*turbopackIgnore: true*/ DATA_DIR)) {
      if (/^jiazi-\d{2}-.*\.jsonl\.zst$/i.test(entry)) {
        downloadedShards += 1;
      }
    }
  } catch {
    // Ignore read errors on status check
  }

  let cachedCharts = 0;
  if (existsSync(/*turbopackIgnore: true*/ CHARTS_DIR)) {
    try {
      for (const sub of readdirSync(/*turbopackIgnore: true*/ CHARTS_DIR, { withFileTypes: true })) {
        if (!sub.isDirectory()) continue;
        const subDir = path.join(/*turbopackIgnore: true*/ CHARTS_DIR, sub.name);
        for (const f of readdirSync(/*turbopackIgnore: true*/ subDir)) {
          if (f.endsWith('.json.zst')) cachedCharts += 1;
        }
      }
    } catch {
      // Ignore read errors on status check
    }
  }

  return {
    dataDir: DATA_DIR,
    exists: true,
    hasManifest: existsSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ DATA_DIR, 'MANIFEST.json')),
    hasCalendar:
      existsSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ DATA_DIR, 'calendar-1800-2099.json')) ||
      existsSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ DATA_DIR, 'solar-to-universal-bc4713-ad2099.jsonl.zst')),
    downloadedShards,
    totalShards: 60,
    cachedCharts,
  };
}

// @types/node 20 (pinned by upstream) has no zstd typings; Node >= 22.15 has the API.
interface ZstdZlib {
  createZstdDecompress(opts?: { params?: Record<number, number> }): Transform;
  zstdCompressSync(buf: Buffer, opts?: { params?: Record<number, number> }): Buffer;
  zstdDecompressSync(buf: Buffer, opts?: { params?: Record<number, number> }): Buffer;
  constants: Record<string, number>;
}
const z = zlib as unknown as ZstdZlib;

function requireZstd() {
  if (typeof z.createZstdDecompress !== 'function') {
    throw new Error('Node.js >= 22.15 is required for built-in zstd support');
  }
}

/** Release files are compressed with `--long=27`, so allow a 128 MB window. */
export function zstdDecompressStream(): Transform {
  requireZstd();
  return z.createZstdDecompress({ params: { [z.constants.ZSTD_d_windowLogMax]: 27 } });
}

export function zstdCompress(buf: Buffer): Buffer {
  requireZstd();
  return z.zstdCompressSync(buf, { params: { [z.constants.ZSTD_c_compressionLevel]: 6 } });
}

export function zstdDecompress(buf: Buffer): Buffer {
  requireZstd();
  return z.zstdDecompressSync(buf);
}
