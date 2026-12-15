import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const tsvPath = resolve(rootDir, 'thuat-ngu.tsv');
const outPath = resolve(rootDir, 'tu-dien', 'thuat-ngu.ts');

const ALLOWED_DUPLICATES = new Set(['命宫', '身宫']);

const raw = readFileSync(tsvPath, 'utf8');
const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
if (lines.length < 2) {
  throw new Error(`thuat-ngu.tsv không hợp lệ (số dòng: ${lines.length})`);
}

const header = lines[0].split('\t');
if (header[0] !== 'zh' || header[1] !== 'vi' || header[2] !== 'nhom') {
  throw new Error(`Header TSV không đúng: ${lines[0]}`);
}

/** @type {Record<string, string>} */
const thuatNgu = {};
/** @type {Record<string, string>} */
const thuatNguCau = {};
/** @type {Record<string, string>} */
const thuatNguNhom = {};

/** @type {Record<string, Record<string, string>>} */
const subMaps = {
  'thiên can': {},
  'địa chi': {},
  'độ sáng': {},
  'tứ hóa': {},
  'cung': {},
  'sao': {},
  'con giáp': {},
};

for (let i = 1; i < lines.length; i++) {
  const cols = lines[i].split('\t');
  if (cols.length < 4) {
    throw new Error(`Dòng ${i + 1} thiếu cột: ${lines[i]}`);
  }
  const zh = cols[0].trim();
  const vi = cols[1].trim();
  const nhom = cols[2].trim();
  if (!zh || !vi) {
    throw new Error(`Dòng ${i + 1} rỗng zh hoặc vi: ${lines[i]}`);
  }

  if (Object.prototype.hasOwnProperty.call(thuatNgu, zh)) {
    if (!ALLOWED_DUPLICATES.has(zh)) {
      throw new Error(`Khóa zh bị lặp ngoài danh sách cho phép tại dòng ${i + 1}: "${zh}"`);
    }
    thuatNguCau[zh] = vi;
    continue;
  }

  thuatNgu[zh] = vi;
  thuatNguNhom[zh] = nhom;

  if (Object.prototype.hasOwnProperty.call(subMaps, nhom)) {
    subMaps[nhom][zh] = vi;
  }
}

const keysByLen = Object.keys(thuatNgu)
  .filter((k) => thuatNguNhom[k] !== 'con giáp')
  .sort((a, b) => b.length - a.length || a.localeCompare(b, 'zh'));

const serializeRecord = (obj) =>
  JSON.stringify(obj, null, 2);

const output = `/* AUTO-GENERATED from i18n-vi/thuat-ngu.tsv — DO NOT EDIT */

export const THUAT_NGU: Record<string, string> = ${serializeRecord(thuatNgu)};

export const THUAT_NGU_CAU: Record<string, string> = ${serializeRecord(thuatNguCau)};

export const THUAT_NGU_NHOM: Record<string, string> = ${serializeRecord(thuatNguNhom)};

export const THUAT_NGU_KEYS_BY_LEN: readonly string[] = ${JSON.stringify(keysByLen, null, 2)} as const;

export const THIEN_CAN: Record<string, string> = ${serializeRecord(subMaps['thiên can'])};

export const DIA_CHI: Record<string, string> = ${serializeRecord(subMaps['địa chi'])};

export const DO_SANG: Record<string, string> = ${serializeRecord(subMaps['độ sáng'])};

export const TU_HOA: Record<string, string> = ${serializeRecord(subMaps['tứ hóa'])};

export const CUNG: Record<string, string> = ${serializeRecord(subMaps['cung'])};

export const SAO: Record<string, string> = ${serializeRecord(subMaps['sao'])};

export const CON_GIAP: Record<string, string> = ${serializeRecord(subMaps['con giáp'])};
`;

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, output, 'utf8');
console.log(`Generated ${outPath}: ${Object.keys(thuatNgu).length} terms (${keysByLen.length} matchable keys, ${Object.keys(thuatNguCau).length} sentence overrides).`);
