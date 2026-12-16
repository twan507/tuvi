/**
 * Từ điển câu nguyên văn (zh -> vi) tổng hợp cho toàn giao diện.
 * Các cụm theo chuyên mục được tách sang dia-danh.ts, sao.ts, cach-cuc.ts, trang-chu.ts.
 * Luôn dùng dấu kiểu cũ: Hóa, Hỏa, Thủy, Hỷ, Kỵ, Quý.
 */
import { CAU_CACH_CUC } from './cach-cuc';
import { CAU_DIA_DANH } from './dia-danh';
import { CAU_SAO } from './sao';
import { CAU_TRANG_CHU } from './trang-chu';
import { CAU_TRANG_KHAC } from './trang-khac';

const CAU_CHART: Record<string, string> = {
  // ── app/layout.tsx ──
  '紫微命盘 · 倪海厦正宗紫微斗数':
    'Lá số Tử Vi · Tử Vi Đẩu Số chính tông Nghê Hải Hạ',
  '基于倪海厦正宗紫微斗数体系，AI深度解读您的命盘格局、大限流年、感情事业财富健康全方位解析':
    'Lập và luận giải lá số Tử Vi Đẩu Số theo hệ thống Nghê Hải Hạ: cách cục, đại hạn, lưu niên, tình cảm, sự nghiệp, tài lộc và sức khỏe.',

  // ── app/chart/page.tsx ──
  '紫微斗数排盘': 'Lập lá số Tử Vi',
  '输入出生年月日时，开源排盘引擎即时生成命盘。':
    'Nhập ngày giờ sinh, bộ máy mã nguồn mở sẽ lập lá số ngay.',
  '（本页为引擎 Demo，完整商业版界面不在开源范围；排盘内核完全开放。）':
    '(Trang này là bản thử nghiệm của bộ máy lập lá số; giao diện thương mại đầy đủ không thuộc phạm vi mã nguồn mở, còn lõi lập lá số được mở hoàn toàn.)',
  '← 重新起盘': '← Lập lá số mới',

  // ── components/BirthForm.tsx ──
  '── 输入生辰八字 ──': '── Nhập ngày giờ sinh ──',
  '姓名（可选）': 'Họ tên (không bắt buộc)',
  '请输入姓名': 'Nhập họ tên',
  '出生日期（公历）': 'Ngày sinh (dương lịch)',
  '年份': 'Năm',
  '月份': 'Tháng',
  '日期': 'Ngày',
  '请选择出生年份': 'Vui lòng chọn năm sinh',
  '年份范围：1900–2026': 'Năm sinh hợp lệ: 1900–2026',
  '请选择月份': 'Vui lòng chọn tháng sinh',
  '请选择日期': 'Vui lòng chọn ngày sinh',
  '出生地点（用于真太阳时校正）': 'Nơi sinh (hiệu chỉnh giờ mặt trời thực · có Việt Nam)',
  '省份 / 直辖市': 'Tỉnh / Thành phố',
  '城市': 'Thành phố / Quận',
  '先选省份': 'Chọn tỉnh trước',
  '（请选择城市）': '(Vui lòng chọn thành phố)',
  '· 经度': '· Kinh độ',
  '°E · 总时差': '°E · Tổng chênh lệch',
  '分钟': 'phút',
  '（含均时差）': ' (đã tính phương trình thời gian)',
  '* 倪海厦批命用真太阳时，建议填写出生地以自动校正时辰':
    '* Thầy Nghê Hải Hạ luận mệnh theo giờ mặt trời thực; nên chọn nơi sinh để tự động hiệu chỉnh canh giờ.',
  '出生时间（北京时间）': 'Giờ sinh (giờ VN nếu chọn Việt Nam · giờ Bắc Kinh nếu chọn TQ)',
  '时': 'giờ',
  '分': 'phút',
  '真太阳时 →': 'Giờ mặt trời thực →',
  '不知道出生时间，以子时（23:00–01:00）起盘':
    'Không rõ giờ sinh, lập lá số theo giờ Tý (23:00–01:00)',
  '时辰不详': 'Không rõ giờ sinh',
  '性别': 'Giới tính',
  '♂ 男': '♂ Nam',
  '♀ 女': '♀ Nữ',
  '紫微起盘中…': 'Đang lập lá số…',
  '立即起盘 · 解命运密码': 'Lập lá số · Giải mã vận mệnh',

  // ── components/ChartBoard.tsx, PalaceCell.tsx, TimeNav.tsx ──
  '紫微斗数命盘': 'Lá số Tử Vi Đẩu Số',
  '当前大限': 'Đại hạn hiện tại',
  '点击宫位看三方四正': 'Bấm vào một cung để xem Tam Phương Tứ Chính',
  '空宫': 'Vô chính diệu',
  '空宫（借对宫）': 'Vô chính diệu (mượn đối cung)',
  '命': 'Mệnh',
  '身': 'Thân',
  '限': 'ĐH ',
  '年': 'LN ',
  '岁': 'tuổi',
  '闰': 'nhuận ',
  '本命': 'Bản mệnh',
  '大限': 'Đại hạn',
  '流年': 'Lưu niên',

  // ── components/ChartSummary.tsx & PatternsCard.tsx ──
  '命格总览': 'Tổng quan mệnh cách',
  '命宫主星': 'Chính tinh cung Mệnh',
  '性格特质': 'Đặc điểm tính cách',
  '五行局 · 当前大限': 'Ngũ Hành Cục · Đại hạn hiện tại',
  '本命四化': 'Tứ Hóa bản mệnh',
  '格局识别': 'Nhận diện cách cục',
  '格局识别（严格古书条件）': 'Nhận diện cách cục (theo chuẩn cổ thư)',
  '必须': 'Điều kiện bắt buộc',
  '加分': 'Điểm cộng',
  '破格': 'Phá cách',
  '出处 ·': 'Xuất xứ ·',
  '大限运程': 'Vận trình đại hạn',

  // ── Nature & Keywords của getMingGongSummary (lib/ziwei/patterns.ts) ──
  '帝王星': 'Đế tinh',
  '智慧星': 'Sao trí tuệ',
  '贵人星': 'Quý nhân tinh',
  '财帛星': 'Tài tinh',
  '福德星': 'Phúc tinh',
  '桃花星': 'Đào hoa tinh',
  '财库星': 'Sao tài khố',
  '财富星': 'Tài tinh',
  '是非星': 'Sao thị phi',
  '印绶星': 'Ấn thụ tinh',
  '荫庇星': 'Ấm tinh',
  '将帅星': 'Tướng tinh',
  '变动星': 'Sao biến động',
  '尊贵': 'Tôn quý',
  '独立': 'Độc lập',
  '领导': 'Lãnh đạo',
  '智慧': 'Trí tuệ',
  '机变': 'Linh hoạt',
  '善谋': 'Giỏi mưu lược',
  '阳刚': 'Cương trực',
  '官贵': 'Quan quý',
  '慷慨': 'Khẳng khái',
  '财富': 'Tài lộc',
  '刚毅': 'Cương nghị',
  '果断': 'Quyết đoán',
  '温和': 'Ôn hòa',
  '享福': 'Hưởng phúc',
  '随缘': 'Tùy duyên',
  '才艺': 'Tài hoa',
  '桃花': 'Đào hoa',
  '多变': 'Biến hóa',
  '财库': 'Tài khố',
  '稳重': 'Điềm đạm',
  '保守': 'Thận trọng',
  '柔美': 'Dịu dàng',
  '细腻': 'Tinh tế',
  '欲望': 'Tham vọng',
  '多才': 'Đa tài',
  '善辩': 'Khéo biện luận',
  '多思': 'Hay suy nghĩ',
  '口才': 'Khẩu tài',
  '辅佐': 'Phò tá',
  '行政': 'Hành chính',
  '稳健': 'Vững vàng',
  '荫护': 'Che chở',
  '医药': 'Y dược',
  '长辈': 'Trưởng bối',
  '果决': 'Quả quyết',
  '孤克': 'Cô khắc',
  '开创': 'Khai phá',
  '变动': 'Biến động',
  '破旧': 'Đột phá',

  // ── components/InsightPanel.tsx ──
  '命格': 'Tổng quan',
  '感情': 'Tình cảm',
  '事业': 'Sự nghiệp',
  '财运': 'Tài lộc',
  '健康': 'Sức khỏe',
  '性格': 'Tính cách',
  '命格解读生成中…': 'Đang tạo luận giải…',
  '命理解读': 'Luận giải lá số',
  '继续追问，如：今年适合换工作吗？': 'Hỏi tiếp, ví dụ: Năm nay có nên đổi việc không?',
  '追问': 'Hỏi tiếp',

  // ── components/ChatPanel.tsx ──
  'AI 命盘解读': 'Luận giải lá số AI',
  '倪海厦正宗紫微斗数 · 智慧解析': 'Tử Vi Đẩu Số chính tông Nghê Hải Hạ · Luận giải chuyên sâu',
  '命盘已生成，可直接提问': 'Đã lập xong lá số, bạn có thể đặt câu hỏi ngay',
  '或从下方选择常见问题开始解读': 'hoặc chọn câu hỏi gợi ý bên dưới để bắt đầu luận giải',
  '命理师 ·': 'Luận giải ·',
  '输入问题，如：我的感情运势如何？': 'Nhập câu hỏi, ví dụ: Tình cảm của tôi thế nào?',
  '解读': 'Luận giải',
  '我的整体命格如何？性格特点是什么？': 'Tổng quan lá số và nét tính cách nổi bật của tôi ra sao?',
  '我的感情婚姻运势如何？': 'Vận trình tình cảm và hôn nhân của tôi thế nào?',
  '我的事业财运如何？适合什么方向？': 'Sự nghiệp và tài lộc của tôi ra sao, hợp hướng nào?',
  '我现在的大限运势如何？': 'Đại hạn hiện tại của tôi diễn biến thế nào?',
  '我的健康需要注意什么？': 'Sức khỏe của tôi cần lưu ý những gì?',
  '今年的流年运势如何？': 'Vận trình lưu niên năm nay của tôi thế nào?',
};

export const CAU: Record<string, string> = {
  ...CAU_DIA_DANH,
  ...CAU_SAO,
  ...CAU_CACH_CUC,
  ...CAU_TRANG_CHU,
  ...CAU_TRANG_KHAC,
  ...CAU_CHART,
};

/** Các thông báo lỗi giao diện bên trong khung tin nhắn trợ lý (vẫn dịch dù thuộc khung luận giải). */
export const UI_ERROR_CAU: Record<string, string> = {
  '开源版不含 AI 解读接口（/api/interpret），需要你自己实现后才能用，详见 README「快速开始」。排盘本身不需要任何 API Key。':
    'Bản mã nguồn mở không kèm cổng AI luận giải (/api/interpret); bạn cần tự triển khai để dùng (xem mục Khởi chạy nhanh trong README). Việc lập lá số không cần API Key.',
  '解读失败，请稍后重试。': 'Luận giải thất bại, vui lòng thử lại sau.',
  '解读失败，请检查API配置或稍后重试。':
    'Luận giải thất bại, vui lòng kiểm tra cấu hình API hoặc thử lại sau.',
};
