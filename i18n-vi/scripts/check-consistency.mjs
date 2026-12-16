import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

const tsvRaw = readFileSync(resolve(rootDir, 'thuat-ngu.tsv'), 'utf8');
const dictFiles = [
  'tu-dien/cau.ts',
  'tu-dien/mau.ts',
  'tu-dien/sao.ts',
  'tu-dien/cach-cuc.ts',
  'tu-dien/dia-danh.ts',
  'tu-dien/trang-chu.ts',
  'tu-dien/trang-khac.ts',
].filter((rel) => existsSync(resolve(rootDir, rel)));

const NEW_STYLE_TONES = /(?<!\p{L})(Hoá|Hoả|Thuỷ|Hỉ|Kị|Quí|hoá|hoả|thuỷ|hỉ|kị|quí)(?!\p{L})/gu;

// 1. Kiểm tra dấu kiểu cũ trên TSV và tất cả từ điển
let hasError = false;
for (const rel of ['thuat-ngu.tsv', ...dictFiles]) {
  const content = readFileSync(resolve(rootDir, rel), 'utf8');
  const lines = content.split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (rel === 'thuat-ngu.tsv' && idx === 0) return;
    const targetText = rel === 'thuat-ngu.tsv' ? line.split('\t').slice(0, 2).join('\t') : line;
    const matches = targetText.match(NEW_STYLE_TONES);
    if (matches) {
      console.error(`[LỖI DẤU KIỂU MỚI] ${rel}:${idx + 1}: ${matches.join(', ')} -> ${line.trim()}`);
      hasError = true;
    }
  });
}

// 2. Phân tích thuat-ngu.tsv
const tsvLines = tsvRaw.split(/\r?\n/).filter((l) => l.trim().length > 0).slice(1);
const terms = new Map();
for (const l of tsvLines) {
  const [zh, vi, nhom, nguon] = l.split('\t');
  if (!terms.has(zh)) terms.set(zh, []);
  terms.get(zh).push({ vi, nhom, nguon });
}

// Kiểm tra không dính lỗi iztro
const FORBIDDEN_IZTRO = [
  ['陷', 'Hạn'],
  ['子女', 'Tử Nữ'],
  ['童限', 'đứa trẻ Hạn'],
  ['流时', 'Lưu Thì'],
  ['杀破狼', 'Sát Phá Lang'],
];
for (const rel of dictFiles) {
  const content = readFileSync(resolve(rootDir, rel), 'utf8');
  for (const [zh, badVi] of FORBIDDEN_IZTRO) {
    if (rel === 'tu-dien/cau.ts' || rel === 'tu-dien/sao.ts' || rel === 'tu-dien/cach-cuc.ts') {
      if (content.includes(`'${badVi}'`)) {
        console.error(`[LỖI IZTRO] ${rel} chứa bản dịch sai "${badVi}" cho "${zh}"`);
        hasError = true;
      }
    }
  }
}
for (const [zh, badVi] of FORBIDDEN_IZTRO) {
  const entries = terms.get(zh) ?? [];
  for (const e of entries) {
    if (e.vi === badVi) {
      console.error(`[LỖI IZTRO] thuat-ngu.tsv: ${zh} vẫn đang dịch thành "${badVi}"`);
      hasError = true;
    }
  }
}

// 3. Đối chiếu mọi cặp 'zh': 'vi' trong các từ điển câu với thuat-ngu.tsv và kiểm tra trùng khóa khác nghĩa
const cauPairs = [];
const keyRegistry = new Map();
const pairRe = /'([^'\n]+)':\s*(?:\r?\n\s*)?'([^'\n]+)'/g;
for (const rel of dictFiles) {
  if (!rel.startsWith('tu-dien/') || rel === 'tu-dien/mau.ts') continue;
  const content = readFileSync(resolve(rootDir, rel), 'utf8');
  for (const m of content.matchAll(pairRe)) {
    const zh = m[1];
    const vi = m[2];
    cauPairs.push([zh, vi, rel]);
    if (keyRegistry.has(zh) && keyRegistry.get(zh).vi !== vi) {
      console.warn(`[TRÙNG KHÓA KHÁC NGHĨA] "${zh}": ${keyRegistry.get(zh).rel}="${keyRegistry.get(zh).vi}" vs ${rel}="${vi}"`);
    } else {
      keyRegistry.set(zh, { vi, rel });
    }
  }
}

const multiCharTerms = [...terms.entries()]
  .filter(([zh, list]) => zh.length >= 2 && list[0].nhom !== 'con giáp' && list[0].nhom !== 'nguồn')
  .sort((a, b) => b[0].length - a[0].length);

const warnings = [];
for (const [zh, vi, rel] of cauPairs) {
  if (rel !== 'tu-dien/cau.ts' && rel !== 'tu-dien/sao.ts') continue;
  if (terms.has(zh)) {
    const allowed = terms.get(zh).map((x) => x.vi);
    if (!allowed.includes(vi)) {
      warnings.push(`[${rel}] Khớp trực tiếp "${zh}": "${vi}" vs TSV=${allowed.join(' | ')}`);
    }
  }
  for (const [termZh, list] of multiCharTerms) {
    if (termZh === zh || zh.length > 35) continue;
    if (!zh.includes(termZh)) continue;
    if (['命格', '宫位', '排盘', '起盘', '阴阳'].includes(termZh)) continue;
    const expectedList = list.map((x) => x.vi);
    const matched = expectedList.some((exp) => vi.toLowerCase().includes(exp.toLowerCase()));
    if (!matched) {
      warnings.push(`[${rel}] Trong "${zh}" có "${termZh}" (${expectedList.join('/')}), nhưng dịch="${vi}"`);
    }
  }
}

console.log(`Đã kiểm tra ${tsvLines.length} dòng TSV, ${cauPairs.length} cặp câu trên ${dictFiles.length} file từ điển.`);
if (warnings.length > 0) {
  console.log(`Cảnh báo đối chiếu (${warnings.length}):`);
  for (const w of warnings.slice(0, 30)) console.log('  - ' + w);
} else {
  console.log('Không có xung đột thuật ngữ giữa từ điển câu và thuat-ngu.tsv.');
}

if (hasError) {
  process.exit(1);
}
