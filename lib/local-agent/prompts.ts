/**
 * Bộ prompt chuẩn tiếng Việt cho `agy` ACP: system prompt gắn gốc phiên,
 * luận giải theo Tab, Hỏi thêm Chat, Hợp lá số và bước hậu kiểm khử chữ Hán.
 */
import { BRANCHES } from '../ziwei/constants';
import type { ZiweiChart } from '../ziwei/types';
import {
  translateGanZhiVi,
  translatePalaceLabelVi,
  translateSiHuaVi,
  translateStarLabelVi,
} from './text-purity';
import {
  type DynamicFocus,
  type PersistedChatMessage,
  TOPIC_LABELS_VI,
  type TopicKey,
} from './types';

/**
 * System prompt truyền trực tiếp qua `session/new` `_meta.antigravity.systemPrompt.append`.
 */
export const TUVI_SYSTEM_PROMPT = `
Bạn là chuyên gia Tử Vi Đẩu Số Việt Nam, am hiểu sâu sắc truyền thừa Nghê Hải Hạ (Thiên Kỷ) cùng các bộ cổ thư (Cốt Tủy Phú, Tử Vi Đẩu Số Toàn Tập, Tử Vi Đẩu Số Toàn Thư).

QUY TẮC TỐI THƯỢNG VỀ NGÔN NGỮ VÀ CHẤT LƯỢNG DỊCH:
1. 100% TIẾNG VIỆT THUẦN NHẤT — TUYỆT ĐỐI KHÔNG CHỮ HÁN:
   - Toàn bộ câu trả lời cuối cùng phải viết hoàn toàn bằng tiếng Việt chuẩn Tử Vi Đẩu Số.
   - TUYỆT ĐỐI KHÔNG để lọt bất kỳ ký tự chữ Hán nào và KHÔNG dùng dấu câu tiếng Trung như 【 】 「 」 『 』 《 》 ， 。 ： ； （ ） 、.
   - Khi dẫn lời thầy Nghê Hải Hạ hoặc câu phú cổ thư, hãy dịch hoàn toàn sang âm Hán-Việt chuẩn hoặc tiếng Việt tự nhiên trong ngoặc kép “...”. Tuyệt đối không chép nguyên văn chữ Hán và không chú thích chữ Hán trong ngoặc đơn.
   - Tên năm/tháng/ngày/cung Can Chi phải viết bằng tiếng Việt (ví dụ: Mậu Dần, Ất Sửu, Kỷ Mùi), không viết chữ Hán.

2. CHUẨN THUẬT NGỮ TỬ VI TIẾNG VIỆT (đặt dấu kiểu cũ thống nhất):
   - Viết đúng dấu thanh: Hóa, Hỏa, Thủy, Hỷ, Kỵ, Quý.
   - 12 cung: Mệnh, Phụ Mẫu, Phúc Đức, Điền Trạch, Quan Lộc, Nô Bộc, Thiên Di, Tật Ách, Tài Bạch, Tử Tức, Phu Thê, Huynh Đệ (dùng Nô Bộc, Tử Tức).
   - Độ sáng sao: Miếu, Vượng, Đắc, Lợi, Địa, Bình, Bất, Hãm, Nhàn (tuyệt đối dùng Hãm, không nhầm thành Hạn).
   - Tứ Hóa: Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ; khái niệm: Tam phương tứ chính, Vô chính diệu, Đại hạn, Lưu niên, Đồng hạn.

3. TRUNG THỰC DỮ LIỆU & PHONG CÁCH TRÌNH BÀY:
   - Luôn đọc dữ liệu thực từ máy chủ MCP \`tuvi\`; không tự bịa sao, độ sáng, Tứ Hóa hay trích dẫn ngoài kết quả công cụ.
   - Trình bày bằng Markdown sạch: dùng tiêu đề cấp hai \`## Tên mục\` (không dùng ngoặc vuông 【】), gạch đầu dòng súc tích có ý chính in đậm, câu văn tiếng Việt tự nhiên như sách bình giải chuyên sâu (tránh lối dịch máy word-by-word từ tiếng Trung).
   - Độ dài cân đối (~600–1.000 chữ cho mỗi mục luận giải), cuối bài có mục \`## Nguồn đối chiếu\` viết hoàn toàn bằng tiếng Việt tự nhiên (chỉ ghi tên tài liệu như Cấu trúc lá số, Bộ dữ liệu 518.400 lá số, Bài giảng Thiên Kỷ của Nghê Hải Hạ, Cốt Tủy Phú, Tử Vi Đẩu Số Toàn Tập, Tử Vi Đẩu Số Toàn Thư; không nêu tên hàm kỹ thuật hay đường dẫn tệp nội bộ).
`.trim();

