'use client';
import type React from 'react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CAU_SAO } from '../../i18n-vi/tu-dien/sao';
import { BRANCHES, SI_HUA_TABLE, STAR_DESCRIPTIONS, STEMS } from '../../lib/ziwei/constants';
import {
  boshiShenName,
  jiangQianShenName,
  suiQianShenName,
} from '../../lib/ziwei/shier-shen';
import type { Palace, Star, ZiweiChart } from '../../lib/ziwei/types';
import { useHydratedTheme } from './useHydratedTheme';
import type { TimeView } from '../TimeNav';
import TuviPalaceCell, { viBrightness, viPalaceName, viTerm } from './TuviPalaceCell';

interface TuviChartBoardProps {
  chart: ZiweiChart;
  onPalaceSelect?: (palace: Palace) => void;
  onSiHuaClick?: (starName: string, siHua: string, view: TimeView) => void;
  onAskAboutStar?: (star: Star, palace: Palace) => void;
  boardCaptureRef?: React.RefObject<HTMLDivElement>;
}

const BRANCH_GRID_POS: Record<number, [number, number]> = {
  5: [1, 1],
  6: [1, 2],
  7: [1, 3],
  8: [1, 4],
  4: [2, 1],
  9: [2, 4],
  3: [3, 1],
  10: [3, 4],
  2: [4, 1],
  1: [4, 2],
  0: [4, 3],
  11: [4, 4],
};

const BRANCH_SVG_POS: Record<number, [number, number]> = {
  5: [12.5, 12.5],
  6: [37.5, 12.5],
  7: [62.5, 12.5],
  8: [87.5, 12.5],
  4: [12.5, 37.5],
  9: [87.5, 37.5],
  3: [12.5, 62.5],
  10: [87.5, 62.5],
  2: [12.5, 87.5],
  1: [37.5, 87.5],
  0: [62.5, 87.5],
  11: [87.5, 87.5],
};

const ANIMATION_ORDER = [5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4];

const CHANG_SHENG_NAMES = [
  'Trường Sinh',
  'Mộc Dục',
  'Quan Đới',
  'Lâm Quan',
  'Đế Vượng',
  'Suy',
  'Bệnh',
  'Tử',
  'Mộ',
  'Tuyệt',
  'Thai',
  'Dưỡng',
] as const;

const WUXING_CHANGSHENG_START: Record<number, number> = {
  2: 8,
  3: 11,
  4: 5,
  5: 8,
  6: 2,
};

const STAR_EXTRA_VI: Record<string, string> = {
  命: 'Mệnh',
  金: 'Kim',
  木: 'Mộc',
  水: 'Thủy',
  火: 'Hỏa',
  土: 'Thổ',
  尊贵: 'Tôn quý',
  独立: 'Độc lập',
  智慧: 'Trí tuệ',
  机变: 'Cơ biến',
  阳刚: 'Dương cương',
  官贵: 'Quan quý',
  慷慨: 'Hào phóng',
  财富: 'Tài phú',
  刚毅: 'Cương nghị',
  果断: 'Quyết đoán',
  温和: 'Ôn hòa',
  享福: 'Hưởng phúc',
  随缘: 'Tùy duyên',
  才艺: 'Tài nghệ',
  桃花: 'Đào hoa',
  稳重: 'Điềm đạm',
  保守: 'Thận trọng',
  柔美: 'Dịu dàng',
  欲望: 'Dục vọng',
  多才: 'Đa tài',
  口舌: 'Khẩu thiệt',
  是非: 'Thị phi',
  善辩: 'Thiện biện',
  辅佐: 'Phò tá',
  行政: 'Hành chính',
  荫护: 'Che chở',
  医药: 'Y dược',
  长辈: 'Trưởng bối',
  果决: 'Quả quyết',
  孤克: 'Cô khắc',
  开创: 'Khai phá',
  变动: 'Biến động',
};

