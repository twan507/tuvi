/**
 * Local-only addition: Cách A on-demand chart store.
 *
 * Keeps the 60 compressed sixty-cycle `.jsonl.zst` shards intact (~38.58 GB total)
 * instead of expanding all 8,640 charts per year. On a miss, streams `zstd --long=27`,
 * inspects line prefixes on raw Buffers, caches ONLY the matched chart into
 * `charts/<jz>/<key>.json.zst`, and aborts the decompression stream immediately.
 */
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ensureAsset } from './download';
import { CHARTS_DIR, DATA_DIR, zstdCompress, zstdDecompress, zstdDecompressStream } from './paths';

type Status = (msg: string) => void;
type Waiter = { resolve: (line: string | null) => void; reject: (e: unknown) => void };

interface Job {
  waiters: Map<string, Waiter[]>;
  listeners: Set<Status>;
  stopping: boolean;
}

const g = globalThis as { __localDatasetJobs?: Map<number, Job> };
const jobs = (g.__localDatasetJobs ??= new Map());

const pad2 = (n: number) => String(n).padStart(2, '0');
const chartDir = (jz: number) => path.join(CHARTS_DIR, pad2(jz));
const chartFile = (jz: number, key: string) => path.join(chartDir(jz), `${key}.json.zst`);
const doneMarker = (jz: number) => path.join(chartDir(jz), '.complete');

export interface ManifestShard {
  jz: number;
  jzName: string;
  file: string;
  zstBytes: number;
}

let shardsCache: ManifestShard[] | null = null;

export async function shardInfo(jz: number): Promise<ManifestShard> {
  if (!shardsCache) {
    const manifest = JSON.parse(await readFile(await ensureAsset('MANIFEST.json'), 'utf8'));
    shardsCache = manifest.shards as ManifestShard[];
  }
  const s = shardsCache.find(x => x.jz === jz);
  if (!s) throw new Error(`No shard for jiazi index ${jz}`);
  return s;
}

/** Whether a sixty-cycle year was previously split into all 8,640 individual files. */
export function isYearReady(jz: number): boolean {
  return existsSync(doneMarker(jz));
}

export async function hasLocalShard(jz: number): Promise<boolean> {
  try {
    const info = await shardInfo(jz);
    return existsSync(path.join(DATA_DIR, info.file));
  } catch {
    return false;
  }
}

export function hasCachedChart(jz: number, key: string): boolean {
  return existsSync(chartFile(jz, key));
}

function extractKeyFromLineBuf(lineBuf: Buffer): string | null {
  const head = lineBuf.subarray(0, 160).toString('utf8');
  const m = head.match(/"k":"([^"]+)"/);
  return m ? m[1] : null;
}

async function persistMatchedChart(jz: number, key: string, lineBuf: Buffer): Promise<string> {
  const line = lineBuf.toString('utf8');
  const dest = chartFile(jz, key);
  if (!existsSync(dest)) {
    const tmp = `${dest}.tmp.${process.pid}.${Date.now()}`;
    await writeFile(tmp, zstdCompress(lineBuf));
    await rename(tmp, dest);
  }
  return line;
}

