'use client';
import type React from 'react';
import { useMemo, useState } from 'react';
import { useHydratedTheme } from './useHydratedTheme';
import type { BirthInfo } from '../../lib/ziwei/types';
import {
  findVnProvinceByCode,
  VN_PROVINCES_34,
  type VnBirthFormState,
  vnFormToBirthInfo,
  vnFormToTrueSolarTime,
} from '../../lib/local-agent/vietnam-provinces';

interface TuviBirthFormProps {
  onSubmit: (info: BirthInfo) => void;
  loading?: boolean;
}

const CANH_GIO_VI: Array<{ name: string; range: string }> = [
  { name: 'giờ Tý', range: '23:00–01:00' },
  { name: 'giờ Sửu', range: '01:00–03:00' },
  { name: 'giờ Dần', range: '03:00–05:00' },
  { name: 'giờ Mão', range: '05:00–07:00' },
  { name: 'giờ Thìn', range: '07:00–09:00' },
  { name: 'giờ Tỵ', range: '09:00–11:00' },
  { name: 'giờ Ngọ', range: '11:00–13:00' },
  { name: 'giờ Mùi', range: '13:00–15:00' },
  { name: 'giờ Thân', range: '15:00–17:00' },
  { name: 'giờ Dậu', range: '17:00–19:00' },
  { name: 'giờ Tuất', range: '19:00–21:00' },
  { name: 'giờ Hợi', range: '21:00–23:00' },
];

