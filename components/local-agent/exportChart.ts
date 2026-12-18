/**
 * Xuất lá số Tử Vi và các bản luận giải đã hoàn tất ra tệp HTML (in/lưu PDF), Markdown (.md) và ảnh PNG.
 * Chỉ xuất những mục đã được luận giải xong, 100% tiếng Việt sạch không chữ Hán.
 */
import { THUAT_NGU } from '../../i18n-vi/tu-dien/thuat-ngu';
import {
  normalizePunctuationVi,
  translateGanZhiVi,
  translatePalaceLabelVi,
  translateSiHuaVi,
  translateStarLabelVi,
} from '../../lib/local-agent/text-purity';
import { TOPIC_KEYS } from '../../lib/local-agent/types';
import { BRANCHES, STEMS } from '../../lib/ziwei/constants';
import type { Palace, Star, ZiweiChart } from '../../lib/ziwei/types';

export interface ExportTabItem {
  tabKey: string;
  labelVi: string;
  contentVi: string;
  updatedAt?: string;
  modelId?: string;
}

export interface ExportChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface ExportChatThread {
  id: string;
  title: string;
  messages: ExportChatMessage[];
}

const BRIGHT_FULL: Record<string, string> = {
  庙: 'Miếu',
  旺: 'Vượng',
  得: 'Đắc',
  利: 'Lợi',
  平: 'Bình',
  不: 'Bất',
  陷: 'Hãm',
  地: 'Địa',
  闲: 'Nhàn',
};

const BRIGHT_SHORT: Record<string, string> = {
  庙: 'M',
  旺: 'V',
  得: 'Đ',
  利: 'L',
  平: 'B',
  不: 'Bt',
  陷: 'H',
  地: 'Đị',
  闲: 'Nh',
};

const TERM_EXTRA_VI: Record<string, string> = {
  阳男: 'Dương Nam', 阴男: 'Âm Nam', 阳女: 'Dương Nữ', 阴女: 'Âm Nữ',
  水二局: 'Thủy Nhị Cục', 木三局: 'Mộc Tam Cục', 金四局: 'Kim Tứ Cục',
  土五局: 'Thổ Ngũ Cục', 火六局: 'Hỏa Lục Cục',
};

const CHANG_SHENG_NAMES = [
  'Trường Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy',
  'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng',
] as const;

const WUXING_CHANGSHENG_START: Record<number, number> = {
  2: 8, 3: 11, 4: 5, 5: 8, 6: 2,
};

function vi(zh?: string): string {
  if (!zh) return '';
  if (TERM_EXTRA_VI[zh]) return TERM_EXTRA_VI[zh];
  if (zh in THUAT_NGU) return THUAT_NGU[zh];
  if (zh.endsWith('宫')) return translatePalaceLabelVi(zh);
  return translateStarLabelVi(zh);
}

function viGanZhi(gz?: string): string {
  return translateGanZhiVi(gz ?? '');
}

function starLine(s: Star, fullBright = true): string {
  const name = vi(s.name);
  const br = s.brightnessRaw
    ? fullBright
      ? ` (${BRIGHT_FULL[s.brightnessRaw] ?? s.brightnessRaw})`
      : ` (${BRIGHT_SHORT[s.brightnessRaw] ?? s.brightnessRaw})`
    : '';
  const sh = s.siHua ? ` [${translateSiHuaVi(`化${s.siHua}`)}]` : '';
  return `${name}${br}${sh}`;
}

function getChangSheng(chart: ZiweiChart, branch: number): string {
  const start = WUXING_CHANGSHENG_START[chart.wuxingJu];
  if (start === undefined) return '';
  const yangStem = chart.lunarInfo.yearStem % 2 === 0;
  const cw =
    (yangStem && chart.birthInfo.gender === 'male') ||
    (!yangStem && chart.birthInfo.gender === 'female');
  const off = cw ? ((branch - start) % 12 + 12) % 12 : ((start - branch) % 12 + 12) % 12;
  return CHANG_SHENG_NAMES[off] ?? '';
}

