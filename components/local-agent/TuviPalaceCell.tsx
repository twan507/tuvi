'use client';
import { motion } from 'framer-motion';
import { THUAT_NGU } from '../../i18n-vi/tu-dien/thuat-ngu';
import { BRANCHES, STEMS } from '../../lib/ziwei/constants';
import type { Palace, Star, StarBrightness } from '../../lib/ziwei/types';
import { useHydratedTheme } from './useHydratedTheme';

export interface ShierShenDisplay {
  boshi: string;
  jiangQian: string;
  suiQian: string;
}

interface TuviPalaceCellProps {
  palace: Palace;
  shierShen?: ShierShenDisplay;
  changSheng?: string;
  onClick?: () => void;
  onStarClick?: (star: Star) => void;
  isSelected?: boolean;
  isSanFang?: boolean;
  delay?: number;
  overlayStarSiHua?: Record<string, string>;
  overlayLabel?: string;
  onSiHuaClick?: (starName: string, siHua: string) => void;
}

export function viTerm(zh: string): string {
  return THUAT_NGU[zh] ?? zh;
}

export function viPalaceName(zh: string): string {
  const cleaned = zh.endsWith('宫') ? zh.slice(0, -1) : zh;
  if (zh in THUAT_NGU) return THUAT_NGU[zh];
  if (cleaned in THUAT_NGU) return THUAT_NGU[cleaned];
  return cleaned;
}