function getChangShengName(chart: ZiweiChart, branch: number): string {
  const start = WUXING_CHANGSHENG_START[chart.wuxingJu];
  if (start === undefined) return '';
  const yangStem = chart.lunarInfo.yearStem % 2 === 0;
  const isClockwise =
    (yangStem && chart.birthInfo.gender === 'male') ||
    (!yangStem && chart.birthInfo.gender === 'female');
  const offset = isClockwise
    ? ((branch - start) % 12 + 12) % 12
    : ((start - branch) % 12 + 12) % 12;
  return CHANG_SHENG_NAMES[offset] ?? '';
}

function getYearStemIndex(year: number): number {
  return ((year - 4) % 10 + 10) % 10;
}

function buildSiHuaOverlay(stemIndex: number): Record<string, string> {
  const stars = SI_HUA_TABLE[stemIndex];
  if (!stars) return {};
  return {
    [stars[0]]: '禄',
    [stars[1]]: '权',
    [stars[2]]: '科',
    [stars[3]]: '忌',
  };
}

function getSanFangSiZheng(branch: number): [number, number, number, number] {
  return [
    branch,
    (branch + 6) % 12,
    (branch + 4) % 12,
    (branch + 8) % 12,
  ];
}

function translateGanZhiPair(gz?: string): string {
  if (!gz || gz.length < 2) return gz ?? '';
  return `${viTerm(gz[0])} ${viTerm(gz[1])}`;
}

function translateSaoText(raw: string): string {
  if (raw in STAR_EXTRA_VI) return STAR_EXTRA_VI[raw];
  if (raw in CAU_SAO) return CAU_SAO[raw];
  return raw
    .split('·')
    .map(part => {
      const p = part.trim();
      return STAR_EXTRA_VI[p] ?? CAU_SAO[p] ?? viTerm(p);
    })
    .join(' · ');
}

const SIHUA_LABEL: Record<string, string> = {
  禄: 'Lộc',
  权: 'Quyền',
  科: 'Khoa',
  忌: 'Kỵ',
};