async function scanShardEarlyStop(
  shardPath: string,
  jz: number,
  job: Job,
): Promise<void> {
  await mkdir(chartDir(jz), { recursive: true });

  await new Promise<void>((resolve, reject) => {
    const rs = createReadStream(shardPath);
    const zs = zstdDecompressStream();
    let pendingChunks: Buffer[] = [];
    let abortedEarly = false;
    let settled = false;
    let processingQueue = Promise.resolve();

    const finishOk = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    const finishErr = (err: unknown) => {
      if (settled) return;
      if (abortedEarly) {
        settled = true;
        resolve();
        return;
      }
      settled = true;
      reject(err);
    };

    const abortStreams = () => {
      if (abortedEarly) return;
      abortedEarly = true;
      job.stopping = true;
      if (jobs.get(jz) === job) {
        jobs.delete(jz);
      }
      rs.unpipe(zs);
      rs.destroy();
      zs.destroy();
      finishOk();
    };

    const handleLineBuf = async (lineBuf: Buffer) => {
      if (abortedEarly || lineBuf.length === 0) return;
      const trimmed =
        lineBuf[lineBuf.length - 1] === 0x0d
          ? lineBuf.subarray(0, lineBuf.length - 1)
          : lineBuf;
      if (trimmed.length === 0) return;

      const key = extractKeyFromLineBuf(trimmed);
      if (!key) return;
      const waiters = job.waiters.get(key);
      if (!waiters || waiters.length === 0) return;

      const line = await persistMatchedChart(jz, key, trimmed);
      job.waiters.delete(key);
      for (const w of waiters) {
        w.resolve(line);
      }

      if (job.waiters.size === 0) {
        abortStreams();
      }
    };

    const processChunk = async (chunk: Buffer) => {
      if (abortedEarly) return;
      let start = 0;
      while (!abortedEarly) {
        const nl = chunk.indexOf(0x0a, start);
        if (nl === -1) {
          if (start < chunk.length) {
            pendingChunks.push(start === 0 ? chunk : chunk.subarray(start));
          }
          break;
        }
        const segment = chunk.subarray(start, nl);
        const lineBuf =
          pendingChunks.length > 0
            ? Buffer.concat([...pendingChunks, segment])
            : segment;
        pendingChunks = [];
        await handleLineBuf(lineBuf);
        start = nl + 1;
      }
    };

    rs.on('error', finishErr);
    zs.on('error', finishErr);

    zs.on('data', (chunk: Buffer) => {
      if (abortedEarly) return;
      zs.pause();
      processingQueue = processingQueue
        .then(() => processChunk(chunk))
        .then(() => {
          if (!abortedEarly && !settled) {
            zs.resume();
          }
        })
        .catch(err => {
          rs.destroy();
          zs.destroy();
          finishErr(err);
        });
    });

    zs.on('end', () => {
      processingQueue = processingQueue
        .then(async () => {
          if (!abortedEarly && pendingChunks.length > 0) {
            const tail = Buffer.concat(pendingChunks);
            pendingChunks = [];
            await handleLineBuf(tail);
          }
          finishOk();
        })
        .catch(finishErr);
    });

    zs.on('close', () => {
      if (abortedEarly) finishOk();
    });

    rs.pipe(zs);
  });
}

const CAN_VI: Record<string, string> = {
  甲: 'Giáp', 乙: 'Ất', 丙: 'Bính', 丁: 'Đinh', 戊: 'Mậu',
  己: 'Kỷ', 庚: 'Canh', 辛: 'Tân', 壬: 'Nhâm', 癸: 'Quý',
};
const CHI_VI: Record<string, string> = {
  子: 'Tý', 丑: 'Sửu', 寅: 'Dần', 卯: 'Mão', 辰: 'Thìn', 巳: 'Tỵ',
  午: 'Ngọ', 未: 'Mùi', 申: 'Thân', 酉: 'Dậu', 戌: 'Tuất', 亥: 'Hợi',
};
function ganZhiVi(jzName: string): string {
  const parts: string[] = [];
  for (const ch of jzName.trim()) {
    parts.push(CAN_VI[ch] ?? CHI_VI[ch] ?? ch);
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

async function runJob(jz: number, job: Job) {
  const say = (m: string) => job.listeners.forEach(l => l(m));
  const info = await shardInfo(jz);
  const jzVi = ganZhiVi(info.jzName);
  const mb = Math.round(info.zstBytes / 1e6);
  const shardPath = path.join(DATA_DIR, info.file);
  if (!existsSync(shardPath)) {
    say(`Đang tải dữ liệu năm ${jzVi} (${mb} MB). Lần đầu tra năm này sẽ mất vài phút…`);
    await ensureAsset(info.file, (done, total) => {
      if (total) say(`Đã tải ${Math.round((done / total) * 100)}%…`);
    });
  }
  say(`Đang tìm lá số trong dữ liệu năm ${jzVi}…`);
  await scanShardEarlyStop(shardPath, jz, job);
}

function startJob(jz: number): Job {
  const job: Job = { waiters: new Map(), listeners: new Set(), stopping: false };
  jobs.set(jz, job);
  runJob(jz, job)
    .then(() => {
      job.waiters.forEach(ws => ws.forEach(w => w.resolve(null)));
      job.waiters.clear();
    })
    .catch(e => {
      job.waiters.forEach(ws => ws.forEach(w => w.reject(e)));
      job.waiters.clear();
    })
    .finally(() => {
      if (jobs.get(jz) === job) {
        jobs.delete(jz);
      }
    });
  return job;
}

/** Raw JSON line of one chart, or null if the key does not exist in the dataset. */
export async function getChartLine(jz: number, key: string, onStatus?: Status): Promise<string | null> {
  const file = chartFile(jz, key);
  if (existsSync(file)) return zstdDecompress(await readFile(file)).toString('utf8');
  if (isYearReady(jz)) return null;

  let job = jobs.get(jz);
  if (!job || job.stopping) {
    job = startJob(jz);
  }
  if (onStatus) job.listeners.add(onStatus);
  try {
    return await new Promise<string | null>((resolve, reject) => {
      const list = job.waiters.get(key) ?? [];
      list.push({ resolve, reject });
      job.waiters.set(key, list);
    });
  } finally {
    job.listeners.delete(onStatus as Status);
  }
}
