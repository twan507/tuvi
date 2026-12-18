#!/usr/bin/env node
/**
 * Script tải trọn bộ kho dữ liệu Tử Vi `final-edition` (~38,58 GB, 60 tệp Hoa Giáp + lịch)
 * ra thư mục ngoài Git (mặc định: `../tuvi-dataset`).
 *
 * Hỗ trợ tải tiếp (resume/skip theo SHA-256), ghi nguyên tử `.part`, và dựng sẵn
 * `calendar-1800-2099.json` để tra cứu tức thì.
 *
 * Cách chạy:
 *   node local-agent/scripts/download-full-dataset.mjs
 *   node local-agent/scripts/download-full-dataset.mjs --dir E:\ai-build\tuvi\tuvi-dataset --concurrency 2
 *   node local-agent/scripts/download-full-dataset.mjs --only-index
 *   node local-agent/scripts/download-full-dataset.mjs --shard 1
 */
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import zlib from 'node:zlib';

const RELEASE_BASE =
  'https://github.com/Renhuai123/ziwei-doushu/releases/download/final-edition';
const INDEX_FILE = 'solar-to-universal-bc4713-ad2099.jsonl.zst';

function parseArgs(argv) {
  let dir = process.env.LOCAL_DATASET_DIR?.trim()
    ? path.resolve(process.env.LOCAL_DATASET_DIR.trim())
    : path.resolve(process.cwd(), '..', 'tuvi-dataset');
  let concurrency = 2;
  let onlyIndex = false;
  let shard = null;

  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--dir' && argv[i + 1]) {
      dir = path.resolve(argv[++i]);
    } else if (a === '--concurrency' && argv[i + 1]) {
      const n = Number(argv[++i]);
      if (Number.isInteger(n) && n >= 1 && n <= 4) concurrency = n;
    } else if (a === '--only-index') {
      onlyIndex = true;
    } else if (a === '--shard' && argv[i + 1]) {
      shard = Number(argv[++i]);
    } else if (a === '--help' || a === '-h') {
      console.log(
        [
          'Tải trọn bộ kho Tử Vi final-edition (~38,58 GB):',
          '  node local-agent/scripts/download-full-dataset.mjs [tùy chọn]',
          '',
          'Tùy chọn:',
          '  --dir <đường dẫn>       Thư mục lưu kho (mặc định: ../tuvi-dataset)',
          '  --concurrency <1..4>    Số tệp tải song song (mặc định: 2)',
          '  --only-index            Chỉ tải MANIFEST, SHA256SUMS và bảng lịch',
          '  --shard <0..59>         Chỉ tải 1 tệp Hoa Giáp cụ thể',
        ].join('\n'),
      );
      process.exit(0);
    }
  }

  return { dir, concurrency, onlyIndex, shard };
}

async function sha256File(filePath) {
  const hash = createHash('sha256');
  const rs = createReadStream(filePath);
  for await (const chunk of rs) {
    hash.update(chunk);
  }
  return hash.digest('hex');
}

function formatMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function downloadFileWithRetry(fileName, destDir, expectedHash, label, retries = 3) {
  const dest = path.join(destDir, fileName);
  if (existsSync(dest)) {
    if (!expectedHash) {
      return { status: 'skipped', path: dest };
    }
    const existingHash = await sha256File(dest);
    if (existingHash === expectedHash) {
      return { status: 'skipped', path: dest };
    }
    console.warn(`[Cảnh báo] ${fileName} có checksum không khớp (${existingHash.slice(0, 12)}), sẽ tải lại.`);
    await rm(dest, { force: true });
  }

  await mkdir(path.dirname(dest), { recursive: true });
  const url = `${RELEASE_BASE}/${fileName}`;

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    const part = `${dest}.part`;
    try {
      const res = await fetch(url);
      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }
      const total = Number(res.headers.get('content-length') || 0);
      const hash = createHash('sha256');
      let done = 0;
      let lastLogAt = 0;
      const body = Readable.fromWeb(res.body);
      body.on('data', chunk => {
        hash.update(chunk);
        done += chunk.length;
        const now = Date.now();
        if (now - lastLogAt >= 5000) {
          lastLogAt = now;
          const pct = total ? ` (${Math.round((done / total) * 100)}%)` : '';
          console.log(`  [${label}] ${fileName}: ${formatMb(done)}${total ? ` / ${formatMb(total)}` : ''}${pct}`);
        }
      });

      await pipeline(body, createWriteStream(part));
      const actual = hash.digest('hex');
      if (expectedHash && actual !== expectedHash) {
        await rm(part, { force: true });
        throw new Error(`Checksum mismatch (expected ${expectedHash.slice(0, 12)}, got ${actual.slice(0, 12)})`);
      }
      await rename(part, dest);
      const st = await stat(dest);
      console.log(`✓ [${label}] Hoàn tất ${fileName} (${formatMb(st.size)})`);
      return { status: 'downloaded', path: dest };
    } catch (err) {
      await rm(part, { force: true }).catch(() => {});
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt < retries) {
        console.warn(`! [${label}] Lỗi tải ${fileName} (lần ${attempt}/${retries}): ${msg} — thử lại sau 3s...`);
        await new Promise(r => setTimeout(r, 3000));
      } else {
        throw new Error(`Không thể tải ${fileName} sau ${retries} lần thử: ${msg}`);
      }
    }
  }
  return { status: 'failed', path: dest };
}