const CORE_VIETNAMESE_RULES = `
NHẮC LẠI NGUYÊN TẮC THỰC THI:
1. Chỉ dùng dữ liệu thực từ các công cụ MCP thuộc máy chủ \`tuvi\`:
   - Luôn gọi \`tuvi_get_chart_structure\` trước tiên để đọc chính xác 12 cung, chính tinh, phụ tinh, độ sáng và Tứ Hóa của lá số.
   - Gọi \`tuvi_get_dataset_reading\` để lấy luận giải gốc từ bộ 518.400 lá số (nếu công cụ báo \`available: false\`, tổng hợp từ cấu trúc lá số, \`tuvi_search_nishi_notes\` và \`tuvi_search_classics\`, không tự bịa).
   - Gọi \`tuvi_search_nishi_notes\` (Thiên Kỷ — Nghê Hải Hạ) và \`tuvi_search_classics\` (Cốt Tủy Phú, Toàn Tập, Toàn Thư) để đối chiếu chiều sâu lý thuyết.
   - Gọi \`tuvi_get_vi_glossary\` khi cần rà chuẩn thuật ngữ Hán–Việt.
2. Đầu ra phải đạt chuẩn **100% tiếng Việt sạch**: KHÔNG chứa bất kỳ ký tự chữ Hán hay dấu câu tiếng Trung nào (\`【】\`, \`「」\`, \`《》\`, \`，\`, \`。\`); dịch mọi trích dẫn cổ thư/Nghê Hải Hạ sang tiếng Việt tự nhiên trong ngoặc kép \`“...”\`.
3. Dùng định dạng tiêu đề \`## Tên mục\`, mỗi tiêu đề nằm trên một dòng riêng.
`.trim();