function sortCompletedTabs(tabs: ExportTabItem[]): ExportTabItem[] {
  const nonEmpty = tabs.filter(t => t.contentVi && t.contentVi.trim().length > 0);
  const orderMap = new Map<string, number>();
  TOPIC_KEYS.forEach((k, i) => orderMap.set(k, i));
  return [...nonEmpty].sort((a, b) => {
    const ia = orderMap.has(a.tabKey) ? orderMap.get(a.tabKey)! : 999;
    const ib = orderMap.has(b.tabKey) ? orderMap.get(b.tabKey)! : 999;
    if (ia !== ib) return ia - ib;
    return a.labelVi.localeCompare(b.labelVi, 'vi');
  });
}

export function buildChartFileSlug(chart: ZiweiChart): string {
  const bi = chart.birthInfo;
  const rawName = (bi.name || 'la-so')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const d = `${bi.year}-${String(bi.month).padStart(2, '0')}-${String(bi.day).padStart(2, '0')}`;
  return `la-so-${rawName || 'tuvi'}-${d}`;
}

function orderPalacesFromMing(chart: ZiweiChart): Palace[] {
  const byBranch: Record<number, Palace> = {};
  chart.palaces.forEach(p => {
    byBranch[p.branch] = p;
  });
  const out: Palace[] = [];
  for (let i = 0; i < 12; i += 1) {
    const b = (chart.mingGongBranch - i + 12) % 12;
    if (byBranch[b]) out.push(byBranch[b]);
  }
  return out;
}

