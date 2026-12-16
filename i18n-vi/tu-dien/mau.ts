/**
 * Quy tắc regex dịch các chuỗi ghép động có số, ngày tháng, can chi, Tứ Hóa, cách cục, mô tả sao.
 * Toàn bộ tên can chi, độ sáng, Tứ Hóa, sao và cung đều lấy từ thuat-ngu.ts.
 */
import { CAU } from './cau';
import { CAU_DIA_DANH_VIETNAM_OVERRIDE } from './dia-danh';
import { DIA_CHI, DO_SANG, THIEN_CAN, THUAT_NGU, THUAT_NGU_CAU, TU_HOA } from './thuat-ngu';

const HAN_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;

const QUANSHU_TABLES: Record<string, string> = {
  '定贵局': 'Định Quý Cục',
  '定富局': 'Định Phú Cục',
  '定贫贱局': 'Định Bần Tiện Cục',
  '定杂局': 'Định Tạp Cục',
};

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

function translateSummarySegment(seg: string, opts?: MauOptions): string | null {
  const s = seg.trim();
  if (!s) return '';
  if (!HAN_RE.test(s)) return s;
  if (opts?.vietnamContext && CAU_DIA_DANH_VIETNAM_OVERRIDE[s]) {
    return CAU_DIA_DANH_VIETNAM_OVERRIDE[s];
  }
  if (CAU[s]) return CAU[s];
  if (THUAT_NGU[s]) return THUAT_NGU[s];
  const shichen = s.match(/^([子丑寅卯辰巳午未申酉戌亥])时$/);
  if (shichen && DIA_CHI[shichen[1]]) return `giờ ${DIA_CHI[shichen[1]]}`;
  return null;
}

function translatePalaceInSentence(rawPalace: string): string | null {
  const p = rawPalace.trim();
  if (THUAT_NGU_CAU[p]) return THUAT_NGU_CAU[p];
  if (THUAT_NGU[p]) return `cung ${THUAT_NGU[p]}`;
  return null;
}

/**
 * Các mẫu có thể xuất hiện qua nhiều text node trong cùng một phần tử thuần văn bản.
 */