const BRIGHTNESS_FULL: Record<string, string> = {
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

const BRIGHTNESS_SHORT: Record<string, string> = {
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

const SIHUA_LABEL: Record<string, string> = {
  禄: 'Lộc',
  权: 'Quyền',
  科: 'Khoa',
  忌: 'Kỵ',
};

export function viBrightness(raw?: StarBrightness): string {
  if (!raw) return '';
  return BRIGHTNESS_FULL[raw] ?? THUAT_NGU[raw] ?? raw;
}

function siHuaPillClass(siHua: string, isDark: boolean): string {
  if (siHua === '禄') {
    return isDark
      ? 'text-emerald-300 bg-emerald-500/15 border-emerald-400/40'
      : 'text-emerald-800 bg-emerald-500/15 border-emerald-600/35';
  }
  if (siHua === '权') {
    return isDark
      ? 'text-sky-300 bg-sky-500/15 border-sky-400/40'
      : 'text-sky-800 bg-sky-500/15 border-sky-600/35';
  }
  if (siHua === '科') {
    return isDark
      ? 'text-amber-300 bg-amber-500/15 border-amber-400/40'
      : 'text-amber-800 bg-amber-500/15 border-amber-600/35';
  }
  if (siHua === '忌') {
    return isDark
      ? 'text-rose-300 bg-rose-500/15 border-rose-400/40'
      : 'text-rose-800 bg-rose-500/15 border-rose-600/35';
  }
  return isDark
    ? 'text-amber-300 bg-amber-500/15 border-amber-400/35'
    : 'text-amber-800 bg-amber-500/15 border-amber-600/35';
}

function brightnessColorClass(raw: StarBrightness | undefined, isDark: boolean): {
  starText: string;
  badge: string;
} {
  switch (raw) {
    case '庙':
      return {
        starText: isDark ? 'text-amber-300' : 'text-amber-700',
        badge: isDark
          ? 'text-amber-200 bg-amber-500/20 border-amber-400/45'
          : 'text-amber-800 bg-amber-500/15 border-amber-600/35',
      };
    case '旺':
      return {
        starText: isDark ? 'text-emerald-300' : 'text-emerald-700',
        badge: isDark
          ? 'text-emerald-200 bg-emerald-500/20 border-emerald-400/40'
          : 'text-emerald-800 bg-emerald-500/15 border-emerald-600/35',
      };
    case '得':
    case '利':
    case '地':
      return {
        starText: isDark ? 'text-sky-300' : 'text-sky-700',
        badge: isDark
          ? 'text-sky-200 bg-sky-500/20 border-sky-400/40'
          : 'text-sky-800 bg-sky-500/15 border-sky-600/35',
      };
    case '陷':
      return {
        starText: isDark ? 'text-rose-300' : 'text-rose-700',
        badge: isDark
          ? 'text-rose-200 bg-rose-500/20 border-rose-400/45'
          : 'text-rose-800 bg-rose-500/15 border-rose-600/35',
      };
    case '不':
      return {
        starText: isDark ? 'text-orange-300' : 'text-orange-700',
        badge: isDark
          ? 'text-orange-200 bg-orange-500/15 border-orange-400/35'
          : 'text-orange-800 bg-orange-500/15 border-orange-600/30',
      };
    default:
      return {
        starText: isDark ? 'text-amber-400' : 'text-amber-700',
        badge: isDark
          ? 'text-slate-200 bg-slate-500/15 border-slate-400/35'
          : 'text-slate-700 bg-slate-500/12 border-slate-500/30',
      };
  }
}

function SiHuaPill({
  siHua,
  isDark,
  overlay,
  label,
  onClick,
}: {
  siHua: string;
  isDark: boolean;
  overlay?: boolean;
  label?: string;
  onClick?: (e: React.MouseEvent) => void;
}) {
  const cls = siHuaPillClass(siHua, isDark);
  return (
    <span
      className={`inline-flex items-center text-[9.5px] px-1.5 py-0.5 rounded-full border leading-none font-bold ml-1 shrink-0 ${cls} ${
        overlay ? 'border-dashed opacity-90' : ''
      } ${onClick ? 'cursor-pointer hover:opacity-100' : ''}`}
      onClick={onClick}
    >
      {overlay && label && <span className="mr-0.5 opacity-80">{label}</span>}
      {SIHUA_LABEL[siHua] ?? siHua}
    </span>
  );
}

export default function TuviPalaceCell({
  palace,
  shierShen,
  changSheng,
  onClick,
  onStarClick,
  isSelected,
  isSanFang,
  delay = 0,
  overlayStarSiHua,
  overlayLabel,
  onSiHuaClick,
}: TuviPalaceCellProps) {
  const { isDark } = useHydratedTheme();

  const {
    branch,
    stem,
    name,
    stars,
    daXianAge,
    isCurrentDaXian,
    isMingGong,
    isShenGong,
    isEmpty,
    borrowedStars,
    selfSihua,
  } = palace;

  const ganzhiVi = `${viTerm(STEMS[stem] ?? '')} ${viTerm(BRANCHES[branch] ?? '')}`.trim();

  const majorStars = stars.filter(s => s.type === 'major');
  const luckyStars = stars.filter(s => s.type === 'lucky');
  const shaStars = stars.filter(s => s.type === 'sha');
  const minorStars = stars.filter(s => s.type === 'minor');

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25, delay, ease: 'easeOut' }}
      onClick={onClick}
      className="relative flex flex-col p-1 xl:p-1.5 cursor-pointer transition-all duration-200 h-full min-w-0 min-h-[100px] lg:min-h-0"
      style={{
        background: isCurrentDaXian
          ? isDark
            ? 'rgba(147,51,234,0.11)'
            : 'rgba(147,51,234,0.06)'
          : isSelected
            ? isDark
              ? 'rgba(37,99,235,0.20)'
              : 'rgba(37,99,235,0.09)'
            : isSanFang
              ? isDark
                ? 'rgba(37,99,235,0.10)'
                : 'rgba(37,99,235,0.05)'
              : isMingGong
                ? 'var(--ac-bg)'
                : 'var(--bg-0)',
        boxShadow: isCurrentDaXian
          ? 'inset 3px 0 0 rgba(147,51,234,0.6)'
          : isSelected
            ? 'inset 0 0 0 1.5px rgba(59,130,246,0.75)'
            : isSanFang
              ? 'inset 0 0 0 1px rgba(59,130,246,0.42)'
              : 'none',
      }}
    >
      {/* Tiêu đề cung gọn: Tên cung · Thân · Can Chi | Tự hóa · Đại hạn */}
      <div className="flex items-baseline justify-between gap-1 mb-0.5 min-w-0 leading-tight">
        <div className="flex items-baseline flex-wrap gap-x-1 gap-y-0 min-w-0">
          <span
            className={`text-[11px] font-semibold tracking-tight ${
              isMingGong
                ? isDark
                  ? 'text-amber-300'
                  : 'text-amber-700'
                : isShenGong
                  ? isDark
                    ? 'text-sky-300'
                    : 'text-sky-700'
                  : ''
            }`}
            style={!isMingGong && !isShenGong ? { color: 'var(--tx-0)' } : undefined}
          >
            {viPalaceName(name)}
          </span>
          {isShenGong && (
            <span
              className={`text-[8.5px] px-1 rounded border leading-tight font-medium shrink-0 ${
                isDark
                  ? 'text-sky-300 border-sky-400/40 bg-sky-500/10'
                  : 'text-sky-800 border-sky-600/35 bg-sky-500/10'
              }`}
            >
              Thân
            </span>
          )}
          <span className="text-[9.5px] font-mono shrink-0" style={{ color: 'var(--tx-3)' }}>
            {ganzhiVi}
          </span>
        </div>
        <div className="flex items-baseline gap-1 shrink-0">
          {selfSihua && selfSihua.length > 0 && (
            <span
              className={`text-[9px] font-medium ${
                isDark ? 'text-amber-300/90' : 'text-amber-700'
              }`}
            >
              {selfSihua.map(s => `↑${SIHUA_LABEL[s.siHua] ?? s.siHua}`).join('')}
            </span>
          )}
          {daXianAge && (
            <span
              className={`text-[10px] font-mono tabular-nums ${
                isCurrentDaXian
                  ? isDark
                    ? 'text-purple-300 font-semibold'
                    : 'text-purple-700 font-semibold'
                  : ''
              }`}
              style={!isCurrentDaXian ? { color: 'var(--tx-3)' } : undefined}
            >
              {daXianAge[0]}–{daXianAge[1]}
            </span>
          )}
        </div>
      </div>

      {/* Chính tinh kèm ĐỘ SÁNG đầy đủ */}
      <div className="flex flex-col gap-0.5 min-w-0">
        {majorStars.length === 0 && (
          <div className="leading-tight">
            <span className="text-[10.5px] italic block" style={{ color: 'var(--tx-3)' }}>
              Vô chính diệu
            </span>
            {isEmpty && borrowedStars && borrowedStars.length > 0 && (
              <span
                className="text-[9.5px] italic block leading-tight"
                style={{ color: 'var(--ac-dim)' }}
              >
                mượn {borrowedStars.map(viTerm).join(' · ')}
              </span>
            )}
          </div>
        )}
        {majorStars.map(star => {
          const overlaySiHua = overlayStarSiHua?.[star.name];
          const colors = brightnessColorClass(star.brightnessRaw, isDark);
          const brightFull = viBrightness(star.brightnessRaw);
          return (
            <div
              key={star.name}
              className="flex items-center flex-wrap gap-y-0.5 min-w-0"
              onClick={e => {
                e.stopPropagation();
                onStarClick?.(star);
              }}
            >
              <span
                className={`text-[12.5px] sm:text-[13px] leading-tight font-bold tracking-tight cursor-pointer hover:underline ${colors.starText}`}
                title={`${viTerm(star.name)}${brightFull ? ` — ${brightFull}` : ''}`}
              >
                {viTerm(star.name)}
              </span>
              {brightFull && (
                <span
                  className={`text-[9px] leading-none px-1 py-0.5 rounded border ml-1 font-semibold shrink-0 ${colors.badge}`}
                  title={`Độ sáng: ${brightFull}`}
                >
                  {brightFull}
                </span>
              )}
              {star.siHua && <SiHuaPill siHua={star.siHua} isDark={isDark} />}
              {overlaySiHua && (
                <SiHuaPill
                  siHua={overlaySiHua}
                  isDark={isDark}
                  overlay
                  label={overlayLabel}
                  onClick={e => {
                    e.stopPropagation();
                    onSiHuaClick?.(star.name, overlaySiHua);
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Phụ tinh (Cát tinh · Sát tinh · Tạp tinh) gom gọn giữ đủ màu phân biệt */}
      {(luckyStars.length > 0 || shaStars.length > 0 || minorStars.length > 0) && (
        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0 mt-0.5 leading-tight">
          {luckyStars.map(s => {
            const overlaySiHua = overlayStarSiHua?.[s.name];
            const brShort = s.brightnessRaw
              ? BRIGHTNESS_SHORT[s.brightnessRaw] ?? s.brightnessRaw
              : '';
            const brFull = viBrightness(s.brightnessRaw);
            return (
              <span
                key={`lucky-${s.name}`}
                className={`inline-flex items-center text-[9.5px] sm:text-[10px] leading-tight ${
                  isDark ? 'text-sky-300' : 'text-sky-700'
                }`}
                title={brFull ? `${viTerm(s.name)} — ${brFull}` : viTerm(s.name)}
              >
                {viTerm(s.name)}
                {brShort && (
                  <span className="text-[8.5px] opacity-80 ml-0.5">({brShort})</span>
                )}
                {s.siHua && <SiHuaPill siHua={s.siHua} isDark={isDark} />}
                {overlaySiHua && (
                  <SiHuaPill
                    siHua={overlaySiHua}
                    isDark={isDark}
                    overlay
                    label={overlayLabel}
                    onClick={e => {
                      e.stopPropagation();
                      onSiHuaClick?.(s.name, overlaySiHua);
                    }}
                  />
                )}
              </span>
            );
          })}
          {shaStars.map(s => {
            const brShort = s.brightnessRaw
              ? BRIGHTNESS_SHORT[s.brightnessRaw] ?? s.brightnessRaw
              : '';
            const brFull = viBrightness(s.brightnessRaw);
            return (
              <span
                key={`sha-${s.name}`}
                className={`inline-flex items-center text-[9.5px] sm:text-[10px] leading-tight ${
                  isDark ? 'text-rose-300' : 'text-rose-700'
                }`}
                title={brFull ? `${viTerm(s.name)} — ${brFull}` : viTerm(s.name)}
              >
                {viTerm(s.name)}
                {brShort && (
                  <span className="text-[8.5px] opacity-85 ml-0.5">({brShort})</span>
                )}
                {s.siHua && <SiHuaPill siHua={s.siHua} isDark={isDark} />}
              </span>
            );
          })}
          {minorStars.map(s => {
            const brShort = s.brightnessRaw
              ? BRIGHTNESS_SHORT[s.brightnessRaw] ?? s.brightnessRaw
              : '';
            const brFull = viBrightness(s.brightnessRaw);
            return (
              <span
                key={`minor-${s.name}`}
                className="inline-flex items-center text-[9.5px] sm:text-[10px] leading-tight"
                style={{ color: 'var(--tx-2)' }}
                title={brFull ? `${viTerm(s.name)} — ${brFull}` : viTerm(s.name)}
              >
                {viTerm(s.name)}
                {brShort ? ` (${brShort})` : ''}
                {s.siHua && <SiHuaPill siHua={s.siHua} isDark={isDark} />}
              </span>
            );
          })}
        </div>
      )}

      {/* Chân cung: 12 thần & Vòng Trường Sinh trên 1 hàng gọn */}
      {(shierShen || changSheng) && (
        <div
          className="flex items-baseline justify-between gap-1 mt-auto pt-0.5 text-[9px] leading-tight"
          style={{ borderTop: '1px dashed var(--bdr-med)', color: 'var(--tx-3)' }}
        >
          {shierShen ? (
            <div className="flex items-baseline flex-wrap gap-x-1 gap-y-0 min-w-0">
              <span
                data-shier-shen="boshi"
                className={isDark ? 'text-violet-300/90' : 'text-violet-700'}
              >
                {viTerm(shierShen.boshi)}
              </span>
              <span data-shier-shen="jiangQian">{viTerm(shierShen.jiangQian)}</span>
              <span data-shier-shen="suiQian">{viTerm(shierShen.suiQian)}</span>
            </div>
          ) : (
            <span />
          )}
          {changSheng && (
            <span
              className="text-[9px] font-semibold text-right shrink-0"
              style={{ color: 'var(--ac-dim)' }}
            >
              {changSheng}
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
}
