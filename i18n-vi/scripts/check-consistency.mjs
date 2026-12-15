import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

const tsvRaw = readFileSync(resolve(rootDir, 'thuat-ngu.tsv'), 'utf8');
const cauRaw = readFileSync(resolve(rootDir, 'tu-dien', 'cau.ts'), 'utf8');
const mauRaw = readFileSync(resolve(rootDir, 'tu-dien', 'mau.ts'), 'utf8');

const NEW_STYLE_TONES = /\b(Hoá|Hoả|Thuỷ|Hỉ|Kị|Quí|hoá|hoả|thuỷ|hỉ|kị|quí)\b/g;

// 1. Kiểm tra dấu kiểu cũ
let hasError = false;
for (const [name, content] of [
  ['thuat-ngu.tsv', tsvRaw],
  ['cau.ts', cauRaw],
  ['mau.ts', mauRaw],
]) {
  const lines = content.split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (name === 'thuat-ngu.tsv' && idx === 0) return;
    // Bỏ qua cột ghi chú (cột 5) ở TSV nếu có giải thích về chữ sai
    const targetText = name === 'thuat-ngu.tsv' ? line.split('\t').slice(0, 2).join('\t') : line;
    const matches = targetText.match(NEW_STYLE_TONES);
    if (matches) {
      console.error(`[LỖI DẤU KIỂU MỚI] ${name}:${idx + 1}: ${matches.join(', ')} -> ${line.trim()}`);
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
for (const [zh, badVi] of FORBIDDEN_IZTRO) {
  const entries = terms.get(zh) ?? [];
  for (const e of entries) {
    if (e.vi === badVi) {
      console.error(`[LỖI IZTRO] ${zh} vẫn đang dịch thành "${badVi}"`);
      hasError = true;
    }
  }
  if (cauRaw.includes(`'${badVi}'`)) {
    console.error(`[LỖI IZTRO] cau.ts chứa bản dịch sai "${badVi}"`);
    hasError = true;
  }
}

// 3. Đối chiếu cau.ts với thuat-ngu.tsv
// Parse cặp 'zh': 'vi' từ cau.ts
const cauPairs = [];
const pairRe = /'([^'\n]+)':\s*(?:\r?\n\s*)?'([^'\n]+)'/g;
for (const m of cauRaw.matchAll(pairRe)) {
  cauPairs.push([m[1], m[2]]);
}

const multiCharTerms = [...terms.entries()]
  .filter(([zh, list]) => zh.length >= 2 && list[0].nhom !== 'con giáp' && list[0].nhom !== 'nguồn')
  .sort((a, b) => b[0].length - a[0].length);

const warnings = [];
for (const [zh, vi] of cauPairs) {
  if (terms.has(zh)) {
    const allowed = terms.get(zh).map((x) => x.vi);
    if (!allowed.includes(vi)) {
      warnings.push(`Khớp trực tiếp "${zh}": cau.ts="${vi}" vs TSV=${allowed.join(' | ')}`);
    }
  }
  for (const [termZh, list] of multiCharTerms) {
    if (termZh === zh) continue;
    if (!zh.includes(termZh)) continue;
    // Bỏ qua các cụm câu tự nhiên dài nơi 命宫/身宫 đứng trong ngữ cảnh khác hoặc cặp 紫微 trong tiêu đề
    if (termZh === '命格' || termZh === '宫位' || termZh === '排盘' || termZh === '起盘') continue;
    const expectedList = list.map((x) => x.vi);
    const matched = expectedList.some((exp) => vi.toLowerCase().includes(exp.toLowerCase()));
    if (!matched) {
      warnings.push(`Trong "${zh}" có "${termZh}" (${expectedList.join('/')}), nhưng cau.ts="${vi}"`);
    }
  }
}

console.log(`Đã kiểm tra ${tsvLines.length} dòng TSV, ${cauPairs.length} cặp trong cau.ts.`);
if (warnings.length > 0) {
  console.log(`Cảnh báo đối chiếu (${warnings.length}):`);
  for (const w of warnings) console.log('  - ' + w);
} else {
  console.log('Không có xung đột thuật ngữ giữa cau.ts và thuat-ngu.tsv.');
}

if (hasError) {
  process.exit(1);
}