export function matchGroupedMau(text: string, opts?: MauOptions): string | null {
  let m: RegExpMatchArray | null;

  if ((m = text.match(/^(.+?)\s*·\s*经度\s*(\d+(?:\.\d+)?)°E\s*·\s*总时差\s*([+-]?\d+)\s*分钟(（含均时差）)?$/))) {
    const cityRaw = m[1].trim();
    const cityVi =
      cityRaw === '（请选择城市）'
        ? '(Vui lòng chọn thành phố)'
        : (opts?.vietnamContext ? CAU_DIA_DANH_VIETNAM_OVERRIDE[cityRaw] : undefined) ?? CAU[cityRaw] ?? cityRaw;
    if (!HAN_RE.test(cityVi)) {
      const eot = m[4] ? ' (đã tính phương trình thời gian)' : '';
      if (opts?.vietnamContext) {
        const vnLng = (parseFloat(m[2]) - 15).toFixed(1);
        return `${cityVi} · Kinh độ VN ${vnLng}°E (UTC+7) · Tổng chênh lệch ${m[3]} phút${eot}`;
      }
      return `${cityVi} · Kinh độ ${m[2]}°E · Tổng chênh lệch ${m[3]} phút${eot}`;
    }
  }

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
  if ((m = text.match(/^(\d+)[–~-](\d+)\s*岁\s*·\s*(.+)$/))) {
    const palaceVi = THUAT_NGU[m[3].trim()];
    if (palaceVi) return `${m[1]}–${m[2]} tuổi · ${palaceVi}`;
  }
  if ((m = text.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日\s*·\s*(\d{2}:\d{2})$/))) {
    return `${m[3]}/${m[2]}/${m[1]} · ${m[4]}`;
  }
  if ((m = text.match(/^(\d{4})年\s*·\s*(男命|女命)$/))) {
    return `Sinh năm ${m[1]} · ${m[2] === '男命' ? 'Nam mệnh' : 'Nữ mệnh'}`;
  }
  if ((m = text.match(/^(.+?)星$/)) && THUAT_NGU[m[1].trim()]) {
    return `Sao ${THUAT_NGU[m[1].trim()]}`;
  }
  if ((m = text.match(/^入(.+?)\s*·\s*(.+)$/))) {
    const palStr = translatePalaceInSentence(m[1]);
    const labelStr = CAU[m[2].trim()] ?? THUAT_NGU[m[2].trim()];
    if (palStr && labelStr) return `Nhập ${palStr} · ${labelStr}`;
  }
  if ((m = text.match(/^(.+?)入(.+?)宫$/))) {
    const starVi = THUAT_NGU[m[1].trim()];
    const rawPal = m[2].trim();
    const palVi = translatePalaceInSentence(rawPal.endsWith('宫') ? rawPal : `${rawPal}宫`);
    if (starVi && palVi) return `${starVi} nhập ${palVi}`;
  }
  if ((m = text.match(/^(.+?)入(.+?)$/))) {
    const starVi = THUAT_NGU[m[1].trim()];
    const palVi = translatePalaceInSentence(m[2].trim());
    if (starVi && palVi) return `${starVi} nhập ${palVi}`;
  }
  if ((m = text.match(/^(.+?)·身$/)) && THUAT_NGU[m[1].trim()]) {
    return `${THUAT_NGU[m[1].trim()]} · Thân`;
  }
  if ((m = text.match(/^(命宫|身宫)\s*·\s*([子丑寅卯辰巳午未申酉戌亥])$/)) && DIA_CHI[m[2]]) {
    return `${m[1] === '命宫' ? 'Cung Mệnh' : 'Cung Thân'} · ${DIA_CHI[m[2]]}`;
  }
  if ((m = text.match(/^命\s+宫\s*·\s*([子丑寅卯辰巳午未申酉戌亥])$/)) && DIA_CHI[m[1]]) {
    return `Cung Mệnh · ${DIA_CHI[m[1]]}`;
  }
  if ((m = text.match(/^(\d+)\s*章节$/))) {
    return `${m[1]} chương`;
  }
  if ((m = text.match(/^(\d+)\s*段精华$/))) {
    return `${m[1]} đoạn tinh hoa`;
  }
  if ((m = text.match(/^(\d+)\s*段$/))) {
    return `${m[1]} đoạn`;
  }
  if ((m = text.match(/^←\s*《(.+?)》目录$/))) {
    const bookVi = CAU[m[1].trim()] ?? THUAT_NGU[m[1].trim()];
    if (bookVi) return `← Mục lục ${bookVi}`;
  }
  if ((m = text.match(/^《(.+?)》\s*·\s*明代$/))) {
    const bookVi = CAU[m[1].trim()] ?? THUAT_NGU[m[1].trim()];
    if (bookVi) return `${bookVi} · Đời Minh`;
  }
  if ((m = text.match(/^《(.+?)》$/))) {
    const bookVi = CAU[m[1].trim()] ?? THUAT_NGU[m[1].trim()];
    if (bookVi) return bookVi;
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
  if ((m = text.match(/^(\d{1,2})\s*月\s*开放$/))) {
    return `Mở vào tháng ${m[1]}`;
  }

  return null;
}

export interface MauOptions {
  compactBrightness?: boolean;
  vietnamContext?: boolean;
}

function translateSingleConditionOrName(item: string): string | null {
  const s = item.trim();
  if (!s) return '';
  if (!HAN_RE.test(s)) return s;
  if (CAU[s]) return CAU[s];
  const nested = matchSingleMau(s);
  if (nested !== null) return nested;
  if (THUAT_NGU[s]) return THUAT_NGU[s];
  return null;
}

