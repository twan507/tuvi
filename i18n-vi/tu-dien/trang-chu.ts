/**
 * Từ điển câu giao diện trang chủ (app/page.tsx) — Giai đoạn 2.
 * Các khóa đa dòng được chuẩn hóa qua normalizeZhKey() trong overlay.ts.
 * Luôn dùng dấu kiểu cũ: Hóa, Hỏa, Thủy, Hỷ, Kỵ, Quý.
 */

export const CAU_TRANG_CHU: Record<string, string> = {
  // ── Thanh điều hướng & chuyển theme ──
  '切换亮色主题': 'Chuyển sang giao diện sáng',
  '切换暗色主题': 'Chuyển sang giao diện tối',
  '暗色': 'Tối',
  '亮色': 'Sáng',
  '紫微命盘': 'Lá số Tử Vi',
  '合盘': 'Hợp lá số',
  '立即起盘': 'Lập lá số ngay',

  // ── Hero ──
  '紫微斗数 · 倪海厦体系': 'Tử Vi Đẩu Số · Hệ thống Nghê Hải Hạ',
  '紫微为门 · 天地人为路 · 倪海厦为师': 'Tử Vi mở lối · Thiên Địa Nhân làm đường · Học theo thầy Nghê Hải Hạ',
  'AI 答疑 · 知行合一': 'Giải đáp thông minh · Tri hành hợp nhất',
  '输入出生年月日时，生成专属紫微斗数命盘 — 后续天纪、地纪、人纪学习模块陆续开放。':
    'Nhập ngày giờ sinh để lập lá số Tử Vi Đẩu Số của riêng bạn — các chuyên đề Thiên Kỷ, Địa Kỷ và Nhân Kỷ sẽ tiếp tục mở rộng.',
  '探索更多': 'Khám phá thêm',

  // ── Triết lý mở đầu ──
  '命 · 运 · 观': 'Mệnh · Vận · Quan',
  '提前窥探命运的意义': 'Ý nghĩa của việc chiêm nghiệm vận mệnh từ sớm',
  '不在于预知未来': 'không nằm ở chuyện đoán trước tương lai,',
  '而在于不断认识自己': 'mà ở chỗ không ngừng thấu hiểu chính mình',
  '最终书写属于自己的人生剧本': 'để tự tay viết nên kịch bản cuộc đời mình.',

  // ── 4 học phần (Timeline) ──
  '倪师方法论 · 渐次展开': 'Phương pháp luận thầy Nghê · Từng bước mở ra',
  '从紫微入门，逐步开放天纪 / 地纪 / 人纪学习模块':
    'Bắt đầu từ Tử Vi Đẩu Số, từng bước mở rộng sang các học phần Thiên Kỷ, Địa Kỷ và Nhân Kỷ',
  '紫微': 'Tử Vi',
  '14 主星 · 13 宫位 · AI 解读': '14 chính tinh · 13 phương diện · Luận giải chuyên sâu',
  '5 月': 'Tháng 5',
  '天纪': 'Thiên Kỷ',
  '紫微 · 周易 · 奇门遁甲': 'Tử Vi · Chu Dịch · Kỳ Môn Độn Giáp',
  '6 月': 'Tháng 6',
  '地纪': 'Địa Kỷ',
  '倪师未竟之业 · 后辈补注': 'Tâm huyết dang dở của thầy Nghê · Hậu bối chú giải',
  '遗稿研读': 'Nghiên cứu di cảo',
  '人纪': 'Nhân Kỷ',
  '内经 · 伤寒 · 金匮 · 针灸': 'Nội Kinh · Thương Hàn · Kim Quỹ · Châm Cứu',
  '7 月': 'Tháng 7',

  // ── 4 nhóm tính năng (FEATURES) ──
  '排盘体系': 'Hệ thống an sao',
  '倪海厦正宗\n紫微斗数': 'Tử Vi Đẩu Số\nchính tông Nghê Hải Hạ',
  '非简化版，严格遵循倪海厦老师传承': 'Bản đầy đủ, bám sát nghiêm ngặt truyền thừa của thầy Nghê Hải Hạ',
  '纳音五行局起盘，不采用网络简化算法':
    'Lập cục theo Ngũ Hành Nạp Âm chuẩn cổ pháp, không dùng công thức giản lược',
  '命宫逆数生时、身宫顺数生时，严格对齐教学规则':
    'An cung Mệnh nghịch hành, cung Thân thuận hành theo giờ sinh, đúng quy tắc giảng dạy',
  '十四主星与四化飞星按原法推演，结构完整可复核':
    '14 chính tinh và Tứ Hóa suy diễn theo nguyên pháp, cấu trúc đầy đủ để đối chiếu',
  '倪海厦排盘法': 'Phép lập lá số Nghê Hải Hạ',

  '命盘呈现': 'Hiển thị lá số',
  '完整十四主星\n四化飞星': 'Trọn bộ 14 chính tinh\nvà Tứ Hóa',
  '结构清晰，一眼看懂主轴与重点': 'Bố cục mạch lạc, nhìn một lượt nắm ngay trục chính và trọng tâm',
  '十四主星完整入宫，主星关系清楚可读':
    '14 chính tinh an đủ vào 12 cung, mối liên hệ giữa các sao rõ ràng dễ đọc',
  '辅星与煞星同屏呈现，避免关键信息缺失':
    'Hiển thị đồng thời phụ tinh, cát tinh và sát tinh để không bỏ sót dữ kiện then chốt',
  '庙旺利陷亮度分级，快速识别强弱':
    'Phân cấp độ sáng Miếu, Vượng, Đắc, Lợi, Bình, Bất, Hãm giúp nhận diện nhanh cường nhược',
  '点击任意主星即可查看倪海厦老师对该星的详细解读':
    'Bấm vào từng sao để xem luận giải chi tiết theo hệ thống Nghê Hải Hạ',
  '紫微系': 'Hệ Tử Vi',
  '天府系': 'Hệ Thiên Phủ',
  '四化飞星': 'Tứ Hóa',

  'AI 解读': 'Luận giải chuyên sâu',
  '深度解盘\n不止于算': 'Luận giải sâu sắc\nkhông dừng ở con số',
  '倪海厦体系知识库 × Claude AI': 'Kho tri thức Nghê Hải Hạ × Bộ máy luận giải thông minh',
  '命格分析：从命宫主星出发，结合三方四正，给出全面的性格与人生格局判断':
    'Phân tích mệnh cách: đi từ chính tinh cung Mệnh kết hợp Tam Phương Tứ Chính để đánh giá toàn diện tính cách và bố cục cuộc đời',
  '六大维度解读：事业方向、感情婚姻、财运模式、健康注意、家庭关系、子女缘分':
    'Luận giải 6 phương diện: sự nghiệp, tình cảm hôn nhân, tài lộc, sức khỏe, gia đạo và con cái',
  '大限流年追踪：当前10年大限重点、今年流年宫位的具体提示与行动建议':
    'Theo dõi đại hạn và lưu niên: trọng tâm đại hạn 10 năm hiện tại cùng gợi ý hành động cho năm nay',
  '自由追问：针对你的命盘直接提问，「今年能换工作吗」「什么时候结婚运最好」':
    'Hỏi đáp trực tiếp trên lá số của bạn, như “Năm nay có nên đổi việc không?” hay “Khi nào vận hôn nhân tốt nhất?”',
  '我今年的事业运势如何？': 'Vận sự nghiệp năm nay của tôi thế nào?',
  '命宫天机化禄，今年大限走官禄宫，三方有左辅相助，事业有贵人提携，适合主动拓展…':
    'Cung Mệnh có Thiên Cơ Hóa Lộc, năm nay vận đi vào Quan Lộc, tam phương có Tả Phù trợ giúp nên dễ gặp quý nhân nâng đỡ, rất hợp chủ động mở rộng…',
  '什么时候感情运最好？': 'Khi nào vận tình cảm tốt nhất?',

  '自动检测\n命盘格局': 'Tự động nhận diện\ncách cục lá số',
  '从星曜组合中发现你的命中注定': 'Nhận ra cấu trúc nổi bật từ tổ hợp các tinh diệu trên lá số',
  '自动识别11种经典格局：紫府同宫、杀破狼格、机月同梁、廉相格、武曲七杀等':
    'Tự động nhận diện các cách cục kinh điển: Tử Phủ đồng cung, Sát Phá Tham, Cơ Nguyệt Đồng Lương, Liêm Tướng cách, Vũ Khúc Thất Sát…',
  '辅弼夹命、日月夹命等特殊格局精准检测，并给出倪海厦体系下的标准解读':
    'Nhận diện chính xác các cách giáp cung như Tả Hữu giáp Mệnh, Nhật Nguyệt giáp Mệnh kèm diễn giải chuẩn mực',
  '四化入命宫迁移宫的特殊状况自动标注，提示需关注的人生议题':
    'Tự động đánh dấu các trường hợp Tứ Hóa nhập Mệnh hay Thiên Di để lưu tâm các chủ đề trọng yếu',
  '格局按吉凶等级分层展示，让你一目了然自己命盘中的优势与挑战':
    'Phân tầng cách cục theo mức độ cát – hung rõ ràng, giúp thấy ngay thế mạnh và thử thách của bản thân',
  '化忌入命': 'Hóa Kỵ nhập Mệnh',
  '行政印绶之格': 'Cách cục hành chính ấn thụ',
  '开创进取之命': 'Cách cục khai phá tiến thủ',
  '需关注心理课题': 'Cần lưu tâm nội tâm và thử thách',
  '自动识别 11 种经典格局': 'Tự động nhận diện các cách cục kinh điển',

  // ── Thiên · Địa · Nhân ──
  '天 · 地 · 人': 'Thiên · Địa · Nhân',
  '倪海厦老师的核心命运观：命运从来不是人生的全部。':
    'Quan niệm cốt lõi của thầy Nghê Hải Hạ: lá số chưa bao giờ là toàn bộ cuộc đời.',
  '他将影响人生的力量分为三个同等重要的维度。':
    'Thầy chia các yếu tố định hình số phận thành ba phương diện ngang nhau.',
  '天': 'Thiên',
  '先天命运': 'Thiên mệnh bẩm sinh',
  '紫微斗数所揭示的，是一个人的先天命盘格局——出生时间决定的星曜布局、五行局数、命宫主星。这只是命运的三分之一，是人生的底色，而非全貌。':
    'Tử Vi Đẩu Số phản ánh bố cục lá số bẩm sinh — vị trí sao, Ngũ Hành Cục và chính tinh cung Mệnh được xác định từ giờ sinh. Đó chỉ là 1/3 bức tranh, là nền tảng ban đầu chứ không phải toàn bộ cuộc đời.',
  '命盘 · 星曜 · 五行': 'Lá số · Tinh diệu · Ngũ Hành',
  '地': 'Địa',
  '地理环境': 'Hoàn cảnh địa lý',
  '你所在的地理环境、城市、国家、风水格局，乃至家庭背景与社会结构，共同构成了命运的第二个维度。同一命盘，生在不同地方，际遇可以天壤之别。':
    'Môi trường sống, vùng đất, quốc gia, phong thủy cư trú cho tới nền tảng gia đình và bối cảnh xã hội tạo nên chiều kích thứ hai. Cùng một lá số nhưng sinh trưởng ở hai nơi khác nhau có thể cho ra hai hành trình khác hẳn.',
  '地域 · 风水 · 环境': 'Vùng đất · Phong thủy · Môi trường',
  '人': 'Nhân',
  '人心意念': 'Tâm niệm và nỗ lực',
  '个人的意志、心态、选择与行动，才是改变命运最主动的力量。倪师强调：了解命盘是为了更好地做人，而不是坐等命运安排。精进自己，是最强的破局之道。':
    'Ý chí, tâm thế, lựa chọn và hành động của mỗi người mới là lực lượng chủ động nhất để xoay chuyển vận mệnh. Thầy Nghê nhấn mạnh: xem lá số để sống tốt hơn, chứ không phải ngồi chờ an bài.',
  '意志 · 选择 · 行动': 'Ý chí · Lựa chọn · Hành động',
  '「命运不是人生的全部，加上地理位置和人念，才是。」':
    '“Mệnh chưa phải tất cả cuộc đời; cộng thêm hoàn cảnh địa lý và tâm niệm con người mới thành toàn cục.”',
  '— 倪海厦': '— Nghê Hải Hạ',

  // ── Giới thiệu thầy Nghê Hải Hạ ──
  '倪海厦老师': 'Thầy Nghê Hải Hạ',
  '当代华人圈最具影响力的中医与术数大家之一':
    'Một trong những bậc thầy Đông y và thuật số có ảnh hưởng sâu rộng nhất đương đại',
  '美国汉唐中医学院创办人 ·「人纪」「天纪」两大教学体系传世':
    'Nhà sáng lập Học viện Trung y Hán Đường (Hoa Kỳ) · Để lại hai hệ thống giảng dạy “Nhân Kỷ” và “Thiên Kỷ”',
  '生于': 'Sinh năm',
  '1954年': '1954',
  '台湾': 'Đài Loan',
  '离世': 'Qua đời',
  '2012年': '2012',
  '1月31日 · 享年58': '31/1 · hưởng thọ 58 tuổi',
  '传承': 'Truyền thừa',
  '经方中医 · 易经': 'Đông y Kinh phương · Kinh Dịch',

  // Các mảnh tách bởi <strong> / <em> trong tiểu sử (chuẩn hóa bỏ khoảng trắng giữa chữ Hán)
  '生平履历': 'Tiểu sử',
  '：倪海厦先生（1954–2012）出生于台湾，早年师承多位中医名家，专研经方派（《伤寒论》传承）。中年赴美行医，在美国创立':
    ': Ông Nghê Hải Hạ (1954–2012) sinh tại Đài Loan, thuở trẻ theo học nhiều danh y và chuyên sâu phái Kinh phương (truyền thừa Thương Hàn Luận). Trung niên sang Hoa Kỳ hành nghề và sáng lập ',
  '汉唐中医学院': 'Học viện Trung y Hán Đường',
  '，二十余年间系统传授中医与传统术数。2012 年 1 月 31 日因肝癌在台湾离世，享年 58 岁。':
    ', suốt hơn hai mươi năm giảng dạy hệ thống Đông y cùng thuật số cổ truyền. Ngày 31/1/2012 ông qua đời vì ung thư gan tại Đài Loan, hưởng thọ 58 tuổi.',

  '教学体系': 'Hệ thống giảng dạy',
  '：倪师将毕生所学整理为两大公开教学系列。':
    ': Thầy Nghê đúc kết sở học cả đời thành hai bộ giáo trình công khai.',
  '「人纪」': '“Nhân Kỷ”',
  '涵盖《针灸大成》《神农本草经》《黄帝内经》《伤寒论》《金匮要略》——这是「人之纪」，奠定中医学习的完整路径；':
    ' gồm Châm Cứu Đại Thành, Thần Nông Bản Thảo Kinh, Hoàng Đế Nội Kinh, Thương Hàn Luận và Kim Quỹ Yếu Lược — vạch lộ trình trọn vẹn cho người học Đông y; ',
  '「天纪」': '“Thiên Kỷ”',
  '涵盖紫微斗数与《易经》——这是「天之纪」，是术数研究的体系化成果。两者相合，是倪师留给后世最完整的传承。':
    ' gồm Tử Vi Đẩu Số và Kinh Dịch — kết tinh nghiên cứu thuật số một cách có hệ thống. Hai bộ hợp lại tạo thành di sản học thuật hoàn chỉnh nhất thầy để lại.',

  '紫微立场': 'Lập trường Tử Vi',
  '：倪师在紫微斗数上明确属': ': Về Tử Vi Đẩu Số, thầy Nghê theo rõ ',
  '南派三合派': 'Nam phái Tam Hợp',
  '，主张「以命宫为本、以三方四正为用、以四化为纲」。他在《天纪》课程中明言：「':
    ', chủ trương lấy cung Mệnh làm gốc, Tam Phương Tứ Chính làm dụng, Tứ Hóa làm giềng mối. Trong bài giảng Thiên Kỷ, thầy nói rõ: “',
  '飞星（四化）飞来飞去太复杂，不搞这个，毕竟大道至简':
    'Phi tinh bay tới bay lui quá rườm rà, không đi theo lối đó, bởi đại đạo chí giản',
  '」——这一立场将其与繁琐的飞星派清晰区分。':
    '” — quan điểm này phân định rạch ròi với lối phi tinh phức tạp.',

  '治学态度': 'Phương pháp học thuật',
  '：倪师反对死记硬背口诀，强调「理解原理胜过背诵」「逻辑可复核胜过神秘玄学」。这种态度让紫微斗数从师徒密传的封闭体系，走向系统化、可验证、可学习的现代知识体系。':
    ': Thầy phản đối học vẹt khẩu quyết, nhấn mạnh hiểu nguyên lý hơn thuộc lòng và tư duy kiểm chứng được hơn huyền bí. Nhờ đó Tử Vi bước ra khỏi lối truyền khẩu khép kín để thành hệ thống tri thức mạch lạc, có thể tự học và đối chiếu.',

  '当代影响': 'Ảnh hưởng đương đại',
  '：倪师的讲课视频在 B 站、YouTube 与各大平台广泛流传，是新一代命理与中医爱好者公认的入门必修。他不仅是紫微斗数的传承者，更是把传统命理与中医带入现代知识体系的关键人物之一。':
    ': Các bài giảng của thầy lan tỏa rộng rãi trên YouTube, Bilibili và nhiều nền tảng, trở thành tài liệu nhập môn quen thuộc của thế hệ yêu thích Đông y và mệnh lý.',

  '本平台所有解读基于倪师《天纪》公开教学讲义、《紫微斗数全书》明版、传统三合派古籍整理而成，仅作文化与个人成长参考。倪师本人与本平台无任何商业关联。':
    'Mọi nội dung trên nền tảng được biên soạn từ bài giảng công khai Thiên Kỷ, Tử Vi Đẩu Số Toàn Thư bản đời Minh và cổ thư Tam Hợp phái, chỉ mang tính tham khảo văn hóa và chiêm nghiệm cá nhân. Thầy Nghê Hải Hạ không có liên kết thương mại với nền tảng này.',

  // ── 4 giáo lý cốt lõi (NI_TEACHINGS) ──
  '命宫为本，三方为用': 'Lấy cung Mệnh làm gốc, tam phương làm dụng',
  '倪师始终强调，看命必先看命宫。命宫主星决定一个人的基本格局与天生性格，三方（财帛、官禄、迁移）则决定此人的「用武之地」。四宫联动才是完整的人生图景。':
    'Thầy luôn nhấn mạnh xem lá số trước hết phải xét cung Mệnh. Chính tinh cung Mệnh định hình cốt cách và tính tình bẩm sinh, còn tam phương hợp chiếu (Tài Bạch, Quan Lộc, Thiên Di) quyết định đất dụng võ.',
  '对宫借星，不可忽视': 'Mượn sao đối cung, không thể xem nhẹ',
  '倪师的独到之处在于重视「对宫」。任何宫位若为空宫，必须借对宫星曜来论断，命宫的对面是迁移宫，两者互相影响，这是很多初学者容易忽略的关键。':
    'Điểm sắc sảo của thầy là rất coi trọng đối cung. Cung nào Vô chính diệu đều phải mượn sao từ cung xung chiếu để luận đoán; đối diện cung Mệnh là Thiên Di, hai cung tương tác chặt chẽ với nhau.',
  '四化才是命运的手': 'Tứ Hóa là bàn tay xoay chuyển vận thế',
  '星曜只是基础，四化（化禄、化权、化科、化忌）才是决定运势好坏的关键。同一颗星，有化禄与有化忌，人生轨迹可以截然不同。倪师反复强调：不看四化，命盘只解了一半。':
    'Các sao chỉ là nền tảng; Tứ Hóa (Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ) mới quyết định cát hung biến hóa. Cùng một sao nhưng đi với Hóa Lộc hay Hóa Kỵ sẽ mở ra hai ngã rẽ khác hẳn.',
  '大限十年，运势有节': 'Đại hạn mười năm, vận trình có nhịp',
  '倪师将人生划分为12个大限，每个大限10年。他认为人在不同的大限宫位，际遇完全不同。了解自己现在走的是哪个大限、该宫位有何星曜，才能真正把握当下的运势。':
    'Cuộc đời chia thành 12 đại hạn, mỗi đại hạn 10 năm qua một cung. Hiểu rõ mình đang đi vào đại hạn nào và có tinh diệu gì mới nắm bắt được nhịp chuyển của từng giai đoạn.',

  // ── Mục Hợp lá số & CTA cuối trang ──
  '紫微合盘': 'Hợp lá số Tử Vi',
  '输入两个人的出生信息，AI 基于倪海厦体系分析夫妻宫互参、命宫兼容性与三方四正交互，':
    'Nhập thông tin ngày giờ sinh của hai người để đối chiếu cung Phu Thê, độ tương hợp cung Mệnh và tương tác Tam Phương Tứ Chính,',
  '给出感情匹配度、合伙可行性与最佳相处建议。':
    'qua đó đánh giá mức độ hòa hợp tình cảm, khả năng cộng tác và gợi ý cách ứng xử hài hòa.',
  '感情匹配度分析': 'Độ hợp tình cảm',
  '合伙创业评估': 'Đánh giá hợp tác',
  '亲子缘分解读': 'Duyên cha mẹ – con cái',
  '婚前相性评估': 'Xem tuổi trước hôn nhân',
  '开始合盘分析': 'Bắt đầu hợp lá số',

  '开始你的命盘之旅': 'Bắt đầu hành trình khám phá lá số',
  '你的紫微命盘': 'Lá số Tử Vi của bạn',
  '等你解读': 'đang chờ được giải mã',
  '输入出生年月日时，在几秒内生成你的专属命盘':
    'Nhập ngày giờ sinh để lập lá số Tử Vi của riêng bạn chỉ trong vài giây',
  '再由 AI 按倪海厦体系为你深度解读':
    'và xem luận giải chi tiết theo hệ thống Nghê Hải Hạ',
  '免费起盘': 'Lập lá số miễn phí',
  '✦ 紫微斗数知识库 →': '✦ Kho tri thức Tử Vi →',
  '📜 古籍原典库 →': '📜 Thư viện cổ thư →',

  // ── Footer ──
  '倪师方法论 · 学术体系': 'Phương pháp thầy Nghê · Hệ thống học thuật',
  '✓ 已上线': '✓ Đã mở',
  '紫微命盘 · 基于倪海厦正宗体系 · 仅供参考，命运掌握在自己手中':
    'Lá số Tử Vi · Hệ thống chính tông Nghê Hải Hạ · Chỉ mang tính tham khảo, vận mệnh nằm trong tay bạn',
  '本平台基于中国传统文化研究，仅提供学习参考。':
    'Nền tảng xây dựng trên tinh thần nghiên cứu văn hóa cổ truyền, chỉ phục vụ tham khảo và học tập.',
  '不构成任何医疗、投资、法律或重大决策建议。':
    'Không thay thế lời khuyên y tế, đầu tư, pháp lý hay các quyết định trọng đại.',
  '服务条款': 'Điều khoản dịch vụ',
  '隐私政策': 'Chính sách bảo mật',
};