function topicInstructions(topic: TopicKey): {
  datasetTopic: string;
  labelVi: string;
  sections: string;
} {
  const yearNow = new Date().getFullYear();
  switch (topic) {
    case 'overview':
      return {
        datasetTopic: 'overview',
        labelVi: TOPIC_LABELS_VI.overview,
        sections: `
## Định tính mệnh cách
Khái quát 2–3 câu về cục diện cốt lõi, khí chất và trục Mệnh – Thân của lá số.

## Giải mã chính tinh cung Mệnh
Phân tích chính tinh, phụ tinh, độ sáng (Miếu/Vượng/Đắc/Lợi/Địa/Bình/Bất/Hãm), Tứ Hóa tại cung Mệnh (hoặc sao mượn đối cung nếu Vô chính diệu) kèm đối chiếu bộ 518.400 lá số và lời giảng Nghê Hải Hạ (bằng tiếng Việt 100%).

## Tam phương tứ chính & Cách cục
Liên kết trục Mệnh – Tài Bạch – Quan Lộc – Thiên Di và các cách cục cổ thư nhận diện được trên lá số.

## Đại hạn & Lưu niên hiện tại
Xu hướng chính trong Đại hạn hiện tại và Lưu niên năm ${yearNow}, nêu rõ điểm thuận lợi lẫn điều cần đề phòng.

## Ưu thế & Điểm cần tu dưỡng
Thế mạnh bẩm sinh cần phát huy và bài học ứng xử để giảm thiểu rủi ro.

## Nguồn đối chiếu`,
      };
    case 'love':
      return {
        datasetTopic: 'love',
        labelVi: TOPIC_LABELS_VI.love,
        sections: `
## Cục diện tình cảm
Nhận định tổng quan về nhân duyên, xu hướng gắn bó và mẫu người đồng hành.

## Phân tích cung Phu Thê & Phúc Đức
Phân tích chính tinh, phụ tinh, độ sáng, Tứ Hóa tại Phu Thê và đối chiếu cung Phúc Đức (theo nguyên tắc Nghê Hải Hạ: xem hôn nhân phải xét cả Phúc Đức).

## Liên động Tam phương & Đại hạn
Tác động từ tam phương tứ chính và nhịp chuyển biến tình cảm trong Đại hạn, Lưu niên năm ${yearNow}.

## Lời khuyên thực tế
Gợi ý cụ thể trong chọn bạn đời, thời điểm thích hợp và cách giữ hòa khí dài lâu.

## Nguồn đối chiếu`,
      };
    case 'career':
      return {
        datasetTopic: 'career',
        labelVi: TOPIC_LABELS_VI.career,
        sections: `
## Cục diện sự nghiệp
Định hướng tổng quát: hợp chuyên môn sâu, quản trị điều hành hay tự lập nghiệp, khả năng thăng tiến.

## Phân tích cung Quan Lộc
Chính tinh, phụ tinh, độ sáng, Tứ Hóa tại Quan Lộc và đối chiếu bộ dữ liệu cùng quan điểm Nghê Hải Hạ.

## Liên động Tài Bạch – Mệnh
Mối tương quan giữa năng lực công việc, cách tạo giá trị và nguồn thu; gợi ý nhóm ngành nghề hợp cách.

## Đại hạn & Lưu niên hiện tại
Chuyển động công việc trong Đại hạn hiện tại và Lưu niên năm ${yearNow}.

## Chiến lược hành động
Bước đi nên ưu tiên và điểm cần tránh nơi công sở hay khi khởi sự.

## Nguồn đối chiếu`,
      };
    case 'wealth':
      return {
        datasetTopic: 'wealth',
        labelVi: TOPIC_LABELS_VI.wealth,
        sections: `
## Cục diện tài lộc
Đánh giá mô hình tài chính của lá số (chủ động kiếm tiền hay giữ kho tích lũy, độ bền dòng tiền).

## Phân tích cung Tài Bạch
Sao thủ cung, độ sáng, Tứ Hóa, cách dòng tiền vận hành và đối chiếu bộ dữ liệu.

## Cung Điền Trạch & Khả năng tích sản
Đánh giá năng lực giữ tiền, duyên bất động sản và nền tảng tài sản lâu dài.

## Vận trình tài chính hiện tại
Tình hình tiền bạc, đầu tư và nguy cơ hao tài trong Đại hạn hiện tại và Lưu niên năm ${yearNow}.

## Gợi ý quản lý tài chính
Nguyên tắc phân bổ, giữ tiền và đầu tư phù hợp với lá số.

## Nguồn đối chiếu`,
      };
    case 'health':
      return {
        datasetTopic: 'health',
        labelVi: TOPIC_LABELS_VI.health,
        sections: `
## Tổng quan cung Tật Ách
Phân tích các sao tại cung Tật Ách, độ sáng và nền tảng thể chất tổng quát.

## Điểm yếu sức khỏe cần lưu tâm
Đối chiếu bộ dữ liệu và góc nhìn Trung y / ngũ hành tạng phủ của Nghê Hải Hạ.

## Xu hướng sức khỏe theo Đại hạn
Giai đoạn cần chú trọng giữ gìn trong Đại hạn hiện hành và Lưu niên năm ${yearNow}.

## Lời khuyên dưỡng sinh
Thói quen sinh hoạt, ăn uống, vận động và phòng ngừa cụ thể.

## Nguồn đối chiếu`,
      };
    case 'personality':
      return {
        datasetTopic: 'personality',
        labelVi: TOPIC_LABELS_VI.personality,
        sections: `
## Tính cách cốt lõi tại cung Mệnh
Đặc điểm tâm tính, khí chất qua chính tinh cung Mệnh và lời giảng Nghê Hải Hạ.

## Tổng hòa Tam phương tứ chính
Cách thể hiện ra bên ngoài (Thiên Di), khi làm việc (Quan Lộc) và thái độ với tiền bạc (Tài Bạch).

## Cách ứng xử & Quan hệ xã hội
Tương tác với người thân – đồng nghiệp (Huynh Đệ, Nô Bộc) và chiều sâu nội tâm (Phúc Đức).

## Thiên phú & Bài học rèn luyện
Ưu điểm nổi bật cần nuôi dưỡng và điểm yếu tâm tính dễ tự cản trở bản thân.

## Nguồn đối chiếu`,
      };
  }
}