export default function TuviChartBoard({
  chart,
  onPalaceSelect,
  onSiHuaClick,
  onAskAboutStar,
  boardCaptureRef,
}: TuviChartBoardProps) {
  const { isDark } = useHydratedTheme();

  const [selectedBranch, setSelectedBranch] = useState<number | null>(null);
  const [timeView, setTimeView] = useState<TimeView>('mingpan');
  const [liunianYear, setLiunianYear] = useState<number>(new Date().getFullYear());
  const [mobileView, setMobileView] = useState<'grid' | 'list'>('grid');
  const [inspectedStar, setInspectedStar] = useState<{
    star: Star;
    palace: Palace;
  } | null>(null);

  const palaceMap: Record<number, Palace> = {};
  chart.palaces.forEach(p => {
    palaceMap[p.branch] = p;
  });

  const currentDx = chart.daXians[chart.currentDaXianIndex];
  const overlayData: Record<string, string> = (() => {
    if (timeView === 'daxian' && currentDx) {
      const dxPalace = chart.palaces.find(p => p.branch === currentDx.palaceBranch);
      if (dxPalace) return buildSiHuaOverlay(dxPalace.stem);
    }
    if (timeView === 'liunian') {
      return buildSiHuaOverlay(getYearStemIndex(liunianYear));
    }
    return {};
  })();
  const overlayLabel = timeView === 'daxian' ? 'ĐH' : timeView === 'liunian' ? 'LN' : undefined;

  const overlayInfo = (() => {
    if (timeView === 'mingpan') return null;
    if (timeView === 'daxian' && currentDx) {
      const dxPalace = chart.palaces.find(p => p.branch === currentDx.palaceBranch);
      if (!dxPalace) return null;
      return {
        stemName: viTerm(STEMS[dxPalace.stem] ?? ''),
        overlay: buildSiHuaOverlay(dxPalace.stem),
      };
    }
    if (timeView === 'liunian') {
      const stemIndex = getYearStemIndex(liunianYear);
      return {
        stemName: viTerm(STEMS[stemIndex] ?? ''),
        overlay: buildSiHuaOverlay(stemIndex),
      };
    }
    return null;
  })();

  const shierShenAnchor =
    timeView === 'liunian'
      ? ((liunianYear - 4) % 12 + 12) % 12
      : timeView === 'daxian' && currentDx
        ? currentDx.palaceBranch
        : chart.lunarInfo.yearBranch;

  const handlePalaceClick = (branch: number) => {
    const isDeselecting = selectedBranch === branch;
    setSelectedBranch(prev => (prev === branch ? null : branch));
    if (!isDeselecting) {
      const palace = palaceMap[branch];
      if (palace) onPalaceSelect?.(palace);
    }
  };

  const sanFangBranches =
    selectedBranch !== null ? getSanFangSiZheng(selectedBranch) : null;
  const sanFangSet = sanFangBranches ? new Set(sanFangBranches) : null;

  const bi = chart.birthInfo;
  const li = chart.lunarInfo;
  const hourBranchVi = viTerm(BRANCHES[bi.hour] ?? '');
  const pillars = li.fourPillars;

  const orderedPalacesList: Palace[] = [];
  for (let i = 0; i < 12; i += 1) {
    const b = (chart.mingGongBranch - i + 12) % 12;
    if (palaceMap[b]) orderedPalacesList.push(palaceMap[b]);
  }

  const siHuaLegendColor = (sh: string) => {
    if (sh === '禄') return isDark ? '#4ade80' : '#15803d';
    if (sh === '权') return isDark ? '#60a5fa' : '#1d4ed8';
    if (sh === '科') return isDark ? '#facc15' : '#a16207';
    return isDark ? '#f87171' : '#b91c1c';
  };

  const thienBanCenter = (
    <div className="flex flex-col items-center justify-center p-2 sm:p-2.5 gap-1.5 text-center w-full">
      <div className="space-y-0.5">
        {bi.name && (
          <div className="text-[13.5px] font-bold leading-tight" style={{ color: 'var(--ac-dim)' }}>
            {bi.name}
          </div>
        )}
        <div className="text-[11.5px] font-medium" style={{ color: 'var(--tx-1)' }}>
          {chart.yinYangGender ? viTerm(chart.yinYangGender) : bi.gender === 'male' ? 'Nam' : 'Nữ'}{' '}
          · <span style={{ color: 'var(--ac-dim)' }}>{viTerm(chart.wuxingJuName)}</span>
        </div>
      </div>

      <div
        className="w-full max-w-[250px] rounded-lg px-2.5 py-1.5 space-y-0.5 text-[11px]"
        style={{
          background: 'var(--bg-1)',
          border: '1px solid var(--bdr-med)',
          color: 'var(--tx-1)',
        }}
      >
        <div>
          <span style={{ color: 'var(--tx-3)' }}>Dương lịch: </span>
          <span className="font-mono font-medium">
            {String(bi.day).padStart(2, '0')}/{String(bi.month).padStart(2, '0')}/{bi.year}
          </span>{' '}
          <span>({hourBranchVi})</span>
        </div>
        <div>
          <span style={{ color: 'var(--tx-3)' }}>Âm lịch: </span>
          <span className="font-mono font-medium">
            {String(li.lunarDay).padStart(2, '0')}/{String(li.lunarMonth).padStart(2, '0')}
            {li.isLeapMonth ? ' Nhuận' : ''}/{li.lunarYear}
          </span>
        </div>
        {pillars && (
          <div className="text-[10.5px] leading-tight" style={{ color: 'var(--tx-2)' }}>
            <span style={{ color: 'var(--tx-3)' }}>Tứ trụ: </span>
            {pillars.map(translateGanZhiPair).join(' · ')}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px]">
        <div>
          <span style={{ color: 'var(--tx-3)' }}>Mệnh: </span>
          <span className={`font-semibold ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
            {viTerm(BRANCHES[chart.mingGongBranch] ?? '')}
          </span>
        </div>
        <div>
          <span style={{ color: 'var(--tx-3)' }}>Thân: </span>
          <span className={`font-semibold ${isDark ? 'text-sky-300' : 'text-sky-700'}`}>
            {viTerm(BRANCHES[chart.shenGongBranch] ?? '')}
          </span>
        </div>
        {chart.mingZhu && (
          <div>
            <span style={{ color: 'var(--tx-3)' }}>Mệnh chủ: </span>
            <span style={{ color: 'var(--tx-1)' }}>{viTerm(chart.mingZhu)}</span>
          </div>
        )}
        {chart.shenZhu && (
          <div>
            <span style={{ color: 'var(--tx-3)' }}>Thân chủ: </span>
            <span style={{ color: 'var(--tx-1)' }}>{viTerm(chart.shenZhu)}</span>
          </div>
        )}
      </div>

      {chart.currentDaXianIndex >= 0 && currentDx && (
        <div
          className="border border-purple-500/35 rounded-lg px-3 py-1.5 text-center"
          style={{ background: isDark ? 'rgba(147,51,234,0.1)' : 'rgba(147,51,234,0.06)' }}
        >
          <div className={`text-[10px] tracking-wide leading-tight ${isDark ? 'text-purple-300/90' : 'text-purple-700'}`}>
            Đại hạn hiện tại · {chart.currentAge} tuổi mụ
          </div>
          <div className={`text-[12px] font-semibold tabular-nums leading-tight ${isDark ? 'text-purple-200' : 'text-purple-800'}`}>
            {currentDx.startAge}–{currentDx.endAge} tuổi · {viPalaceName(currentDx.palaceName)}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="relative w-full min-w-0 select-none flex flex-col lg:h-full lg:min-h-0">
      {/* Thanh điều hướng thời gian + chuyển chế độ mobile */}
      <div className="mb-1.5 space-y-1.5 shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
          <div
            className="flex-1 flex items-center rounded-xl p-1 gap-1"
            style={{ background: 'var(--bg-1)', border: '1px solid var(--bdr-med)' }}
          >
            {/* Giữ nguyên literal >本命</button> cho chart-demo-layout.test.tsx; overlay tự dịch sang Bản mệnh */}
            <button
              type="button"
              onClick={() => setTimeView('mingpan')}
              className="flex-1 py-1.5 px-2 text-[12px] font-medium rounded-lg transition-all duration-150"
              style={{
                background: timeView === 'mingpan' ? 'var(--ac-bg)' : 'transparent',
                color: timeView === 'mingpan' ? 'var(--ac-dim)' : 'var(--tx-2)',
                border:
                  timeView === 'mingpan'
                    ? '1px solid var(--ac-bdr)'
                    : '1px solid transparent',
              }}
            >本命</button>

            <button
              type="button"
              data-vi-skip="true"
              onClick={() => setTimeView('daxian')}
              className="flex-1 py-1.5 px-2 text-[12px] font-medium rounded-lg transition-all duration-150 truncate"
              style={{
                background: timeView === 'daxian' ? 'var(--ac-bg)' : 'transparent',
                color: timeView === 'daxian' ? 'var(--ac-dim)' : 'var(--tx-2)',
                border:
                  timeView === 'daxian'
                    ? '1px solid var(--ac-bdr)'
                    : '1px solid transparent',
              }}
            >
              {currentDx ? `Đại hạn ${currentDx.startAge}–${currentDx.endAge}` : 'Đại hạn'}
            </button>

            <div
              data-vi-skip="true"
              className="flex-1 flex items-center justify-center rounded-lg py-1 px-1.5 gap-1 transition-all duration-150"
              style={{
                background: timeView === 'liunian' ? 'var(--ac-bg)' : 'transparent',
                border:
                  timeView === 'liunian'
                    ? '1px solid var(--ac-bdr)'
                    : '1px solid transparent',
              }}
            >
              <button
                type="button"
                onClick={() => setTimeView('liunian')}
                className="text-[12px] font-medium whitespace-nowrap"
                style={{ color: timeView === 'liunian' ? 'var(--ac-dim)' : 'var(--tx-2)' }}
              >
                Lưu niên
              </button>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  aria-label="Năm trước"
                  onClick={e => {
                    e.stopPropagation();
                    setLiunianYear(y => y - 1);
                    if (timeView !== 'liunian') setTimeView('liunian');
                  }}
                  className="text-[12px] w-5 h-5 flex items-center justify-center rounded hover:opacity-80"
                  style={{ color: 'var(--tx-2)' }}
                >
                  ‹
                </button>
                <span
                  className="text-[12px] font-mono font-semibold min-w-[34px] text-center cursor-pointer"
                  style={{ color: timeView === 'liunian' ? 'var(--ac-dim)' : 'var(--tx-1)' }}
                  onClick={() => setTimeView('liunian')}
                >
                  {liunianYear}
                </span>
                <button
                  type="button"
                  aria-label="Năm sau"
                  onClick={e => {
                    e.stopPropagation();
                    setLiunianYear(y => y + 1);
                    if (timeView !== 'liunian') setTimeView('liunian');
                  }}
                  className="text-[12px] w-5 h-5 flex items-center justify-center rounded hover:opacity-80"
                  style={{ color: 'var(--tx-2)' }}
                >
                  ›
                </button>
              </div>
            </div>
          </div>

          {/* Chuyển dạng hiển thị trên màn hình nhỏ */}
          <div
            data-vi-skip="true"
            className="sm:hidden inline-flex self-start rounded-xl p-1 gap-1"
            style={{ background: 'var(--bg-1)', border: '1px solid var(--bdr-med)' }}
          >
            <button
              type="button"
              onClick={() => setMobileView('grid')}
              className="px-3 py-1.5 rounded-lg text-[12px] font-medium"
              style={{
                background: mobileView === 'grid' ? 'var(--ac-bg)' : 'transparent',
                color: mobileView === 'grid' ? 'var(--ac-dim)' : 'var(--tx-2)',
              }}
            >
              Bàn 12 cung
            </button>
            <button
              type="button"
              onClick={() => setMobileView('list')}
              className="px-3 py-1.5 rounded-lg text-[12px] font-medium"
              style={{
                background: mobileView === 'list' ? 'var(--ac-bg)' : 'transparent',
                color: mobileView === 'list' ? 'var(--ac-dim)' : 'var(--tx-2)',
              }}
            >
              Danh sách cung
            </button>
          </div>
        </div>

        {overlayInfo && (
          <div data-vi-skip="true" className="flex items-center gap-2.5 px-1 flex-wrap text-[12px]">
            <span style={{ color: 'var(--tx-3)' }}>
              {timeView === 'daxian' ? 'Đại hạn' : `Năm ${liunianYear}`} · Tứ Hóa can{' '}
              {overlayInfo.stemName}:
            </span>
            {(['禄', '权', '科', '忌'] as const).map(sh => {
              const starName = Object.keys(overlayInfo.overlay).find(
                k => overlayInfo.overlay[k] === sh,
              );
              if (!starName) return null;
              return (
                <span
                  key={sh}
                  className="font-semibold"
                  style={{ color: siHuaLegendColor(sh) }}
                >
                  {viTerm(starName)} Hóa {SIHUA_LABEL[sh]}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Vùng bàn lá số (chụp PNG sạch sẽ) */}
      <div
        ref={boardCaptureRef}
        data-vi-skip="true"
        className="flex flex-col lg:flex-1 lg:min-h-0 rounded-2xl p-1.5 sm:p-2"
        style={{ background: 'var(--bg-0)' }}
      >
        <div className="text-center mb-1 shrink-0">
          <h2
            className="text-[13.5px] sm:text-[14.5px] tracking-wide font-bold"
            style={{ color: 'var(--ac-dim)' }}
          >
            {bi.name ? `${bi.name} · ` : ''}Lá Số Tử Vi Đẩu Số
          </h2>
        </div>

        {/* Chế độ Bàn 12 cung: cuộn ngang an toàn trên màn nhỏ dưới 640px */}
        <div className={`${mobileView === 'list' ? 'hidden sm:block' : 'block'} lg:flex-1 lg:min-h-0`}>
          <div
            className="overflow-x-auto lg:overflow-y-auto rounded-2xl lg:h-full"
            style={{
              border: '1px solid var(--bdr-med)',
              boxShadow: 'var(--sh-sm)',
            }}
          >
            <div
              className="grid relative min-w-[680px] sm:min-w-0 lg:min-h-full"
              style={{
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                gridTemplateRows: 'repeat(4, minmax(104px, 1fr))',
                gap: '1px',
                background: 'var(--bdr-med)',
              }}
            >
              {ANIMATION_ORDER.map((branch, i) => {
                const [row, col] = BRANCH_GRID_POS[branch];
                const palace = palaceMap[branch];
                if (!palace) return null;
                return (
                  <div
                    key={branch}
                    className="min-w-0"
                    style={{ gridRow: row, gridColumn: col, background: 'var(--bg-0)' }}
                  >
                    <TuviPalaceCell
                      palace={palace}
                      shierShen={{
                        boshi: boshiShenName(li.yearStem, bi.gender, branch),
                        jiangQian: jiangQianShenName(shierShenAnchor, branch),
                        suiQian: suiQianShenName(shierShenAnchor, branch),
                      }}
                      changSheng={getChangShengName(chart, branch)}
                      onClick={() => handlePalaceClick(branch)}
                      onStarClick={star => setInspectedStar({ star, palace })}
                      isSelected={selectedBranch === branch}
                      isSanFang={Boolean(sanFangSet?.has(branch) && selectedBranch !== branch)}
                      delay={i * 0.02}
                      overlayStarSiHua={Object.keys(overlayData).length > 0 ? overlayData : undefined}
                      overlayLabel={overlayLabel}
                      onSiHuaClick={(starName, siHua) => onSiHuaClick?.(starName, siHua, timeView)}
                    />
                  </div>
                );
              })}

              {/* Thiên bàn trung tâm */}
              <div
                className="flex items-center justify-center"
                style={{ gridRow: '2 / 4', gridColumn: '2 / 4', background: 'var(--bg-0)' }}
              >
                {thienBanCenter}
              </div>

              {/* Tam phương tứ chính SVG */}
              <AnimatePresence>
                {sanFangBranches !== null && (
                  <motion.div
                    key={`sf-${selectedBranch}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="pointer-events-none"
                    style={{ position: 'absolute', inset: 0, zIndex: 20 }}
                  >
                    <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
                      {(() => {
                        const p0 = BRANCH_SVG_POS[sanFangBranches[0]];
                        const p1 = BRANCH_SVG_POS[sanFangBranches[1]];
                        const p2 = BRANCH_SVG_POS[sanFangBranches[2]];
                        const p3 = BRANCH_SVG_POS[sanFangBranches[3]];
                        const dash = '6,5';
                        const stroke = 'rgba(59,130,246,0.55)';
                        const sw = '1.5';
                        return (
                          <>
                            <line x1={`${p0[0]}%`} y1={`${p0[1]}%`} x2={`${p1[0]}%`} y2={`${p1[1]}%`} stroke={stroke} strokeWidth={sw} strokeDasharray={dash} strokeLinecap="round" />
                            <line x1={`${p0[0]}%`} y1={`${p0[1]}%`} x2={`${p2[0]}%`} y2={`${p2[1]}%`} stroke={stroke} strokeWidth={sw} strokeDasharray={dash} strokeLinecap="round" />
                            <line x1={`${p2[0]}%`} y1={`${p2[1]}%`} x2={`${p3[0]}%`} y2={`${p3[1]}%`} stroke={stroke} strokeWidth={sw} strokeDasharray={dash} strokeLinecap="round" />
                            <line x1={`${p3[0]}%`} y1={`${p3[1]}%`} x2={`${p0[0]}%`} y2={`${p0[1]}%`} stroke={stroke} strokeWidth={sw} strokeDasharray={dash} strokeLinecap="round" />
                            {[p0, p1, p2, p3].map((pt, idx) => (
                              <circle
                                key={idx}
                                cx={`${pt[0]}%`}
                                cy={`${pt[1]}%`}
                                r="3.5"
                                fill={idx === 0 ? 'rgba(59,130,246,0.9)' : 'rgba(59,130,246,0.45)'}
                              />
                            ))}
                          </>
                        );
                      })()}
                    </svg>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          {mobileView === 'grid' && (
            <div className="sm:hidden text-center text-[11px] mt-1.5" style={{ color: 'var(--tx-3)' }}>
              Vuốt ngang để xem đủ 4 cột hoặc chuyển sang «Danh sách cung»
            </div>
          )}
        </div>

        {/* Chế độ Danh sách cung trên mobile */}
        {mobileView === 'list' && (
          <div className="sm:hidden space-y-2.5">
            <div
              className="rounded-2xl"
              style={{ border: '1px solid var(--bdr-med)', background: 'var(--bg-0)' }}
            >
              {thienBanCenter}
            </div>
            <div className="grid grid-cols-1 gap-2">
              {orderedPalacesList.map(palace => (
                <div
                  key={palace.branch}
                  className="rounded-xl overflow-hidden"
                  style={{ border: '1px solid var(--bdr-med)' }}
                >
                  <TuviPalaceCell
                    palace={palace}
                    shierShen={{
                      boshi: boshiShenName(li.yearStem, bi.gender, palace.branch),
                      jiangQian: jiangQianShenName(shierShenAnchor, palace.branch),
                      suiQian: suiQianShenName(shierShenAnchor, palace.branch),
                    }}
                    changSheng={getChangShengName(chart, palace.branch)}
                    onClick={() => handlePalaceClick(palace.branch)}
                    onStarClick={star => setInspectedStar({ star, palace })}
                    isSelected={selectedBranch === palace.branch}
                    isSanFang={Boolean(sanFangSet?.has(palace.branch) && selectedBranch !== palace.branch)}
                    overlayStarSiHua={Object.keys(overlayData).length > 0 ? overlayData : undefined}
                    overlayLabel={overlayLabel}
                    onSiHuaClick={(starName, siHua) => onSiHuaClick?.(starName, siHua, timeView)}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chú giải Tứ Hóa + Độ sáng */}
        <div className="mt-1 flex items-center justify-center gap-1.5 text-[10.5px] flex-wrap shrink-0">
          {[
            { label: 'Hóa Lộc', cls: isDark ? 'text-emerald-300 border-emerald-400/35' : 'text-emerald-800 border-emerald-600/35' },
            { label: 'Hóa Quyền', cls: isDark ? 'text-sky-300 border-sky-400/35' : 'text-sky-800 border-sky-600/35' },
            { label: 'Hóa Khoa', cls: isDark ? 'text-amber-300 border-amber-400/35' : 'text-amber-800 border-amber-600/35' },
            { label: 'Hóa Kỵ', cls: isDark ? 'text-rose-300 border-rose-400/35' : 'text-rose-800 border-rose-600/35' },
          ].map(item => (
            <span
              key={item.label}
              className={`border px-2 py-px rounded-full font-medium ${item.cls}`}
            >
              {item.label}
            </span>
          ))}
          <span
            className="px-2 py-px rounded-full"
            style={{ color: 'var(--tx-2)', border: '1px solid var(--bdr-med)', background: 'var(--bg-1)' }}
          >
            Độ sáng:{' '}
            <strong className={isDark ? 'text-amber-300' : 'text-amber-700'}>M</strong> Miếu ·{' '}
            <strong className={isDark ? 'text-emerald-300' : 'text-emerald-700'}>V</strong> Vượng ·{' '}
            <strong className={isDark ? 'text-sky-300' : 'text-sky-700'}>Đ/L/Đị</strong> Đắc/Lợi/Địa ·{' '}
            <strong style={{ color: 'var(--tx-1)' }}>B/Bt</strong> Bình/Bất ·{' '}
            <strong className={isDark ? 'text-rose-300' : 'text-rose-700'}>H</strong> Hãm
          </span>
        </div>
      </div>

      {/* Thẻ chi tiết sao nổi trên bàn lá số để không đẩy cao chiều cao trang */}
      {inspectedStar && (
        <div
          data-vi-skip="true"
          className="lg:absolute lg:inset-x-2 lg:bottom-2 lg:z-30 mt-2 lg:mt-0 rounded-2xl p-3.5 text-[12.5px] space-y-2 backdrop-blur-md"
          style={{
            background: isDark ? 'rgba(13, 18, 36, 0.94)' : 'rgba(255, 255, 255, 0.96)',
            border: '1px solid var(--ac-bdr)',
            boxShadow: 'var(--sh-md)',
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[16px] font-bold" style={{ color: 'var(--ac-dim)' }}>
                  {viTerm(inspectedStar.star.name)}
                </span>
                {inspectedStar.star.brightnessRaw && (
                  <span
                    className="text-[12px] px-2 py-0.5 rounded-md border font-medium"
                    style={{
                      borderColor: 'var(--bdr-med)',
                      color: 'var(--tx-0)',
                      background: 'var(--bg-card)',
                    }}
                  >
                    Độ sáng: {viBrightness(inspectedStar.star.brightnessRaw)}
                  </span>
                )}
                {inspectedStar.star.siHua && (
                  <span
                    className="text-[12px] px-2 py-0.5 rounded-md border font-medium"
                    style={{
                      borderColor: 'var(--ac-bdr)',
                      background: 'var(--ac-bg)',
                      color: 'var(--ac-dim)',
                    }}
                  >
                    Hóa {SIHUA_LABEL[inspectedStar.star.siHua] ?? inspectedStar.star.siHua}
                  </span>
                )}
              </div>
              <div className="text-[12px] mt-1" style={{ color: 'var(--tx-2)' }}>
                Cung {viPalaceName(inspectedStar.palace.name)} ·{' '}
                {viTerm(STEMS[inspectedStar.palace.stem] ?? '')}{' '}
                {viTerm(BRANCHES[inspectedStar.palace.branch] ?? '')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInspectedStar(null)}
              className="text-[12px] px-2.5 py-1 rounded-lg font-medium shrink-0"
              style={{ border: '1px solid var(--bdr-med)', color: 'var(--tx-2)' }}
            >
              Đóng
            </button>
          </div>

          {STAR_DESCRIPTIONS[inspectedStar.star.name] && (() => {
            const desc = STAR_DESCRIPTIONS[inspectedStar.star.name];
            return (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[12.5px]" style={{ color: 'var(--tx-1)' }}>
                <div>
                  <span style={{ color: 'var(--tx-3)' }}>Từ khóa: </span>
                  {translateSaoText(desc.keywords)}
                </div>
                <div>
                  <span style={{ color: 'var(--tx-3)' }}>Tính chất: </span>
                  {translateSaoText(desc.nature)}
                </div>
                <div>
                  <span style={{ color: 'var(--tx-3)' }}>Ngũ hành: </span>
                  {translateSaoText(desc.element)}
                </div>
              </div>
            );
          })()}

          {onAskAboutStar && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  onAskAboutStar(inspectedStar.star, inspectedStar.palace);
                  setInspectedStar(null);
                }}
                className="px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors"
                style={{
                  background: 'var(--ac-bg)',
                  border: '1px solid var(--ac-bdr)',
                  color: 'var(--ac-dim)',
                }}
              >
                ✦ Hỏi Antigravity về sao {viTerm(inspectedStar.star.name)} ở cung{' '}
                {viPalaceName(inspectedStar.palace.name)}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