export function buildExportMarkdown(
  chart: ZiweiChart,
  completedTabs: ExportTabItem[],
  chatMessages: ExportChatMessage[],
  chatThreads?: ExportChatThread[],
): string {
  const bi = chart.birthInfo;
  const li = chart.lunarInfo;
  const sortedTabs = sortCompletedTabs(completedTabs);
  const currentDx = chart.daXians[chart.currentDaXianIndex];
  const pillarsVi = li.fourPillars ? li.fourPillars.map(viGanZhi).join(' · ') : '';

  const lines: string[] = [];
  lines.push(`# Lá Số Tử Vi Đẩu Số${bi.name ? ` — ${bi.name}` : ''}`);
  lines.push('');
  lines.push(`- **Âm dương / Giới tính:** ${vi(chart.yinYangGender) || (bi.gender === 'male' ? 'Nam' : 'Nữ')}`);
  lines.push(`- **Ngũ Hành Cục:** ${vi(chart.wuxingJuName)}`);
  lines.push(`- **Dương lịch:** ${String(bi.day).padStart(2, '0')}/${String(bi.month).padStart(2, '0')}/${bi.year} (Giờ ${vi(BRANCHES[bi.hour] ?? '')})`);
  lines.push(`- **Âm lịch:** ${String(li.lunarDay).padStart(2, '0')}/${String(li.lunarMonth).padStart(2, '0')}${li.isLeapMonth ? ' Nhuận' : ''}/${li.lunarYear}`);
  if (pillarsVi) lines.push(`- **Tứ trụ:** ${pillarsVi}`);
  lines.push(`- **Cung Mệnh:** ${vi(BRANCHES[chart.mingGongBranch] ?? '')}${chart.mingZhu ? ` · **Mệnh chủ:** ${vi(chart.mingZhu)}` : ''}`);
  lines.push(`- **Cung Thân:** ${vi(BRANCHES[chart.shenGongBranch] ?? '')}${chart.shenZhu ? ` · **Thân chủ:** ${vi(chart.shenZhu)}` : ''}`);
  if (currentDx) {
    lines.push(`- **Đại hạn hiện tại (${chart.currentAge} tuổi mụ):** ${currentDx.startAge}–${currentDx.endAge} tuổi tại cung ${translatePalaceLabelVi(currentDx.palaceName)}`);
  }
  lines.push('');
  lines.push('## Bảng 12 Cung');
  lines.push('');
  lines.push('| Cung | Can Chi | Đại hạn | Chính tinh | Phụ & Sát tinh | Trường Sinh |');
  lines.push('| --- | --- | --- | --- | --- | --- |');

  for (const p of orderPalacesFromMing(chart)) {
    const gz = `${vi(STEMS[p.stem] ?? '')} ${vi(BRANCHES[p.branch] ?? '')}`.trim();
    const dx = p.daXianAge ? `${p.daXianAge[0]}–${p.daXianAge[1]}` : '';
    const majors = p.stars.filter(s => s.type === 'major');
    const majorText =
      majors.length > 0
        ? majors.map(s => starLine(s, true)).join(', ')
        : p.borrowedStars && p.borrowedStars.length > 0
          ? `Vô chính diệu (mượn ${p.borrowedStars.map(vi).join(', ')})`
          : 'Vô chính diệu';
    const others = p.stars
      .filter(s => s.type !== 'major')
      .map(s => starLine(s, false))
      .join(', ');
    const cs = getChangSheng(chart, p.branch);
    const palaceLabel = `${translatePalaceLabelVi(p.name)}${p.isShenGong ? ' (Thân)' : ''}${p.isCurrentDaXian ? ' [ĐH]' : ''}`;
    lines.push(`| ${palaceLabel} | ${gz} | ${dx} | ${majorText} | ${others || '—'} | ${cs} |`);
  }

  if (sortedTabs.length > 0) {
    lines.push('');
    lines.push('## Các Mục Luận Giải Đã Chạy');
    for (const tab of sortedTabs) {
      lines.push('');
      lines.push(`### ${tab.labelVi}`);
      lines.push('');
      lines.push(normalizePunctuationVi(tab.contentVi));
    }
  }

  const validThreads = (chatThreads ?? [])
    .map(t => ({
      ...t,
      messages: t.messages.filter(m => m.text && m.text.trim()),
    }))
    .filter(t => t.messages.length > 0);

  if (validThreads.length > 0) {
    lines.push('');
    lines.push(`## Hỏi Đáp AI (${validThreads.length} cuộc trò chuyện)`);
    validThreads.forEach((thread, idx) => {
      lines.push('');
      lines.push(`### Cuộc trò chuyện ${idx + 1}: ${normalizePunctuationVi(thread.title)}`);
      for (const msg of thread.messages) {
        lines.push('');
        const text = normalizePunctuationVi(msg.text.trim());
        lines.push(msg.role === 'user' ? `**Câu hỏi:** ${text}` : text);
      }
    });
  } else {
    const validChat = chatMessages.filter(m => m.text && m.text.trim());
    if (validChat.length > 0) {
      lines.push('');
      lines.push('## Hỏi Đáp AI');
      for (const msg of validChat) {
        lines.push('');
        const text = normalizePunctuationVi(msg.text.trim());
        lines.push(msg.role === 'user' ? `**Câu hỏi:** ${text}` : text);
      }
    }
  }

  lines.push('');
  return lines.join('\n');
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inlineMdToHtml(s: string): string {
  const escaped = escHtml(s);
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function markdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      closeList();
      continue;
    }
    const h2 = trimmed.match(/^##\s+(.+)$/) ?? trimmed.match(/^\*\*【(.+?)】\*\*$/) ?? trimmed.match(/^【(.+?)】$/);
    if (h2) {
      closeList();
      out.push(`<h4>${escHtml(h2[1].trim())}</h4>`);
      continue;
    }
    const h3 = trimmed.match(/^###+\s+(.+)$/);
    if (h3) {
      closeList();
      out.push(`<h5>${escHtml(h3[1].trim())}</h5>`);
      continue;
    }
    if (trimmed === '---' || trimmed === '———') {
      closeList();
      out.push('<hr />');
      continue;
    }
    if (trimmed.startsWith('> ')) {
      closeList();
      out.push(`<blockquote>${inlineMdToHtml(trimmed.slice(2))}</blockquote>`);
      continue;
    }
    const bullet = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bullet) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${inlineMdToHtml(bullet[1])}</li>`);
      continue;
    }
    closeList();
    out.push(`<p>${inlineMdToHtml(trimmed)}</p>`);
  }
  closeList();
  return out.join('\n');
}

const BRANCH_GRID_POS: Record<number, [number, number]> = {
  5: [1, 1], 6: [1, 2], 7: [1, 3], 8: [1, 4],
  4: [2, 1], 9: [2, 4],
  3: [3, 1], 10: [3, 4],
  2: [4, 1], 1: [4, 2], 0: [4, 3], 11: [4, 4],
};

function brightColor(raw?: string): string {
  if (raw === '庙') return '#b45309';
  if (raw === '旺') return '#047857';
  if (raw === '得' || raw === '利' || raw === '地') return '#0369a1';
  if (raw === '陷') return '#b91c1c';
  if (raw === '不') return '#c2410c';
  return '#4b5563';
}

export function buildExportHtml(
  chart: ZiweiChart,
  completedTabs: ExportTabItem[],
  chatMessages: ExportChatMessage[],
  chatThreads?: ExportChatThread[],
): string {
  const bi = chart.birthInfo;
  const li = chart.lunarInfo;
  const sortedTabs = sortCompletedTabs(completedTabs);
  const currentDx = chart.daXians[chart.currentDaXianIndex];
  const pillarsVi = li.fourPillars ? li.fourPillars.map(viGanZhi).join(' · ') : '';

  const palaceCellsHtml = chart.palaces
    .map(p => {
      const [row, col] = BRANCH_GRID_POS[p.branch] ?? [1, 1];
      const gz = `${vi(STEMS[p.stem] ?? '')} ${vi(BRANCHES[p.branch] ?? '')}`.trim();
      const majors = p.stars.filter(s => s.type === 'major');
      const lucky = p.stars.filter(s => s.type === 'lucky');
      const sha = p.stars.filter(s => s.type === 'sha');
      const minor = p.stars.filter(s => s.type === 'minor');
      const cs = getChangSheng(chart, p.branch);
      const majorHtml =
        majors.length > 0
          ? majors
              .map(
                s =>
                  `<div class="major" style="color:${brightColor(s.brightnessRaw)}">${escHtml(vi(s.name))}${s.brightnessRaw ? ` <span class="pill">${escHtml(BRIGHT_FULL[s.brightnessRaw] ?? '')}</span>` : ''}${s.siHua ? ` <span class="sh">${escHtml(translateSiHuaVi(`化${s.siHua}`))}</span>` : ''}</div>`,
              )
              .join('')
          : `<div class="vcd">Vô chính diệu${p.borrowedStars?.length ? ` · mượn ${escHtml(p.borrowedStars.map(vi).join(' · '))}` : ''}</div>`;

      return `<div class="cell ${p.isMingGong ? 'ming' : ''} ${p.isCurrentDaXian ? 'dx' : ''}" style="grid-row:${row};grid-column:${col}">
        <div class="cell-hd">
          <span class="cname">${escHtml(translatePalaceLabelVi(p.name))}${p.isShenGong ? ' <em>(Thân)</em>' : ''}</span>
          <span class="daxian">${p.daXianAge ? `${p.daXianAge[0]}–${p.daXianAge[1]}` : ''}</span>
        </div>
        <div class="gz">${escHtml(gz)}</div>
        <div class="majors">${majorHtml}</div>
        ${lucky.length ? `<div class="aux lucky">${lucky.map(s => escHtml(starLine(s, false))).join(' · ')}</div>` : ''}
        ${sha.length ? `<div class="aux sha">${sha.map(s => escHtml(starLine(s, false))).join(' · ')}</div>` : ''}
        ${minor.length ? `<div class="aux minor">${minor.map(s => escHtml(starLine(s, false))).join(' · ')}</div>` : ''}
        <div class="cs">${escHtml(cs)}</div>
      </div>`;
    })
    .join('\n');

  const tabsHtml =
    sortedTabs.length > 0
      ? sortedTabs
          .map(
            t => `<section class="reading">
              <h3>${escHtml(t.labelVi)}${t.modelId ? ` <span class="model-tag">${escHtml(t.modelId)}</span>` : ''}</h3>
              ${markdownToHtml(t.contentVi)}
            </section>`,
          )
          .join('\n')
      : '<p class="empty">Chưa có mục luận giải nào hoàn tất tại thời điểm xuất tệp.</p>';

  const validThreads = (chatThreads ?? [])
    .map(t => ({
      ...t,
      messages: t.messages.filter(m => m.text && m.text.trim()),
    }))
    .filter(t => t.messages.length > 0);

  const validChat = chatMessages.filter(m => m.text && m.text.trim());
  const chatHtml =
    validThreads.length > 0
      ? `<section class="reading">
          <h3>Hỏi đáp AI (${validThreads.length} cuộc trò chuyện)</h3>
          ${validThreads
            .map(
              (thread, idx) => `<div style="margin-top: 14px;">
                <h4>Cuộc trò chuyện ${idx + 1}: ${escHtml(normalizePunctuationVi(thread.title))}</h4>
                ${thread.messages
                  .map(m =>
                    m.role === 'user'
                      ? `<div class="q"><strong>Câu hỏi:</strong> ${escHtml(normalizePunctuationVi(m.text.trim()))}</div>`
                      : `<div class="a">${markdownToHtml(normalizePunctuationVi(m.text.trim()))}</div>`,
                  )
                  .join('\n')}
              </div>`,
            )
            .join('\n')}
        </section>`
      : validChat.length > 0
        ? `<section class="reading">
            <h3>Hỏi đáp AI (1 cuộc trò chuyện)</h3>
            ${validChat
              .map(m =>
                m.role === 'user'
                  ? `<div class="q"><strong>Câu hỏi:</strong> ${escHtml(normalizePunctuationVi(m.text.trim()))}</div>`
                  : `<div class="a">${markdownToHtml(normalizePunctuationVi(m.text.trim()))}</div>`,
              )
              .join('\n')}
          </section>`
        : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Lá Số Tử Vi${bi.name ? ` — ${escHtml(bi.name)}` : ''}</title>
<style>
  body { font-family: -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; color: #18181b; background: #f8f6f0; margin: 0; padding: 24px; line-height: 1.65; }
  .wrap { max-width: 1120px; margin: 0 auto; background: #fff; padding: 28px; border-radius: 14px; border: 1px solid #e5dfd0; }
  .toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; padding-bottom: 14px; border-bottom: 1px solid #e5dfd0; }
  .btn { background: #8a6412; color: #fff; border: 0; padding: 9px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 13px; }
  h1 { margin: 0; font-size: 22px; color: #7c580b; }
  .sub { font-size: 13px; color: #52525b; margin-top: 2px; }
  .board { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1px; background: #d6cbb3; border: 1px solid #d6cbb3; border-radius: 10px; overflow: hidden; margin: 18px 0 26px; }
  .cell { background: #fffcf6; padding: 8px; min-height: 120px; display: flex; flex-direction: column; gap: 3px; font-size: 11px; }
  .cell.ming { background: #fef9ea; }
  .cell.dx { box-shadow: inset 3px 0 0 #7e22ce; }
  .center { grid-row: 2 / 4; grid-column: 2 / 4; background: #fff; padding: 14px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; gap: 8px; font-size: 12.5px; }
  .cell-hd { display: flex; justify-content: space-between; font-weight: 700; color: #27272a; }
  .daxian { font-family: monospace; font-size: 10px; color: #71717a; }
  .gz { font-size: 10px; color: #71717a; }
  .major { font-size: 13px; font-weight: 700; }
  .pill { font-size: 10px; font-weight: 600; border: 1px solid currentColor; padding: 0 4px; border-radius: 4px; }
  .sh { font-size: 10px; background: #fef3c7; color: #92400e; padding: 1px 5px; border-radius: 99px; font-weight: 600; }
  .vcd { font-style: italic; color: #71717a; }
  .aux { font-size: 10px; line-height: 1.35; }
  .lucky { color: #0369a1; }
  .sha { color: #b91c1c; }
  .minor { color: #52525b; }
  .cs { margin-top: auto; padding-top: 4px; border-top: 1px dashed #e4e4e7; font-size: 10px; color: #92400e; text-align: right; }
  .reading { margin-top: 24px; padding-top: 18px; border-top: 1px solid #e5dfd0; page-break-inside: avoid; }
  .reading h3 { margin: 0 0 10px; font-size: 18px; color: #7c580b; }
  .reading h4 { margin: 16px 0 6px; font-size: 15px; color: #92400e; border-left: 3px solid #b8922a; padding-left: 8px; }
  .reading h5 { margin: 12px 0 4px; font-size: 14px; color: #27272a; }
  .reading p, .reading li { font-size: 14px; margin: 6px 0; }
  .reading ul { padding-left: 20px; margin: 6px 0; }
  .reading blockquote { margin: 8px 0; padding: 6px 12px; border-left: 2px solid #b8922a; background: #faf7ef; font-style: italic; }
  .model-tag { font-size: 11px; font-weight: 500; background: #f4f4f5; color: #52525b; padding: 2px 8px; border-radius: 99px; vertical-align: middle; }
  .q { background: #fef9ea; border: 1px solid #ead89c; padding: 8px 12px; border-radius: 8px; margin: 10px 0 6px; font-size: 14px; }
  .a { padding-left: 4px; }
  @media print { body { background: #fff; padding: 0; } .wrap { border: 0; padding: 0; } .no-print { display: none !important; } }
</style>
</head>
<body>
  <div class="wrap">
    <div class="toolbar">
      <div>
        <h1>Lá Số Tử Vi Đẩu Số${bi.name ? ` — ${escHtml(bi.name)}` : ''}</h1>
        <div class="sub">${escHtml(vi(chart.yinYangGender) || (bi.gender === 'male' ? 'Nam' : 'Nữ'))} · ${escHtml(vi(chart.wuxingJuName))} · Xuất lúc ${escHtml(new Date().toLocaleString('vi-VN'))}</div>
      </div>
      <button class="btn no-print" onclick="window.print()">In / Lưu PDF</button>
    </div>

    <div class="board">
      ${palaceCellsHtml}
      <div class="center">
        <strong>${escHtml(bi.name || 'Lá số Tử Vi')}</strong>
        <div>${escHtml(vi(chart.yinYangGender) || '')} · ${escHtml(vi(chart.wuxingJuName))}</div>
        <div>Dương lịch: ${String(bi.day).padStart(2, '0')}/${String(bi.month).padStart(2, '0')}/${bi.year} (Giờ ${escHtml(vi(BRANCHES[bi.hour] ?? ''))})</div>
        <div>Âm lịch: ${String(li.lunarDay).padStart(2, '0')}/${String(li.lunarMonth).padStart(2, '0')}${li.isLeapMonth ? ' Nhuận' : ''}/${li.lunarYear}</div>
        ${pillarsVi ? `<div>Tứ trụ: ${escHtml(pillarsVi)}</div>` : ''}
        <div>Mệnh: <strong>${escHtml(vi(BRANCHES[chart.mingGongBranch] ?? ''))}</strong> · Thân: <strong>${escHtml(vi(BRANCHES[chart.shenGongBranch] ?? ''))}</strong></div>
        ${chart.mingZhu || chart.shenZhu ? `<div>Mệnh chủ: ${escHtml(vi(chart.mingZhu))} · Thân chủ: ${escHtml(vi(chart.shenZhu))}</div>` : ''}
        ${currentDx ? `<div>Đại hạn (${chart.currentAge} tuổi mụ): <strong>${currentDx.startAge}–${currentDx.endAge} tuổi · ${escHtml(translatePalaceLabelVi(currentDx.palaceName))}</strong></div>` : ''}
      </div>
    </div>

    ${tabsHtml}
    ${chatHtml}
  </div>
</body>
</html>`;
}

function triggerBlobDownload(content: BlobPart, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadChartHtml(
  chart: ZiweiChart,
  completedTabs: ExportTabItem[],
  chatMessages: ExportChatMessage[],
  chatThreads?: ExportChatThread[],
): void {
  const html = buildExportHtml(chart, completedTabs, chatMessages, chatThreads);
  triggerBlobDownload(html, `${buildChartFileSlug(chart)}.html`, 'text/html;charset=utf-8');
}

export function downloadChartMarkdown(
  chart: ZiweiChart,
  completedTabs: ExportTabItem[],
  chatMessages: ExportChatMessage[],
  chatThreads?: ExportChatThread[],
): void {
  const md = buildExportMarkdown(chart, completedTabs, chatMessages, chatThreads);
  triggerBlobDownload(md, `${buildChartFileSlug(chart)}.md`, 'text/markdown;charset=utf-8');
}

export async function downloadChartPng(
  boardElement: HTMLElement,
  chart: ZiweiChart,
): Promise<void> {
  const { default: html2canvas } = await import('html2canvas');
  const bg =
    getComputedStyle(document.documentElement).getPropertyValue('--bg-0').trim() ||
    '#020810';
  const canvas = await html2canvas(boardElement, {
    scale: 2,
    useCORS: true,
    backgroundColor: bg,
  });
  const blob = await new Promise<Blob | null>(resolve =>
    canvas.toBlob(resolve, 'image/png'),
  );
  if (!blob) throw new Error('Không tạo được ảnh PNG từ lá số.');
  triggerBlobDownload(blob, `${buildChartFileSlug(chart)}.png`, 'image/png');
}
