/**
 * Đọc và ánh xạ bảng thuật ngữ Hán–Việt chuẩn từ `i18n-vi/thuat-ngu.tsv`.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export interface GlossaryEntry {
  zh: string;
  vi: string;
  group: string;
  source: string;
  note: string;
}

const g = globalThis as { __tuviViGlossary?: GlossaryEntry[] };

const CORE_GROUPS = new Set([
  'độ sáng',
  'địa chi',
  'thiên can',
  'ngũ hành cục',
  'giới tính',
  'tứ hóa',
  'cung',
  'sao',
  'chủ đề',
  'vận hạn',
]);

const EXTRA_VI_ZH_SYNONYMS: [RegExp, string[]][] = [
  [/cung\s*mệnh|mệnh\s*cung/i, ['命宫']],
  [/phu\s*thê|hôn\s*nhân|tình\s*cảm|vợ\s*chồng/i, ['夫妻', '婚姻', '感情']],
  [/tài\s*bạch|tài\s*lộc|tiền\s*bạc/i, ['财帛', '财运']],
  [/quan\s*lộc|sự\s*nghiệp|công\s*việc/i, ['官禄', '事业']],
  [/tật\s*ách|sức\s*khỏe|sức\s*khoẻ|bệnh/i, ['疾厄', '健康']],
  [/thiên\s*di|xuất\s*ngoại|đi\s*xa/i, ['迁移']],
  [/nô\s*bộc|giao\s*hữu|bạn\s*bè/i, ['交友', '仆役']],
  [/điền\s*trạch|nhà\s*đất|bất\s*động\s*sản/i, ['田宅']],
  [/phúc\s*đức|tinh\s*thần/i, ['福德']],
  [/tử\s*tức|con\s*cái/i, ['子女']],
  [/huynh\s*đệ|anh\s*em/i, ['兄弟']],
  [/phụ\s*mẫu|cha\s*mẹ/i, ['父母']],
  [/thân\s*cung|cung\s*thân/i, ['身宫']],
  [/đại\s*hạn/i, ['大限']],
  [/lưu\s*niên/i, ['流年']],
  [/tứ\s*hóa/i, ['四化']],
  [/hóa\s*lộc/i, ['化禄']],
  [/hóa\s*quyền/i, ['化权']],
  [/hóa\s*khoa/i, ['化科']],
  [/hóa\s*kỵ/i, ['化忌']],
  [/tam\s*phương\s*tứ\s*chính/i, ['三方四正']],
  [/chính\s*tinh/i, ['主星']],
  [/sát\s*tinh/i, ['煞星']],
  [/vô\s*chính\s*diệu|không\s*cung/i, ['空宫']],
];

export function loadGlossaryEntries(): GlossaryEntry[] {
  if (g.__tuviViGlossary) return g.__tuviViGlossary;

  const tsvPath = path.join(process.cwd(), 'i18n-vi', 'thuat-ngu.tsv');
  if (!existsSync(tsvPath)) {
    g.__tuviViGlossary = [];
    return [];
  }

  const lines = readFileSync(tsvPath, 'utf8').split(/\r?\n/);
  const entries: GlossaryEntry[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim()) continue;
    const [zh = '', vi = '', group = '', source = '', note = ''] = line.split('\t');
    if (!zh || !vi) continue;
    entries.push({ zh, vi, group, source, note });
  }
  g.__tuviViGlossary = entries;
  return entries;
}

export function lookupViGlossary(terms?: string[]) {
  const all = loadGlossaryEntries();
  const cleanTerms = (terms ?? []).map(t => t.trim()).filter(Boolean);

  let matched: GlossaryEntry[];
  if (cleanTerms.length > 0) {
    const lowerTerms = cleanTerms.map(t => t.toLowerCase());
    matched = all.filter(e => {
      const zhL = e.zh.toLowerCase();
      const viL = e.vi.toLowerCase();
      return lowerTerms.some(t => zhL.includes(t) || viL.includes(t) || t.includes(zhL));
    });
    if (matched.length === 0) {
      matched = all.filter(e => CORE_GROUPS.has(e.group)).slice(0, 100);
    }
  } else {
    matched = all.filter(e => CORE_GROUPS.has(e.group)).slice(0, 140);
  }

  return {
    totalEntries: all.length,
    returnedCount: matched.length,
    conventions: {
      toneStyle: 'Dấu thanh kiểu cũ: Hóa, Hỏa, Thủy, Hỷ, Kỵ, Quý',
      criticalCorrections: [
        '陷 -> Hãm (không dùng Hạn)',
        '子女 -> Tử Tức (không dùng Tử Nữ)',
        '交友 / 仆役 -> Nô Bộc',
        '童限 -> Đồng Hạn',
        '禄/权/科/忌 -> Lộc/Quyền/Khoa/Kỵ',
      ],
    },
    entries: matched,
  };
}

/**
 * Chuyển các thuật ngữ tiếng Việt trong câu hỏi sang chữ Hán để tìm kiếm
 * hiệu quả trong cổ thư và ghi chép Thiên Kỷ.
 */
export function mapViTermsToZh(text: string): string[] {
  const out = new Set<string>();
  for (const [re, zhs] of EXTRA_VI_ZH_SYNONYMS) {
    if (re.test(text)) {
      for (const zh of zhs) out.add(zh);
    }
  }

  const lower = text.toLowerCase();
  const all = loadGlossaryEntries();
  const sorted = [...all].sort((a, b) => b.vi.length - a.vi.length);
  for (const e of sorted) {
    if (e.vi.length < 3) continue;
    if (lower.includes(e.vi.toLowerCase())) {
      out.add(e.zh);
      if (out.size >= 16) break;
    }
  }
  return Array.from(out);
}