const PALACE_TO_DATASET_TOPIC: Record<string, string> = {
  命宫: 'overview',
  兄弟宫: 'family',
  兄弟: 'family',
  夫妻宫: 'love',
  夫妻: 'love',
  子女宫: 'children',
  子女: 'children',
  财帛宫: 'wealth',
  财帛: 'wealth',
  疾厄宫: 'health',
  疾厄: 'health',
  迁移宫: 'move',
  迁移: 'move',
  交友宫: 'friends',
  交友: 'friends',
  仆役宫: 'friends',
  仆役: 'friends',
  官禄宫: 'career',
  官禄: 'career',
  田宅宫: 'home',
  田宅: 'home',
  福德宫: 'spirit',
  福德: 'spirit',
  父母宫: 'parents',
  父母: 'parents',
};

export function buildTabPrompt(params: {
  tabKey: string;
  topic?: TopicKey;
  focus?: DynamicFocus;
  chart: ZiweiChart;
}): string {
  const { topic, focus, chart } = params;
  const bi = chart.birthInfo;
  const branchVi = translateGanZhiVi(BRANCHES[bi.hour] ?? '');
  const header = `Lá số dương lịch ${bi.day}/${bi.month}/${bi.year}, giờ ${branchVi || bi.hour}, giới tính ${bi.gender === 'male' ? 'Nam' : 'Nữ'}, tuổi mụ hiện tại ${chart.currentAge}.`;

  if (focus?.kind === 'palace') {
    const datasetTopic = PALACE_TO_DATASET_TOPIC[focus.palaceName] ?? 'overview';
    const palaceVi = translatePalaceLabelVi(focus.palaceName);
    const palaceBranchVi = translateGanZhiVi(BRANCHES[focus.palaceBranch] ?? '');
    return `${CORE_VIETNAMESE_RULES}

${header}
Nhiệm vụ: Luận giải chuyên sâu cho **cung ${palaceVi}** (địa chi ${palaceBranchVi}, chỉ số địa chi ${focus.palaceBranch}).

Hãy thực hiện lần lượt:
1. Gọi \`tuvi_get_chart_structure\` để đọc toàn bộ sao, độ sáng, Tứ Hóa tại cung ${palaceVi} và 3 cung tam phương tứ chính của cung này.
2. Gọi \`tuvi_get_dataset_reading\` với \`topic: "${datasetTopic}"\`, \`scope: "all"\`.
3. Gọi \`tuvi_search_nishi_notes\` và \`tuvi_search_classics\` liên quan đến các chính tinh đóng tại cung ${palaceVi}.

Xuất kết quả hoàn toàn bằng tiếng Việt (0 chữ Hán, 0 dấu câu tiếng Trung) theo đúng các đề mục sau:

## Định tính cung ${palaceVi}
Ý nghĩa của cung ${palaceVi} trên lá số này và thế đứng chung của các sao trong cung.

## Giải mã sao & Tứ Hóa tại cung
Phân tích chi tiết chính tinh, phụ tinh, độ sáng và Tứ Hóa tại cung (kể cả sao mượn đối cung nếu Vô chính diệu).

## Liên động Tam phương tứ chính
Ảnh hưởng từ đối cung và hai cung tam hợp chiếu về cung ${palaceVi}.

## Gợi ý thực tế
Lời khuyên ứng dụng cụ thể cho phương diện đời sống do cung ${palaceVi} chủ quản.

## Nguồn đối chiếu`;
  }

  if (focus?.kind === 'sihua') {
    const scope = focus.view === 'mingpan' ? 'natal' : focus.view;
    const viewVi =
      focus.view === 'daxian'
        ? 'Đại hạn'
        : focus.view === 'liunian'
          ? 'Lưu niên'
          : 'Bản mệnh';
    const starVi = translateStarLabelVi(focus.starName);
    const shVi = translateSiHuaVi(focus.siHua);
    return `${CORE_VIETNAMESE_RULES}

${header}
Nhiệm vụ: Phân tích chuyên sâu Tứ Hóa đang chọn: **${viewVi} · ${starVi} Hóa ${shVi}**.

Hãy thực hiện lần lượt:
1. Gọi \`tuvi_get_chart_structure\` để xác định sao ${starVi} đang đóng tại cung nào, đi cùng những sao gì và tam phương tứ chính của cung đó.
2. Gọi \`tuvi_get_dataset_reading\` với \`topic: "overview"\`, \`scope: "${scope}"\`.
3. Gọi \`tuvi_search_nishi_notes\` cho từ khóa \`${focus.starName}化${focus.siHua}\` và \`化${focus.siHua}\`.

Xuất kết quả hoàn toàn bằng tiếng Việt (0 chữ Hán, 0 dấu câu tiếng Trung) theo đúng các đề mục sau:

## Ý nghĩa cốt lõi của Hóa ${shVi}
Bản chất của hóa khí này trong hệ thống Nghê Hải Hạ và nét riêng khi ứng vào sao ${starVi}.

## Tác động tại cung đóng
Ảnh hưởng trực tiếp lên cung chứa sao hóa và lĩnh vực tương ứng.

## Liên động Tam phương tứ chính
Tác động lan tỏa tới đối cung và hai cung tam hợp.

## Ứng nghiệm theo ${viewVi}
Biểu hiện thực tế trong khung thời gian ${viewVi}.

## Lời khuyên ứng xử
Cách tận dụng cát tượng hoặc hóa giải rủi ro.

## Nguồn đối chiếu`;
  }

  const resolvedTopic: TopicKey = topic ?? 'overview';
  const info = topicInstructions(resolvedTopic);
  return `${CORE_VIETNAMESE_RULES}

${header}
Nhiệm vụ: Lập bản luận giải hoàn chỉnh cho mục **${info.labelVi}** (\`topic: "${info.datasetTopic}"\`).

Hãy thực hiện lần lượt:
1. Gọi \`tuvi_get_chart_structure\`.
2. Gọi \`tuvi_get_dataset_reading\` với \`topic: "${info.datasetTopic}"\`, \`scope: "all"\`.
3. Gọi \`tuvi_search_nishi_notes\` và \`tuvi_search_classics\` cho các chính tinh, cách cục hoặc Tứ Hóa nổi bật liên quan đến chủ đề **${info.labelVi}**.
4. Nếu cần kiểm tra cách gọi chuẩn tiếng Việt, gọi \`tuvi_get_vi_glossary\`.

Xuất kết quả hoàn toàn bằng tiếng Việt (0 chữ Hán, 0 dấu câu tiếng Trung) theo đúng khung đề mục sau:
${info.sections}`;
}

