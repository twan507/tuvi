/**
 * Local-only addition (not part of upstream): paths and zstd helpers for the
 * on-demand dataset lookup. Data lives in `local-data/` (excluded from git).
 */
import path from 'node:path';
import zlib from 'node:zlib';
import type { Transform } from 'node:stream';

export const DATA_DIR = process.env.LOCAL_DATASET_DIR
  ? path.resolve(process.env.LOCAL_DATASET_DIR)
  : path.join(process.cwd(), 'local-data', 'dataset');

/** One small compressed file per chart, split from the yearly shards. */
export const CHARTS_DIR = path.join(DATA_DIR, 'charts');

export const RELEASE_BASE =
  'https://github.com/Renhuai123/ziwei-doushu/releases/download/final-edition';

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
