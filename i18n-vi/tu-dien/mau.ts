/**
 * Quy tắc regex dịch các chuỗi ghép động có số, ngày tháng, can chi, Tứ Hóa.
 * Toàn bộ tên can chi, độ sáng, Tứ Hóa, sao và cung đều lấy từ thuat-ngu.ts.
 */
import { CAU } from './cau';
import { DIA_CHI, DO_SANG, THIEN_CAN, THUAT_NGU, TU_HOA } from './thuat-ngu';

const HAN_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;

const COMPACT_DO_SANG: Record<string, string> = {
  '庙': 'M',
  '旺': 'V',
  '得': 'Đ',
  '利': 'L',
  '平': 'B',
  '不': 'Bt',
  '陷': 'H',
  '闲': 'N',
  '地': 'Đa',
};

function translateSummarySegment(seg: string): string | null {
  const s = seg.trim();
  if (!s) return '';
  if (!HAN_RE.test(s)) return s;
  if (CAU[s]) return CAU[s];
  if (THUAT_NGU[s]) return THUAT_NGU[s];
  const shichen = s.match(/^([子丑寅卯辰巳午未申酉戌亥])时$/);
  if (shichen && DIA_CHI[shichen[1]]) return `giờ ${DIA_CHI[shichen[1]]}`;
  return null;
}

/**
 * Các mẫu có thể xuất hiện qua nhiều text node trong cùng một phần tử thuần văn bản.
 */
export function matchGroupedMau(text: string): string | null {
  let m: RegExpMatchArray | null;

  if ((m = text.match(/^(\d{1,2})\s*月$/))) {
    return `Tháng ${m[1]}`;
  }
  if ((m = text.match(/^(\d{1,2})\s*日$/))) {
    return `Ngày ${m[1]}`;
  }
  if ((m = text.match(/^(\d{1,2})\s*时$/))) {
    return `${m[1]} giờ`;
  }
  if ((m = text.match(/^(\d{1,2})\s*分$/))) {
    return `${m[1]} phút`;
  }
  if ((m = text.match(/^([子丑寅卯辰巳午未申酉戌亥])时$/)) && DIA_CHI[m[1]]) {
    return `giờ ${DIA_CHI[m[1]]}`;
  }
  if ((m = text.match(/^大限·([甲乙丙丁戊己庚辛壬癸])年四化[：:]$/)) && THIEN_CAN[m[1]]) {
    return `Tứ Hóa đại hạn (can ${THIEN_CAN[m[1]]}):`;
  }
  if ((m = text.match(/^(\d{4})·([甲乙丙丁戊己庚辛壬癸])年四化[：:]$/)) && THIEN_CAN[m[2]]) {
    return `Tứ Hóa lưu niên ${m[1]} (can ${THIEN_CAN[m[2]]}):`;
  }
  if ((m = text.match(/^公历\s*(\d{4})-(\d{1,2})-(\d{1,2})$/))) {
    return `Dương lịch ${m[3]}/${m[2]}/${m[1]}`;
  }
  if ((m = text.match(/^农历\s*(\d{4})年(闰?)(\d{1,2})月(\d{1,2})日$/))) {
    return `Âm lịch ${m[4]}/${m[3]}${m[2] ? ' (nhuận)' : ''}/${m[1]}`;
  }
  if (
    (m = text.match(/^([甲乙丙丁戊己庚辛壬癸])([子丑寅卯辰巳午未申酉戌亥])年\s*·\s*([子丑寅卯辰巳午未申酉戌亥])时$/)) &&
    THIEN_CAN[m[1]] &&
    DIA_CHI[m[2]] &&
    DIA_CHI[m[3]]
  ) {
    return `Năm ${THIEN_CAN[m[1]]} ${DIA_CHI[m[2]]} · giờ ${DIA_CHI[m[3]]}`;
  }
  if (
    (m = text.match(/^命宫([子丑寅卯辰巳午未申酉戌亥])\s*·\s*身宫([子丑寅卯辰巳午未申酉戌亥])$/)) &&
    DIA_CHI[m[1]] &&
    DIA_CHI[m[2]]
  ) {
    return `Cung Mệnh ${DIA_CHI[m[1]]} · Cung Thân ${DIA_CHI[m[2]]}`;
  }
  if ((m = text.match(/^化([禄权科忌])$/)) && TU_HOA[m[1]]) {
    return `Hóa ${TU_HOA[m[1]]}`;
  }
  if ((m = text.match(/^(.+?)化([禄权科忌])$/)) && THUAT_NGU[m[1]] && TU_HOA[m[2]]) {
    return `${THUAT_NGU[m[1]]} Hóa ${TU_HOA[m[2]]}`;
  }
  if ((m = text.match(/^(\d+)[–~-](\d+)岁$/))) {
    return `${m[1]}–${m[2]} tuổi`;
  }
  if ((m = text.match(/^(\d+)[–~-](\d+)岁\s*·\s*(.+)$/))) {
    const palaceVi = THUAT_NGU[m[3].trim()];
    if (palaceVi) return `${m[1]}–${m[2]} tuổi · ${palaceVi}`;
  }
  if ((m = text.match(/^(\d+)个格局$/))) {
    return `${m[1]} cách cục`;
  }
  if ((m = text.match(/^(\d+)个$/))) {
    return `${m[1]} cách`;
  }
  if ((m = text.match(/^(\d{4})·闰(\d{1,2})·(\d{1,2})$/))) {
    return `${m[1]}·nhuận ${m[2]}·${m[3]}`;
  }
  if ((m = text.match(/^（(\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2})）$/))) {
    return ` (${m[1]}–${m[2]})`;
  }

  return null;
}