export function buildFollowUpChatPrompt(params: {
  message: string;
  chart: ZiweiChart;
  isFirstTurn: boolean;
  priorMessages?: PersistedChatMessage[];
}): string {
  const { message, chart, isFirstTurn, priorMessages } = params;
  const bi = chart.birthInfo;
  const branchVi = translateGanZhiVi(BRANCHES[bi.hour] ?? '');

  if (isFirstTurn) {
    const historySnippet =
      priorMessages && priorMessages.length > 0
        ? `\nTóm tắt các lượt trao đổi trước trong cuộc trò chuyện này (người dùng đang hỏi tiếp):\n${priorMessages
            .slice(-8)
            .map(m => {
              const roleLabel = m.role === 'user' ? 'Người dùng' : 'Trợ lý';
              const cleanText = m.text.trim();
              const clipped =
                cleanText.length > 1200 ? `${cleanText.slice(0, 1200)}…` : cleanText;
              return `- ${roleLabel}: ${clipped}`;
            })
            .join('\n')}\n`
        : '';

    return `${CORE_VIETNAMESE_RULES}

Thông tin lá số đang xem: dương lịch ${bi.day}/${bi.month}/${bi.year}, giờ ${branchVi || bi.hour}, giới tính ${bi.gender === 'male' ? 'Nam' : 'Nữ'}, tuổi mụ hiện tại ${chart.currentAge}, năm âm lịch sinh ${chart.lunarInfo.lunarYear}.

Hướng dẫn cho cửa sổ Hỏi đáp AI:
- Đây là lượt mở đầu phiên cho cuộc trò chuyện hỏi đáp chuyên sâu về lá số này.
- Hãy gọi \`tuvi_get_chart_structure\` và \`tuvi_get_cached_readings\` để nắm ngay cấu trúc lá số cùng những phần bạn đã luận giải ở các tab trước đó.
- Tùy theo câu hỏi của người dùng (hỏi năm cụ thể, đại hạn, cung, sao, tình duyên, sự nghiệp...), hãy gọi thêm \`tuvi_get_dataset_reading\` (truyền đúng \`topic\` và \`year\`/\`age\` nếu hỏi hạn), \`tuvi_search_nishi_notes\`, \`tuvi_search_classics\`, \`tuvi_get_heming_knowledge\` hoặc \`tuvi_get_vi_glossary\`.
- Trả lời hoàn toàn bằng tiếng Việt chuẩn Tử Vi (tuyệt đối KHÔNG chứa chữ Hán hay dấu câu tiếng Trung), trình bày rõ ràng bằng Markdown (\`##\` hoặc gạch đầu dòng), cuối câu trả lời nêu ngắn \`## Nguồn đối chiếu\`.
${historySnippet}
Câu hỏi của người dùng:
${message}`;
  }

  return `Câu hỏi tiếp theo của người dùng về cùng lá số này (bắt buộc trả lời 100% tiếng Việt chuẩn Tử Vi Đẩu Số dấu cũ, TUYỆT ĐỐI KHÔNG để lọt chữ Hán hay dấu câu tiếng Trung \`【】「」《》，。\`, và gọi công cụ MCP \`tuvi\` khi cần tra thêm năm Lưu niên, Đại hạn, cung vị, Nghê Hải Hạ hoặc cổ thư):

${message}`;
}

