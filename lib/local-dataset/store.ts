/**
 * Local-only addition: on-demand chart store.
 *
 * The first lookup in a sixty-cycle year downloads that year's shard (~650 MB), then
 * splits it into one small zstd file per chart under `charts/<jz>/`. The request is
 * answered as soon as its own chart appears; splitting continues in the background.
 * After a full split the shard is deleted, since the per-chart files hold the same data.
 */
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import { ensureAsset } from './download';
import { CHARTS_DIR, DATA_DIR, zstdCompress, zstdDecompress, zstdDecompressStream } from './paths';

type Status = (msg: string) => void;
type Waiter = { resolve: (line: string | null) => void; reject: (e: unknown) => void };

interface Job {
  waiters: Map<string, Waiter[]>;
  listeners: Set<Status>;
}

const g = globalThis as { __localDatasetJobs?: Map<number, Job> };
const jobs = (g.__localDatasetJobs ??= new Map());

const pad2 = (n: number) => String(n).padStart(2, '0');
const chartDir = (jz: number) => path.join(CHARTS_DIR, pad2(jz));
const chartFile = (jz: number, key: string) => path.join(chartDir(jz), `${key}.json.zst`);
const doneMarker = (jz: number) => path.join(chartDir(jz), '.complete');

interface ManifestShard { jz: number; jzName: string; file: string; zstBytes: number }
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

/** Whether a sixty-cycle year is already fully available offline. */
export function isYearReady(jz: number): boolean {
  return existsSync(doneMarker(jz));
}

async function runJob(jz: number, job: Job) {
  const say = (m: string) => job.listeners.forEach(l => l(m));
  const info = await shardInfo(jz);
  const mb = Math.round(info.zstBytes / 1e6);
  const shardPath = path.join(DATA_DIR, info.file);
  if (!existsSync(shardPath)) {
    say(`Đang tải dữ liệu năm ${info.jzName} (${mb} MB). Lần đầu tra năm này sẽ mất vài phút…`);
    await ensureAsset(info.file, (done, total) => {
      if (total) say(`Đã tải ${Math.round((done / total) * 100)}%…`);
    });
  }
  say(`Đang giải nén và tìm lá số trong dữ liệu năm ${info.jzName}…`);

  await mkdir(chartDir(jz), { recursive: true });
  const rl = readline.createInterface({
    input: createReadStream(shardPath).pipe(zstdDecompressStream()),
    crlfDelay: Infinity,
  });
  for await (const line of rl) {
    const m = line.slice(0, 80).match(/"k":"([^"]+)"/);
    if (!m) continue;
    const key = m[1];
    const dest = chartFile(jz, key);
    if (!existsSync(dest)) {
      await writeFile(`${dest}.tmp`, zstdCompress(Buffer.from(line, 'utf8')));
      await rename(`${dest}.tmp`, dest);
    }
    const ws = job.waiters.get(key);
    if (ws) {
      job.waiters.delete(key);
      ws.forEach(w => w.resolve(line));
    }
  }
  await writeFile(doneMarker(jz), new Date().toISOString());
  await rm(shardPath, { force: true });
}

function startJob(jz: number): Job {
  const job: Job = { waiters: new Map(), listeners: new Set() };
  jobs.set(jz, job);
  runJob(jz, job)
    .then(() => {
      job.waiters.forEach(ws => ws.forEach(w => w.resolve(null)));
    })
    .catch(e => {
      job.waiters.forEach(ws => ws.forEach(w => w.reject(e)));
    })
    .finally(() => jobs.delete(jz));
  return job;
}

/** Raw JSON line of one chart, or null if the key does not exist in the dataset. */
export async function getChartLine(jz: number, key: string, onStatus?: Status): Promise<string | null> {
  const file = chartFile(jz, key);
  if (existsSync(file)) return zstdDecompress(await readFile(file)).toString('utf8');
  if (isYearReady(jz)) return null;

  const job = jobs.get(jz) ?? startJob(jz);
  if (onStatus) job.listeners.add(onStatus);
  try {
    return await new Promise<string | null>((resolve, reject) => {
      const list = job.waiters.get(key) ?? [];
      list.push({ resolve, reject });
      job.waiters.set(key, list);
    });
  } finally {
    if (onStatus) job.listeners.delete(onStatus);
  }
}