export interface MauOptions {
  compactBrightness?: boolean;
}

/**
 * Khớp toàn bộ quy tắc regex cho một đoạn văn bản đơn hoặc đã gộp.
 */
export function matchMau(text: string, opts?: MauOptions): string | null {
  const grouped = matchGroupedMau(text);
  if (grouped !== null) return grouped;

  let m: RegExpMatchArray | null;

  if ((m = text.match(/^(\d{1,2})月没有(\d{1,2})日$/))) {
    return `Tháng ${m[1]} không có ngày ${m[2]}`;
  }
  if ((m = text.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日$/))) {
    return `${m[3]}/${m[2]}/${m[1]}`;
  }
  if ((m = text.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日\s*·\s*(.+)$/))) {
    const restParts = m[4].split(/\s*·\s*/);
    const translated: string[] = [];
    for (const part of restParts) {
      const vi = translateSummarySegment(part);
      if (vi === null) return null;
      translated.push(vi);
    }
    return `${m[3]}/${m[2]}/${m[1]} · ${translated.join(' · ')}`;
  }
  if ((m = text.match(/^大限\s+(\d+)[–~-](\d+)$/))) {
    return `Đại hạn ${m[1]}–${m[2]}`;
  }
  if ((m = text.match(/^虚岁\s*(\d+)$/))) {
    return `${m[1]} tuổi mụ`;
  }
  if ((m = text.match(/^([子丑寅卯辰巳午未申酉戌亥])时\s*[（(]([^）)]+)[）)]$/)) && DIA_CHI[m[1]]) {
    return `giờ ${DIA_CHI[m[1]]} (${m[2].replace('-', '–')})`;
  }
  if ((m = text.match(/^\[([庙旺得利平不陷闲地])\]$/))) {
    if (opts?.compactBrightness) {
      return `[${COMPACT_DO_SANG[m[1]] ?? m[1]}]`;
    }
    return ` [${DO_SANG[m[1]] ?? m[1]}]`;
  }
  if ((m = text.match(/^(.+?)化禄入命$/)) && THUAT_NGU[m[1]]) {
    return `${THUAT_NGU[m[1]]} Hóa Lộc nhập Mệnh`;
  }
  if ((m = text.match(/^(.+?)化忌入命$/)) && THUAT_NGU[m[1]]) {
    return `${THUAT_NGU[m[1]]} Hóa Kỵ nhập Mệnh`;
  }
  if ((m = text.match(/^(.+?)化忌入迁$/)) && THUAT_NGU[m[1]]) {
    return `${THUAT_NGU[m[1]]} Hóa Kỵ nhập Thiên Di`;
  }
  if ((m = text.match(/^([甲乙丙丁戊己庚辛壬癸])([子丑寅卯辰巳午未申酉戌亥])年$/)) && THIEN_CAN[m[1]] && DIA_CHI[m[2]]) {
    return `năm ${THIEN_CAN[m[1]]} ${DIA_CHI[m[2]]}`;
  }
  if ((m = text.match(/^(.+?)\s*·\s*紫微斗数命盘$/))) {
    const prefix = m[1].trim();
    const prefixVi = HAN_RE.test(prefix) ? (CAU[prefix] ?? THUAT_NGU[prefix] ?? null) : prefix;
    if (prefixVi !== null) {
      return `${prefixVi} · Lá số Tử Vi Đẩu Số`;
    }
  }

  return null;
}