function isValidGregorianDate(y: number, m: number, d: number): boolean {
  if (!y || !m || !d) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export default function TuviBirthForm({ onSubmit, loading }: TuviBirthFormProps) {
  const { isDark } = useHydratedTheme();

  const [form, setForm] = useState<VnBirthFormState>({
    name: '',
    year: '',
    month: '',
    day: '',
    clockHour: '8',
    clockMinute: '0',
    unknownTime: false,
    provinceCode: '',
    longitude: 105.0,
    gender: 'male',
  });

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const selectedProvince = useMemo(
    () => (form.provinceCode ? findVnProvinceByCode(form.provinceCode) : undefined),
    [form.provinceCode],
  );

  const solarTime = vnFormToTrueSolarTime(form);
  const branch = form.unknownTime ? 0 : solarTime.branch;
  const canhGio = CANH_GIO_VI[branch] ?? CANH_GIO_VI[0];
  const solarClockStr = `${String(solarTime.hour).padStart(2, '0')}:${String(solarTime.minute).padStart(2, '0')}`;

  const y = parseInt(form.year, 10) || 0;
  const m = parseInt(form.month, 10) || 0;
  const d = parseInt(form.day, 10) || 0;

  const errors = {
    year: !form.year
      ? 'Vui lòng chọn năm sinh'
      : y < 1900 || y > 2026
        ? 'Năm sinh từ 1900 đến 2026'
        : '',
    month: !form.month ? 'Vui lòng chọn tháng sinh' : '',
    day: !form.day
      ? 'Vui lòng chọn ngày sinh'
      : form.year && form.month && !isValidGregorianDate(y, m, d)
        ? `Tháng ${m} năm ${y} không có ngày ${d}`
        : '',
  };
  const hasError = Object.values(errors).some(Boolean);
  const showErr = (field: keyof typeof errors) =>
    Boolean((touched[field] || submitAttempted) && errors[field]);

  const steps = [
    !!form.year && !!form.month && !!form.day && !errors.year && !errors.month && !errors.day,
    !!selectedProvince,
    form.unknownTime || (!!form.clockHour && !!form.clockMinute),
    true,
  ];

  const handleProvinceChange = (code: string) => {
    const prov = code ? findVnProvinceByCode(code) : undefined;
    setForm(prev => ({
      ...prev,
      provinceCode: prov?.code ?? '',
      longitude: prov?.longitude ?? 105.0,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    setTouched({ year: true, month: true, day: true });
    if (hasError) return;
    onSubmit(vnFormToBirthInfo(form));
  };

  const inputStyle: React.CSSProperties = {
    background: isDark ? 'rgba(255,255,255,0.05)' : '#fffcf5',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.16)' : 'rgba(184,146,42,0.28)'}`,
    color: 'var(--tx-0)',
    borderRadius: '12px',
    padding: '10px 12px',
    fontSize: '13.5px',
    width: '100%',
    outline: 'none',
    transition: 'border-color 0.15s ease',
  };

  const errorInputStyle: React.CSSProperties = {
    ...inputStyle,
    borderColor: '#ef4444',
  };

  return (
    <form
      data-vi-skip="true"
      onSubmit={handleSubmit}
      className="rounded-3xl p-5 sm:p-7 space-y-4"
      style={{
        background: isDark ? 'rgba(8,16,40,0.86)' : 'rgba(255,255,255,0.95)',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(184,146,42,0.24)'}`,
        boxShadow: 'var(--sh-sm)',
      }}
    >
      <div className="space-y-2">
        <h3
          className="text-center text-[12px] font-semibold tracking-[0.28em] uppercase"
          style={{ color: 'var(--ac-dim)' }}
        >
          ── Nhập ngày giờ sinh ──
        </h3>
        <div className="flex gap-1.5">
          {steps.map((done, idx) => (
            <div
              key={idx}
              className="flex-1 h-0.5 rounded-full transition-colors duration-200"
              style={{
                background: done
                  ? 'var(--ac)'
                  : isDark
                    ? 'rgba(255,255,255,0.1)'
                    : 'rgba(184,146,42,0.2)',
              }}
            />
          ))}
        </div>
      </div>

      {/* Họ tên */}
      <div>
        <label
          htmlFor="vn-birth-name"
          className="block text-[12px] font-medium mb-1.5"
          style={{ color: 'var(--tx-2)' }}
        >
          Họ tên (không bắt buộc)
        </label>
        <input
          id="vn-birth-name"
          type="text"
          placeholder="Nhập họ tên"
          value={form.name}
          onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
          style={inputStyle}
        />
      </div>

      {/* Ngày sinh dương lịch */}
      <div>
        <label className="block text-[12px] font-medium mb-1.5" style={{ color: 'var(--tx-2)' }}>
          Ngày sinh (dương lịch)
        </label>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <select
              aria-label="Năm sinh"
              value={form.year}
              onChange={e => {
                setForm(prev => ({ ...prev, year: e.target.value }));
                setTouched(t => ({ ...t, year: true }));
              }}
              style={showErr('year') ? errorInputStyle : inputStyle}
              required
            >
              <option value="">Năm</option>
              {Array.from({ length: 127 }, (_, i) => 2026 - i).map(yr => (
                <option key={yr} value={String(yr)}>
                  {yr}
                </option>
              ))}
            </select>
            {showErr('year') && (
              <p className="text-[11px] text-rose-500 mt-1">✕ {errors.year}</p>
            )}
          </div>

          <div>
            <select
              aria-label="Tháng sinh"
              value={form.month}
              onChange={e => {
                setForm(prev => ({ ...prev, month: e.target.value }));
                setTouched(t => ({ ...t, month: true }));
              }}
              style={showErr('month') ? errorInputStyle : inputStyle}
              required
            >
              <option value="">Tháng</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map(mo => (
                <option key={mo} value={String(mo)}>
                  Tháng {mo}
                </option>
              ))}
            </select>
            {showErr('month') && (
              <p className="text-[11px] text-rose-500 mt-1">✕ {errors.month}</p>
            )}
          </div>

          <div>
            <select
              aria-label="Ngày sinh"
              value={form.day}
              onChange={e => {
                setForm(prev => ({ ...prev, day: e.target.value }));
                setTouched(t => ({ ...t, day: true }));
              }}
              style={showErr('day') ? errorInputStyle : inputStyle}
              required
            >
              <option value="">Ngày</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map(dy => (
                <option key={dy} value={String(dy)}>
                  Ngày {dy}
                </option>
              ))}
            </select>
            {showErr('day') && (
              <p className="text-[11px] text-rose-500 mt-1">✕ {errors.day}</p>
            )}
          </div>
        </div>
      </div>

      {/* Nơi sinh: 1 dòng chọn duy nhất 34 tỉnh/thành */}
      <div>
        <label
          htmlFor="vn-birth-province"
          className="block text-[12px] font-medium mb-1.5"
          style={{ color: 'var(--tx-2)' }}
        >
          Nơi sinh
        </label>
        <select
          id="vn-birth-province"
          aria-label="Chọn tỉnh / thành phố"
          value={form.provinceCode}
          onChange={e => handleProvinceChange(e.target.value)}
          style={inputStyle}
        >
          <option value="">Chọn tỉnh / thành phố</option>
          {VN_PROVINCES_34.map(p => (
            <option key={p.code} value={p.code}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Giờ sinh */}
      <div>
        <label className="block text-[12px] font-medium mb-1.5" style={{ color: 'var(--tx-2)' }}>
          Giờ sinh
        </label>
        <div
          className="rounded-2xl p-3 space-y-2 transition-opacity"
          style={{
            background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,250,235,0.75)',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(184,146,42,0.2)'}`,
            opacity: form.unknownTime ? 0.45 : 1,
            pointerEvents: form.unknownTime ? 'none' : 'auto',
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Giờ sinh"
              value={form.clockHour}
              onChange={e => setForm(prev => ({ ...prev, clockHour: e.target.value }))}
              style={inputStyle}
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={String(h)}>
                  {String(h).padStart(2, '0')} giờ
                </option>
              ))}
            </select>
            <select
              aria-label="Phút sinh"
              value={form.clockMinute}
              onChange={e => setForm(prev => ({ ...prev, clockMinute: e.target.value }))}
              style={inputStyle}
            >
              {Array.from({ length: 60 }, (_, min) => (
                <option key={min} value={String(min)}>
                  {String(min).padStart(2, '0')} phút
                </option>
              ))}
            </select>
          </div>

          <div className="text-center text-[12px]" style={{ color: 'var(--tx-2)' }}>
            {selectedProvince && solarTime.corrected ? (
              <>
                Giờ mặt trời thực: <strong style={{ color: 'var(--tx-0)' }}>{solarClockStr}</strong> →{' '}
              </>
            ) : (
              <>Canh giờ → </>
            )}
            <strong className="text-[13px]" style={{ color: 'var(--ac-dim)' }}>
              {canhGio.name}
            </strong>{' '}
            <span style={{ color: 'var(--tx-3)' }}>({canhGio.range})</span>
            {solarTime.branch === 0 && solarTime.normalizedMinutes >= 1380 && (
              <span className="block text-[11px] mt-0.5 text-amber-500">
                Giờ Tý muộn (23:00–23:59): theo quy tắc Tam Hợp an sao sang ngày hôm sau.
              </span>
            )}
          </div>
        </div>

        <label
          className="inline-flex items-center gap-2 mt-2 text-[12px] cursor-pointer select-none"
          style={{ color: 'var(--tx-2)' }}
        >
          <input
            type="checkbox"
            checked={form.unknownTime}
            onChange={e => setForm(prev => ({ ...prev, unknownTime: e.target.checked }))}
            className="rounded accent-amber-600"
          />
          <span>Không rõ giờ sinh, lập lá số theo giờ Tý (23:00–01:00)</span>
        </label>
      </div>

      {/* Giới tính */}
      <div>
        <span className="block text-[12px] font-medium mb-1.5" style={{ color: 'var(--tx-2)' }}>
          Giới tính
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setForm(prev => ({ ...prev, gender: 'male' }))}
            className="py-2.5 px-3 rounded-xl text-[13.5px] font-semibold transition-all"
            style={{
              background:
                form.gender === 'male'
                  ? isDark
                    ? 'rgba(37,99,235,0.18)'
                    : 'rgba(37,99,235,0.09)'
                  : isDark
                    ? 'rgba(255,255,255,0.04)'
                    : '#fffcf5',
              border: `1px solid ${
                form.gender === 'male'
                  ? isDark
                    ? 'rgba(96,165,250,0.55)'
                    : 'rgba(37,99,235,0.45)'
                  : 'var(--bdr-med)'
              }`,
              color:
                form.gender === 'male'
                  ? isDark
                    ? '#93c5fd'
                    : '#1d4ed8'
                  : 'var(--tx-2)',
            }}
          >
            ♂ Nam
          </button>

          <button
            type="button"
            onClick={() => setForm(prev => ({ ...prev, gender: 'female' }))}
            className="py-2.5 px-3 rounded-xl text-[13.5px] font-semibold transition-all"
            style={{
              background:
                form.gender === 'female'
                  ? isDark
                    ? 'rgba(236,72,153,0.16)'
                    : 'rgba(236,72,153,0.08)'
                  : isDark
                    ? 'rgba(255,255,255,0.04)'
                    : '#fffcf5',
              border: `1px solid ${
                form.gender === 'female'
                  ? isDark
                    ? 'rgba(244,114,182,0.5)'
                    : 'rgba(219,39,119,0.4)'
                  : 'var(--bdr-med)'
              }`,
              color:
                form.gender === 'female'
                  ? isDark
                    ? '#f9a8d4'
                    : '#be185d'
                  : 'var(--tx-2)',
            }}
          >
            ♀ Nữ
          </button>
        </div>
      </div>

      {/* Nút lập lá số */}
      <button
        type="submit"
        disabled={loading}
        className="w-full py-3.5 px-5 rounded-xl text-[14.5px] font-bold tracking-wide transition-opacity hover:opacity-92 disabled:opacity-50"
        style={{
          background: isDark
            ? 'linear-gradient(135deg, #d4a843, #b88924)'
            : 'linear-gradient(135deg, #b8861e, #986b10)',
          color: isDark ? '#1a1100' : '#ffffff',
        }}
      >
        {loading ? 'Đang lập lá số…' : 'Lập lá số · Giải mã vận mệnh'}
      </button>
    </form>
  );
}