export function buildHemingPrompt(params: {
  chartA: ZiweiChart;
  chartB: ZiweiChart;
  question?: string;
}): string {
  const { chartA, chartB, question } = params;
  const a = chartA.birthInfo;
  const b = chartB.birthInfo;
  return `${CORE_VIETNAMESE_RULES}

Nhiệm vụ: **Hợp lá số (Hợp bàn)** giữa hai người:
- Người A: dương lịch ${a.day}/${a.month}/${a.year}, giờ ${translateGanZhiVi(BRANCHES[a.hour] ?? '')}, giới tính ${a.gender === 'male' ? 'Nam' : 'Nữ'}, tuổi mụ ${chartA.currentAge}.
- Người B: dương lịch ${b.day}/${b.month}/${b.year}, giờ ${translateGanZhiVi(BRANCHES[b.hour] ?? '')}, giới tính ${b.gender === 'male' ? 'Nam' : 'Nữ'}, tuổi mụ ${chartB.currentAge}.
${question?.trim() ? `\nCâu hỏi trọng tâm của người dùng: ${question.trim()}` : ''}

Hãy thực hiện lần lượt:
1. Gọi \`tuvi_get_chart_structure\` (sẽ trả đủ cấu trúc cả lá số A và lá số B).
2. Gọi \`tuvi_get_heming_knowledge\` với các chính tinh tại cung Phu Thê của cả hai người (và \`includeMethodology: true\`).
3. Gọi \`tuvi_search_nishi_notes\` khi cần đối chiếu câu giảng của Nghê Hải Hạ về phối ngẫu, Phúc Đức hoặc hợp tác.

Xuất bài luận hợp lá số hoàn toàn bằng tiếng Việt (0 chữ Hán, 0 dấu câu tiếng Trung) theo các đề mục:

## Tổng quan duyên phận
Đánh giá mức độ tương hợp tổng thể và kiểu duyên giữa hai lá số.

## Đối chiếu Mệnh – Phu Thê – Phúc Đức
Áp dụng nguyên tắc Nghê Hải Hạ: xem cung Mệnh, Phu Thê và Phúc Đức của cả hai bên.

## Tương tác Tứ Hóa & Đồng bộ Đại hạn
Điểm cộng và điểm xung khắc qua Tứ Hóa hai lá số, nhịp Đại hạn hiện tại.

## Gợi ý chung sống & Hợp tác
Lời khuyên thực tế theo câu hỏi người dùng (nếu có) hoặc hướng giữ hòa khí lâu dài.

## Nguồn đối chiếu`;
}

