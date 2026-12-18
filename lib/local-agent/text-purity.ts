/**
 * Bộ lọc chuẩn hóa 100% tiếng Việt: phát hiện chữ Hán / dấu câu CJK,
 * chuẩn hóa dấu câu Markdown và dịch Can Chi / Cung / Sao / Tứ Hóa chuẩn Hán–Việt.
 */
import { THUAT_NGU } from '../../i18n-vi/tu-dien/thuat-ngu';

export const HANZI_GLOBAL_RE = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]+/g;
const HANZI_TEST_RE = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
export const CJK_PUNCT_RE = /[\u3000-\u303F\uFF00-\uFFEF]/;

const CAN_VI: Record<string, string> = {
  甲: 'Giáp',
  乙: 'Ất',
  丙: 'Bính',
  丁: 'Đinh',
  戊: 'Mậu',
  己: 'Kỷ',
  庚: 'Canh',
  辛: 'Tân',
  壬: 'Nhâm',
  癸: 'Quý',
};

const CHI_VI: Record<string, string> = {
  子: 'Tý',
  丑: 'Sửu',
  寅: 'Dần',
  卯: 'Mão',
  辰: 'Thìn',
  巳: 'Tỵ',
  午: 'Ngọ',
  未: 'Mùi',
  申: 'Thân',
  酉: 'Dậu',
  戌: 'Tuất',
  亥: 'Hợi',
};

const PALACE_FALLBACK_VI: Record<string, string> = {
  命宫: 'Mệnh',
  命: 'Mệnh',
  兄弟宫: 'Huynh Đệ',
  兄弟: 'Huynh Đệ',
  夫妻宫: 'Phu Thê',
  夫妻: 'Phu Thê',
  子女宫: 'Tử Tức',
  子女: 'Tử Tức',
  财帛宫: 'Tài Bạch',
  财帛: 'Tài Bạch',
  疾厄宫: 'Tật Ách',
  疾厄: 'Tật Ách',
  迁移宫: 'Thiên Di',
  迁移: 'Thiên Di',
  交友宫: 'Nô Bộc',
  交友: 'Nô Bộc',
  仆役宫: 'Nô Bộc',
  仆役: 'Nô Bộc',
  官禄宫: 'Quan Lộc',
  官禄: 'Quan Lộc',
  田宅宫: 'Điền Trạch',
  田宅: 'Điền Trạch',
  福德宫: 'Phúc Đức',
  福德: 'Phúc Đức',
  父母宫: 'Phụ Mẫu',
  父母: 'Phụ Mẫu',
  身宫: 'Thân',
};

const SIHUA_FALLBACK_VI: Record<string, string> = {
  禄: 'Lộc',
  权: 'Quyền',
  科: 'Khoa',
  忌: 'Kỵ',
  化禄: 'Hóa Lộc',
  化权: 'Hóa Quyền',
  化科: 'Hóa Khoa',
  化忌: 'Hóa Kỵ',
};

export function findChineseSegments(text: string): string[] {
  if (!text) return [];
  const matches = text.match(HANZI_GLOBAL_RE);
  if (!matches) return [];
  return Array.from(new Set(matches));
}

export function hasChineseHanzi(text: string): boolean {
  return Boolean(text && HANZI_TEST_RE.test(text));
}

export function hasAnyChineseOrCjkPunct(text: string): boolean {
  return Boolean(text && (HANZI_TEST_RE.test(text) || CJK_PUNCT_RE.test(text)));
}

export function normalizePunctuationVi(text: string): string {
  if (!text) return '';
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const normalizedLines = lines.map(rawLine => {
    const trimmed = rawLine.trim();
    const boldBracket = trimmed.match(/^\*\*【(.+?)】\*\*$/);
    if (boldBracket) {
      return `## ${boldBracket[1].trim()}`;
    }
    const plainBracket = trimmed.match(/^【(.+?)】$/);
    if (plainBracket) {
      return `## ${plainBracket[1].trim()}`;
    }

    let line = rawLine
      .replace(/【/g, '[')
      .replace(/】/g, ']')
      .replace(/[「『《〈]/g, '“')
      .replace(/[」』》〉]/g, '”')
      .replace(/（/g, '(')
      .replace(/）/g, ')')
      .replace(/，/g, ', ')
      .replace(/。/g, '. ')
      .replace(/：/g, ': ')
      .replace(/；/g, '; ')
      .replace(/、/g, ', ')
      .replace(/！/g, '!')
      .replace(/？/g, '?')
      .replace(/　/g, ' ')
      .replace(/——+/g, ' — ');

    line = line
      .replace(/\(\s*\)/g, '')
      .replace(/“\s*”/g, '')
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\s+$/g, '');

    return line;
  });

  return normalizedLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function translateGanZhiVi(gz: string): string {
  if (!gz) return '';
  const trimmed = gz.trim();
  if (trimmed.length === 2 && CAN_VI[trimmed[0]] && CHI_VI[trimmed[1]]) {
    return `${CAN_VI[trimmed[0]]} ${CHI_VI[trimmed[1]]}`;
  }
  let out = '';
  for (const ch of trimmed) {
    if (CAN_VI[ch]) {
      out += (out && !out.endsWith(' ') ? ' ' : '') + CAN_VI[ch];
    } else if (CHI_VI[ch]) {
      out += (out && !out.endsWith(' ') ? ' ' : '') + CHI_VI[ch];
    } else {
      out += ch;
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function translatePalaceLabelVi(zh: string): string {
  if (!zh) return '';
  const cleaned = zh.trim();
  const stripped = cleaned.endsWith('宫') ? cleaned.slice(0, -1) : cleaned;
  return (
    PALACE_FALLBACK_VI[cleaned] ??
    PALACE_FALLBACK_VI[stripped] ??
    THUAT_NGU[cleaned] ??
    THUAT_NGU[stripped] ??
    stripped
  );
}

export function translateStarLabelVi(zh: string): string {
  if (!zh) return '';
  const cleaned = zh.trim();
  return THUAT_NGU[cleaned] ?? cleaned;
}

export function translateSiHuaVi(zh: string): string {
  if (!zh) return '';
  const cleaned = zh.trim();
  return SIHUA_FALLBACK_VI[cleaned] ?? THUAT_NGU[cleaned] ?? cleaned;
}