async function ensureCalendarCache(destDir) {
  const indexPath = path.join(destDir, INDEX_FILE);
  const cachePath = path.join(destDir, 'calendar-1800-2099.json');
  if (existsSync(cachePath)) {
    console.log('✓ Đã có sẵn calendar-1800-2099.json');
    return;
  }
  if (!existsSync(indexPath)) {
    throw new Error(`Thiếu tệp chỉ mục ${INDEX_FILE}`);
  }
  if (typeof zlib.createZstdDecompress !== 'function') {
    throw new Error('Cần Node.js >= 22.15 để giải nén zstd dựng cache lịch.');
  }

  console.log('Đang dựng cache lịch 1800–2099 (calendar-1800-2099.json)...');
  const zs = zlib.createZstdDecompress({
    params: { [zlib.constants.ZSTD_d_windowLogMax]: 27 },
  });
  const rl = readline.createInterface({
    input: createReadStream(indexPath).pipe(zs),
    crlfDelay: Infinity,
  });
  const map = {};
  for await (const line of rl) {
    if (!line.startsWith('{"s":"1') && !line.startsWith('{"s":"2')) continue;
    const row = JSON.parse(line);
    const year = Number(row.s.slice(0, 4));
    if (year < 1800) continue;
    map[row.s] = { k: row.k, jz: row.jz, lm: row.lm, ld: row.ld, leap: row.leap };
  }
  const tmp = `${cachePath}.tmp`;
  await writeFile(tmp, JSON.stringify(map));
  await rename(tmp, cachePath);
  console.log(`✓ Đã tạo calendar-1800-2099.json (${Object.keys(map).length} ngày)`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  await mkdir(opts.dir, { recursive: true });
  console.log(`Kho dữ liệu đích: ${opts.dir}`);

  await downloadFileWithRetry('SHA256SUMS.txt', opts.dir, null, 'index');
  const sumsText = await readFile(path.join(opts.dir, 'SHA256SUMS.txt'), 'utf8');
  const shaMap = new Map(
    sumsText
      .split('\n')
      .map(l => l.trim().split(/\s+\*?/))
      .filter(p => p.length >= 2)
      .map(([h, f]) => [f, h]),
  );

  await downloadFileWithRetry('MANIFEST.json', opts.dir, shaMap.get('MANIFEST.json'), 'index');
  await downloadFileWithRetry(INDEX_FILE, opts.dir, shaMap.get(INDEX_FILE), 'index');
  await ensureCalendarCache(opts.dir);

  if (opts.onlyIndex) {
    console.log('Hoàn tất tải chỉ mục (--only-index).');
    return;
  }

  const manifest = JSON.parse(await readFile(path.join(opts.dir, 'MANIFEST.json'), 'utf8'));
  let shards = manifest.shards || [];
  if (opts.shard !== null) {
    shards = shards.filter(s => s.jz === opts.shard);
    if (shards.length === 0) {
      throw new Error(`Không tìm thấy shard Hoa Giáp số ${opts.shard}`);
    }
  }

  const totalBytes = shards.reduce((acc, s) => acc + (s.zstBytes || 0), 0);
  console.log(
    `Bắt đầu kiểm tra & tải ${shards.length} tệp Hoa Giáp (~${(totalBytes / (1024 ** 3)).toFixed(2)} GB), song song ${opts.concurrency} luồng...`,
  );

  let nextIdx = 0;
  let skipped = 0;
  let downloaded = 0;
  const errors = [];

  async function worker() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= shards.length) break;
      const s = shards[idx];
      const label = `${String(idx + 1).padStart(2, '0')}/${shards.length} · ${s.jzName}`;
      try {
        const res = await downloadFileWithRetry(s.file, opts.dir, shaMap.get(s.file), label);
        if (res.status === 'skipped') {
          skipped += 1;
          console.log(`= [${label}] Đã có sẵn & khớp SHA-256: ${s.file}`);
        } else {
          downloaded += 1;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push({ file: s.file, error: msg });
        console.error(`✗ [${label}] Thất bại: ${msg}`);
      }
    }
  }

  await Promise.all(Array.from({ length: opts.concurrency }, () => worker()));

  console.log('\n=== TỔNG KẾT ===');
  console.log(`Đã tải mới: ${downloaded} | Đã có sẵn hợp lệ: ${skipped} | Lỗi: ${errors.length}`);
  if (errors.length > 0) {
    console.error('Chạy lại lệnh trên để tải tiếp các tệp lỗi:', errors.map(e => e.file).join(', '));
    process.exitCode = 1;
  }
}

main().catch(err => {
  console.error('Lỗi nghiêm trọng:', err);
  process.exit(1);
});
