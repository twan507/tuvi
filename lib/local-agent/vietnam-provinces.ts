/**
 * Danh sách 34 tỉnh, thành phố trực thuộc Trung ương của Việt Nam sau sáp nhập
 * (Nghị quyết 202/2025/QH15), sắp xếp chuẩn A→Z theo tiếng Việt, kèm kinh độ trung tâm
 * để quy đổi giờ mặt trời thực trên múi giờ Việt Nam (UTC+7 / kinh tuyến gốc 105°Đ).
 */
import {
  calculateTrueSolarTime,
  resolveZiweiDayOffset,
  shiftGregorianDate,
} from '../ziwei/true-solar-time';
import type { BirthInfo } from '../ziwei/types';

export const VN_UTC_OFFSET_MINUTES = 420; // UTC+7 (105°E)

export interface VnProvince {
  code: string;
  name: string;
  longitude: number;
  isMunicipality?: boolean;
}

export interface VnBirthFormState {
  name: string;
  year: string;
  month: string;
  day: string;
  clockHour: string;
  clockMinute: string;
  unknownTime: boolean;
  provinceCode: string;
  longitude: number;
  gender: 'male' | 'female';
}

const RAW_VN_PROVINCES_34: VnProvince[] = [
  { code: 'an-giang', name: 'An Giang', longitude: 105.43 },
  { code: 'bac-ninh', name: 'Bắc Ninh', longitude: 106.07 },
  { code: 'ca-mau', name: 'Cà Mau', longitude: 105.15 },
  { code: 'cao-bang', name: 'Cao Bằng', longitude: 106.25 },
  { code: 'can-tho', name: 'Cần Thơ (TP)', longitude: 105.78, isMunicipality: true },
  { code: 'da-nang', name: 'Đà Nẵng (TP)', longitude: 108.22, isMunicipality: true },
  { code: 'dak-lak', name: 'Đắk Lắk', longitude: 108.04 },
  { code: 'dien-bien', name: 'Điện Biên', longitude: 103.02 },
  { code: 'dong-nai', name: 'Đồng Nai', longitude: 106.82 },
  { code: 'dong-thap', name: 'Đồng Tháp', longitude: 106.36 },
  { code: 'gia-lai', name: 'Gia Lai', longitude: 109.22 },
  { code: 'ha-noi', name: 'Hà Nội (TP)', longitude: 105.85, isMunicipality: true },
  { code: 'ha-tinh', name: 'Hà Tĩnh', longitude: 105.90 },
  { code: 'hai-phong', name: 'Hải Phòng (TP)', longitude: 106.68, isMunicipality: true },
  { code: 'ho-chi-minh', name: 'Hồ Chí Minh (TP)', longitude: 106.70, isMunicipality: true },
  { code: 'hue', name: 'Huế (TP)', longitude: 107.59, isMunicipality: true },
  { code: 'hung-yen', name: 'Hưng Yên', longitude: 106.05 },
  { code: 'khanh-hoa', name: 'Khánh Hòa', longitude: 109.19 },
  { code: 'lai-chau', name: 'Lai Châu', longitude: 103.47 },
  { code: 'lang-son', name: 'Lạng Sơn', longitude: 106.76 },
  { code: 'lao-cai', name: 'Lào Cai', longitude: 104.90 },
  { code: 'lam-dong', name: 'Lâm Đồng', longitude: 108.44 },
  { code: 'nghe-an', name: 'Nghệ An', longitude: 105.68 },
  { code: 'ninh-binh', name: 'Ninh Bình', longitude: 105.97 },
  { code: 'phu-tho', name: 'Phú Thọ', longitude: 105.40 },
  { code: 'quang-ngai', name: 'Quảng Ngãi', longitude: 108.80 },
  { code: 'quang-ninh', name: 'Quảng Ninh', longitude: 107.07 },
  { code: 'quang-tri', name: 'Quảng Trị', longitude: 106.62 },
  { code: 'son-la', name: 'Sơn La', longitude: 103.91 },
  { code: 'tay-ninh', name: 'Tây Ninh', longitude: 106.41 },
  { code: 'thai-nguyen', name: 'Thái Nguyên', longitude: 105.84 },
  { code: 'thanh-hoa', name: 'Thanh Hóa', longitude: 105.78 },
  { code: 'tuyen-quang', name: 'Tuyên Quang', longitude: 105.21 },
  { code: 'vinh-long', name: 'Vĩnh Long', longitude: 105.97 },
];

export const VN_PROVINCES_34: VnProvince[] = [...RAW_VN_PROVINCES_34].sort((a, b) =>
  a.name.localeCompare(b.name, 'vi'),
);

export function findVnProvinceByCode(code: string): VnProvince | undefined {
  return VN_PROVINCES_34.find(p => p.code === code);
}

export function vnFormToTrueSolarTime(
  form: Pick<
    VnBirthFormState,
    'year' | 'month' | 'day' | 'clockHour' | 'clockMinute' | 'provinceCode' | 'longitude'
  >,
) {
  return calculateTrueSolarTime({
    year: parseInt(form.year, 10) || 0,
    month: parseInt(form.month, 10) || 0,
    day: parseInt(form.day, 10) || 0,
    clockHour: parseInt(form.clockHour, 10) || 0,
    clockMinute: parseInt(form.clockMinute, 10) || 0,
    longitude: form.provinceCode ? form.longitude : undefined,
    utcOffsetMinutes: VN_UTC_OFFSET_MINUTES,
  });
}

export function vnFormToBirthInfo(form: VnBirthFormState): BirthInfo {
  const inputYear = parseInt(form.year, 10) || 0;
  const inputMonth = parseInt(form.month, 10) || 0;
  const inputDay = parseInt(form.day, 10) || 0;
  const inputClockHour = parseInt(form.clockHour, 10) || 0;
  const inputClockMinute = parseInt(form.clockMinute, 10) || 0;

  let y = inputYear;
  let m = inputMonth;
  let d = inputDay;
  let hour = 0;

  if (!form.unknownTime) {
    const solar = vnFormToTrueSolarTime(form);
    hour = solar.branch;
    const dayOffset = resolveZiweiDayOffset(solar);
    if (dayOffset !== 0 && solar.dateValid) {
      ({ year: y, month: m, day: d } = shiftGregorianDate({ year: y, month: m, day: d }, dayOffset));
    }
  }

  const prov = form.provinceCode ? findVnProvinceByCode(form.provinceCode) : undefined;

  return {
    year: y,
    month: m,
    day: d,
    hour,
    gender: form.gender,
    name: form.name.trim() || undefined,
    province: prov?.name,
    longitude: prov ? prov.longitude : undefined,
    ...(!form.unknownTime
      ? {
          origInput: {
            year: inputYear,
            month: inputMonth,
            day: inputDay,
            clockHour: inputClockHour,
            clockMinute: inputClockMinute,
          },
        }
      : {}),
  };
}