function matchSingleMau(text: string, opts?: MauOptions): string | null {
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
      const vi = translateSummarySegment(part, opts);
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

  // ── StarDetailPanel tags ──
  if ((m = text.match(/^五行\s*·\s*([金木水火土])$/)) && THUAT_NGU[m[1]]) {
    return `Ngũ Hành · ${THUAT_NGU[m[1]]}`;
  }
  if ((m = text.match(/^性质\s*·\s*(.+)$/))) {
    const natureVi = CAU[m[1].trim()] ?? THUAT_NGU[m[1].trim()];
    if (natureVi) return `Tính chất · ${natureVi}`;
  }
  if ((m = text.match(/^位置\s*·\s*(.+)$/))) {
    const palVi = translatePalaceInSentence(m[1]);
    if (palVi) return `Vị trí · ${palVi}`;
  }

  // ── Các câu động trong patterns.ts & patterns-ding*.ts ──
  if ((m = text.match(/^贪狼(同宫|会照)(火星|铃星)$/))) {
    const modeVi = m[1] === '同宫' ? 'đồng cung' : 'hội chiếu';
    return `Tham Lang ${modeVi} với ${THUAT_NGU[m[2]]}`;
  }
  if ((m = text.match(/^贪狼遇(火星|铃星)(同宫|三方会照)，主突发横财、突如其来的机遇。古书云“贪狼遇火铃，必发横财”，但来得快去得也快，宜见好就收。(.*)$/))) {
    const modeVi = m[2] === '同宫' ? 'đồng cung' : 'hội chiếu tam phương';
    const tail = m[3].includes('本盘破格条件已触发')
      ? ' Trên lá số này đã gặp yếu tố phá cách nên lực phát bị chiết giảm.'
      : '';
    return `Tham Lang gặp ${THUAT_NGU[m[1]]} ${modeVi}, chủ phát tài bất ngờ hoặc gặp cơ hội đột biến. Cổ thư viết: “Tham Lang ngộ Hỏa Linh, tất phát hoành tài”, nhưng đến nhanh dễ đi nhanh nên biết dừng đúng lúc.${tail}`;
  }
  if ((m = text.match(/^太阳太阴同入([丑未])宫$/)) && DIA_CHI[m[1]]) {
    return `Thái Dương và Thái Âm đồng nhập cung ${DIA_CHI[m[1]]}`;
  }
  if ((m = text.match(/^太阳太阴于([丑未])宫同宫，阴阳平衡，文武兼备。主异性缘佳、事业顺遂、名声远播。(.*)$/))) {
    const branchVi = DIA_CHI[m[1]];
    const tail = m[1] === '未'
      ? 'Đóng tại cung Mùi hai sao cùng sáng rực rỡ nên càng đẹp.'
      : 'Đóng tại cung Sửu thì lực phát bình hòa hơn.';
    return `Thái Dương và Thái Âm đồng cung tại ${branchVi}, âm dương điều hòa, văn võ kiêm toàn; chủ nhân duyên tốt, sự nghiệp thuận lợi, danh tiếng lan xa. ${tail}`;
  }
  if ((m = text.match(/^巨门太阳同入([寅申])宫$/)) && DIA_CHI[m[1]]) {
    return `Cự Môn và Thái Dương đồng nhập cung ${DIA_CHI[m[1]]}`;
  }
  if ((m = text.match(/^巨门太阳同([寅申])宫，太阳化解巨门暗曜，主以口才、传媒、外语、专业立业。寅宫为佳，申宫力减。怕巨门化忌则官非。$/))) {
    return `Cự Môn và Thái Dương đồng cung tại ${DIA_CHI[m[1]]}, ánh sáng Thái Dương giúp hóa giải tính ám của Cự Môn; chủ lập nghiệp bằng khẩu tài, truyền thông, ngoại ngữ hoặc chuyên môn. Tại Dần là đẹp, tại Thân giảm lực; ngại Cự Môn Hóa Kỵ dễ vướng thị phi.`;
  }
  if ((m = text.match(/^巨门入命于([子午])宫$/)) && DIA_CHI[m[1]]) {
    return `Cự Môn nhập Mệnh tại cung ${DIA_CHI[m[1]]}`;
  }
  if ((m = text.match(/^(.+?)化禄坐命，主生财顺利、人缘佳、机缘多。(.*)$/)) && THUAT_NGU[m[1]]) {
    const starVi = THUAT_NGU[m[1]];
    let extra = '';
    if (m[2].includes('武曲化禄属正财')) extra = ' Vũ Khúc Hóa Lộc chủ chính tài, hợp thực nghiệp và tài chính.';
    else if (m[2].includes('太阴化禄属阴财')) extra = ' Thái Âm Hóa Lộc chủ tài lộc tích lũy, lợi bất động sản.';
    else if (m[2].includes('贪狼化禄属人脉财')) extra = ' Tham Lang Hóa Lộc chủ tài lộc từ nhân mạch và giao tế.';
    return `${starVi} Hóa Lộc tọa Mệnh, chủ kiếm tiền thuận lợi, nhân duyên tốt, nhiều cơ hội.${extra}`;
  }
  if ((m = text.match(/^(.+?)化禄坐命宫$/)) && THUAT_NGU[m[1]]) {
    return `${THUAT_NGU[m[1]]} Hóa Lộc tọa cung Mệnh`;
  }
  if ((m = text.match(/^(.+?)化忌坐命宫，需留意自身固执、心理障碍或健康隐患，凡事退一步思考。化忌不一定坏，代表此星能量需要特别关注。$/)) && THUAT_NGU[m[1]]) {
    return `${THUAT_NGU[m[1]]} Hóa Kỵ tọa cung Mệnh, cần lưu ý tính cố chấp, vướng mắc nội tâm hoặc vấn đề sức khỏe; gặp việc nên lùi một bước suy xét. Hóa Kỵ không hẳn xấu hoàn toàn, mà báo hiệu điểm cần đặc biệt lưu tâm.`;
  }
  if ((m = text.match(/^(.+?)化忌坐迁移宫，外出、远行、人际关系易有波折，宜守不宜动。$/)) && THUAT_NGU[m[1]]) {
    return `${THUAT_NGU[m[1]]} Hóa Kỵ tọa cung Thiên Di, khi đi xa hoặc giao tế bên ngoài dễ gặp trắc trở, hợp giữ ổn định hơn là xê dịch liều lĩnh.`;
  }
  if ((m = text.match(/^(.+?)化忌坐([命迁])宫$/)) && THUAT_NGU[m[1]]) {
    const palVi = m[2] === '命' ? 'cung Mệnh' : 'cung Thiên Di';
    return `${THUAT_NGU[m[1]]} Hóa Kỵ tọa ${palVi}`;
  }
  if ((m = text.match(/^(.+?)化禄入财帛宫，主财源畅通、收入稳定。倪师讲化禄是「正财」象征——这个化禄星所代表的能力（.+?的核心特质）是你赚钱的主轴。配禄存或天马则财源更广。$/)) && THUAT_NGU[m[1]]) {
    const starVi = THUAT_NGU[m[1]];
    return `${starVi} Hóa Lộc nhập cung Tài Bạch, chủ nguồn thu hanh thông và ổn định. Thầy Nghê xem Hóa Lộc là tượng trưng của chính tài — năng lực cốt lõi của sao ${starVi} chính là trục kiếm tiền chủ lực; phối thêm Lộc Tồn hoặc Thiên Mã thì tài nguồn càng rộng.`;
  }
  if ((m = text.match(/^(.+?)化禄入财帛宫$/)) && THUAT_NGU[m[1]]) {
    return `${THUAT_NGU[m[1]]} Hóa Lộc nhập cung Tài Bạch`;
  }
  if ((m = text.match(/^(.+?)化权入官禄宫，主事业有掌控力、能担当独当一面的职位。化权代表权力与执行力——.+?化权说明你在事业上能成为决策者或核心执行者，宜走管理或技术权威路线。$/)) && THUAT_NGU[m[1]]) {
    const starVi = THUAT_NGU[m[1]];
    return `${starVi} Hóa Quyền nhập cung Quan Lộc, chủ có sức kiểm soát sự nghiệp và đảm đương vị trí tự chủ. Hóa Quyền tượng trưng quyền hành và thực thi — ${starVi} Hóa Quyền cho thấy bạn dễ giữ vai trò quyết định hoặc nòng cốt, hợp hướng quản lý hoặc chuyên gia đầu ngành.`;
  }
  if ((m = text.match(/^(.+?)化权入官禄宫$/)) && THUAT_NGU[m[1]]) {
    return `${THUAT_NGU[m[1]]} Hóa Quyền nhập cung Quan Lộc`;
  }
  if ((m = text.match(/^(.+?)化科入([命身])宫，主名声、文书、学术运。倪师讲化科是「贵人星」——.+?化科带来的是被人看重的特质，宜从事文书、教育、研究、咨询、文创等“以名取利”的方向。$/)) && THUAT_NGU[m[1]]) {
    const starVi = THUAT_NGU[m[1]];
    const palVi = m[2] === '命' ? 'cung Mệnh' : 'cung Thân';
    return `${starVi} Hóa Khoa nhập ${palVi}, chủ danh tiếng, giấy tờ và học thuật. Thầy Nghê ví Hóa Khoa là sao quý nhân — ${starVi} Hóa Khoa tạo nét uy tín được người trọng vọng, hợp giáo dục, nghiên cứu, tư vấn hoặc lĩnh vực lấy danh lập nghiệp.`;
  }
  if ((m = text.match(/^(.+?)化科入([命身])宫$/)) && THUAT_NGU[m[1]]) {
    const palVi = m[2] === '命' ? 'cung Mệnh' : 'cung Thân';
    return `${THUAT_NGU[m[1]]} Hóa Khoa nhập ${palVi}`;
  }
  if ((m = text.match(/^机月同梁需天机、太阴、天同、天梁四星齐会三方四正方为完整真格；本盘只会齐其中 3 颗（([^）]+)），缺([^）]+)未会，并非完整真格，力量减一档。文质带谋，宜公职、教研、医疗、服务等靠积累与稳定的行业，关键看缺位星与四化的配合。$/))) {
    const hasVi = m[1].split('、').map((s) => THUAT_NGU[s.trim()]).filter(Boolean);
    const missVi = THUAT_NGU[m[2].trim()];
    if (hasVi.length === 3 && missVi) {
      return `Cách Cơ Nguyệt Đồng Lương cần hội đủ cả bốn sao trong Tam Phương Tứ Chính mới thành chân cách; lá số này chỉ hội 3 sao (${hasVi.join(', ')}), thiếu ${missVi} nên lực giảm một bậc. Vẫn mang phong thái nho nhã, hợp công chức, nghiên cứu, y tế hoặc ngành tích lũy ổn định.`;
    }
  }
  if ((m = text.match(/^三方四正会([^（]+)（机月同梁缺([^）]+)）$/))) {
    const hasVi = m[1].split('、').map((s) => THUAT_NGU[s.trim()]).filter(Boolean);
    const missVi = THUAT_NGU[m[2].trim()];
    if (hasVi.length > 0 && missVi) {
      return `Tam Phương Tứ Chính hội ${hasVi.join(', ')} (Cơ Nguyệt Đồng Lương thiếu ${missVi})`;
    }
  }

  // ── Toàn Thư nghiêm ngặt (detectQuanshuStrict) ──
  if ((m = text.match(/^原书第(\d+)条：「([^」]+)」(.*)$/))) {
    const noteVi = CAU[m[2]] ?? m[2];
    if (!HAN_RE.test(noteVi)) {
      const disputed = m[3].includes('存疑格')
        ? ' (Cách tồn nghi: lời chú có dị bản, tạm xét theo cách đọc phổ biến nhất)'
        : '';
      return `Nguyên văn điều ${m[1]}: “${noteVi}”${disputed}`;
    }
  }
  if ((m = text.match(/^《全书》(定贵局|定富局|定贫贱局|定杂局)第(\d+)条：(.+)$/))) {
    const tableVi = QUANSHU_TABLES[m[1]];
    const noteVi = CAU[m[3].trim()];
    if (tableVi && noteVi) {
      return `Toàn Thư · ${tableVi}, điều ${m[2]}: “${noteVi}”`;
    }
  }
  if ((m = text.match(/^《紫微斗数全书·卷一·(定贵局|定富局|定贫贱局|定杂局)》第(\d+)条$/))) {
    const tableVi = QUANSHU_TABLES[m[1]];
    if (tableVi) {
      return `Tử Vi Đẩu Số Toàn Thư · Quyển 1 · ${tableVi}, điều ${m[2]}`;
    }
  }

  // ── /knowledge & /library (Giai đoạn 3) ──
  if ((m = text.match(/^(.+?)星的其他宫位解读$/)) && THUAT_NGU[m[1].trim()]) {
    return `Luận giải sao ${THUAT_NGU[m[1].trim()]} tại các cung vị khác`;
  }
  if ((m = text.match(/^其他主星入(.+?)宫的解读$/))) {
    const rawPal = m[1].trim();
    const palVi = translatePalaceInSentence(rawPal.endsWith('宫') ? rawPal : `${rawPal}宫`);
    if (palVi) return `Luận giải các chính tinh khác nhập ${palVi}`;
  }
  if ((m = text.match(/^想看你自己命盘的(.+?)？$/))) {
    const topicVi = CAU[m[1].trim()];
    if (topicVi) return `Muốn xem mục ${topicVi} trên chính lá số của bạn?`;
  }
  if ((m = text.match(/^(.+?)\s*·\s*倪海厦体系详解$/))) {
    const topicVi = CAU[m[1].trim()] ?? THUAT_NGU[m[1].trim()];
    if (topicVi) return `${topicVi} · Luận giải hệ thống Nghê Hải Hạ`;
  }
  if ((m = text.match(/^(.+?)入(.+?)宫\s*·\s*(.+?)\s*·\s*倪海厦体系详解$/))) {
    const starVi = THUAT_NGU[m[1].trim()];
    const rawPal = m[2].trim();
    const palVi = translatePalaceInSentence(rawPal.endsWith('宫') ? rawPal : `${rawPal}宫`);
    const topicVi = CAU[m[3].trim()];
    if (starVi && palVi && topicVi) return `${starVi} nhập ${palVi} · ${topicVi} · Hệ thống Nghê Hải Hạ`;
  }
  if ((m = text.match(/^(.+?)入(.+?)宫的紫微斗数解读.*$/))) {
    const starVi = THUAT_NGU[m[1].trim()];
    const rawPal = m[2].trim();
    const palVi = translatePalaceInSentence(rawPal.endsWith('宫') ? rawPal : `${rawPal}宫`);
    if (starVi && palVi) {
      return `Luận giải Tử Vi Đẩu Số về ${starVi} nhập ${palVi} theo hệ thống Thiên Kỷ của thầy Nghê Hải Hạ.`;
    }
  }
  if ((m = text.match(/^《(.+?)》\s*·\s*明代\s*·\s*紫微斗数古籍原典库$/))) {
    const bookVi = CAU[m[1].trim()] ?? THUAT_NGU[m[1].trim()];
    if (bookVi) return `${bookVi} · Đời Minh · Thư viện cổ thư Tử Vi Đẩu Số`;
  }
  if ((m = text.match(/^(.+?)\s*·\s*《(.+?)》\s*·\s*紫微斗数古籍$/))) {
    const chVi = CAU[m[1].trim()];
    const bookVi = CAU[m[2].trim()] ?? THUAT_NGU[m[2].trim()];
    if (chVi && bookVi) return `${chVi} · ${bookVi} · Cổ thư Tử Vi Đẩu Số`;
  }
  if ((m = text.match(/^《(.+?)》(.+?)原文$/))) {
    const bookVi = CAU[m[1].trim()] ?? THUAT_NGU[m[1].trim()];
    const chVi = CAU[m[2].trim()] ?? m[2].trim();
    if (bookVi && !HAN_RE.test(chVi)) return `Nguyên văn ${chVi} — ${bookVi}`;
  }
  if ((m = text.match(/^搜索「(.+?)」\s*·\s*紫微斗数古籍库$/))) {
    return `Tìm kiếm “${m[1]}” · Thư viện cổ thư Tử Vi Đẩu Số`;
  }

  return null;
}

/**
 * Khớp toàn bộ quy tắc regex cho một đoạn văn bản đơn hoặc đã gộp.
 */
export function matchMau(text: string, opts?: MauOptions): string | null {
  const grouped = matchGroupedMau(text, opts);
  if (grouped !== null) return grouped;

  const single = matchSingleMau(text, opts);
  if (single !== null) return single;

  // Chuỗi danh sách điều kiện / từ khóa nối bằng dấu liệt kê tiếng Trung `、`
  if (text.includes('、')) {
    const parts = text.split('、');
    const translated: string[] = [];
    let allOk = true;
    for (const part of parts) {
      const v = translateSingleConditionOrName(part);
      if (v === null) {
        allOk = false;
        break;
      }
      translated.push(v);
    }
    if (allOk && translated.length > 0) {
      return translated.join(', ');
    }
  }

  return null;
}