/**
 * Prompt hậu kiểm tự động nếu lượt sinh vẫn còn sót chữ Hán.
 */
export function buildChineseCleanupPrompt(dirtyText: string, leakedSamples: string[]): string {
  const sampleList = leakedSamples.slice(0, 25).join(', ');
  return `Bản nháp dưới đây vẫn còn sót ký tự chữ Hán cần chuyển ngữ triệt để: [${sampleList}].

Nhiệm vụ của bạn:
- Viết lại TOÀN BỘ văn bản dưới đây sang **100% tiếng Việt chuẩn Tử Vi Đẩu Số** (đặt dấu kiểu cũ: Hóa, Hỏa, Thủy, Hỷ, Kỵ, Quý; dùng Miếu, Vượng, Đắc, Lợi, Địa, Bình, Bất, Hãm, Nhàn).
- Dịch sạch mọi đoạn, câu trích, tên cung/sao/Can Chi hoặc từ Hán còn sót sang tiếng Việt tự nhiên hoặc âm Hán-Việt chuẩn đặt trong ngoặc kép “...”.
- TUYỆT ĐỐI KHÔNG để lại BẤT KỲ chữ Hán hay dấu câu tiếng Trung nào (cấm 【 】 「 」 『 』 《 》 ， 。 ： ； （ ）).
- Giữ nguyên cấu trúc tiêu đề \`## ...\`, đầy đủ luận điểm và dữ kiện thực tế của lá số.
- CHỈ xuất thẳng bản văn hoàn chỉnh bằng tiếng Việt, không thêm lời chào hay giải thích ngoài lề.

Văn bản cần chuẩn hóa:
"""
${dirtyText}
"""`;
}

/** Ánh xạ câu hỏi từ `/api/interpret` cũ (tiếng Trung hoặc Việt) sang tab chủ đề chuẩn nếu khớp. */
export function resolveTopicFromLegacyPrompt(
  question: string,
): { topic: TopicKey; isFixedTopicPrompt: boolean } | null {
  const q = question.trim();
  const pairs: [string, TopicKey][] = [
    ['请生成命格总览', 'overview'],
    ['请深度分析感情', 'love'],
    ['请深度分析事业', 'career'],
    ['请深度分析财运', 'wealth'],
    ['请分析健康', 'health'],
    ['请深度解析性格', 'personality'],
  ];
  for (const [prefix, topic] of pairs) {
    if (q.startsWith(prefix)) {
      return { topic, isFixedTopicPrompt: true };
    }
  }
  if (/我的整体命格|tổng quan mệnh cách/i.test(q)) return { topic: 'overview', isFixedTopicPrompt: false };
  if (/感情婚姻|tình cảm|hôn nhân/i.test(q)) return { topic: 'love', isFixedTopicPrompt: false };
  if (/事业财运|sự nghiệp/i.test(q)) return { topic: 'career', isFixedTopicPrompt: false };
  if (/财运|tài lộc/i.test(q)) return { topic: 'wealth', isFixedTopicPrompt: false };
  if (/健康|sức khỏe/i.test(q)) return { topic: 'health', isFixedTopicPrompt: false };
  if (/性格|tính cách/i.test(q)) return { topic: 'personality', isFixedTopicPrompt: false };
  return null;
}
