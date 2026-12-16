/**
 * Từ điển câu nguyên văn cho các trang phụ và thành phần còn lại (Giai đoạn 3):
 * /heming, /knowledge, khung /library, chia sẻ lá số, /preview, /terms, /privacy, danh nhân.
 * Luôn dùng dấu kiểu cũ: Hóa, Hỏa, Thủy, Hỷ, Kỵ, Quý.
 * Luôn dùng: Sát Phá Tham (không Sát Phá Lang), Tử Tức (không Tử Nữ), Hãm (không Hạn).
 */

export const CAU_TRANG_KHAC: Record<string, string> = {
  // ── Điều hướng chung & SEO Knowledge / Library ──
  '返回': 'Quay lại',
  '首页': 'Trang chủ',
  '← 首页': '← Trang chủ',
  '返回首页': 'Về trang chủ',
  '← 返回首页': '← Về trang chủ',
  '首页 →': 'Trang chủ →',
  '起盘 →': 'Lập lá số →',
  '古籍 →': 'Cổ thư →',
  '← 古籍库': '← Thư viện cổ thư',
  '古籍库 →': 'Thư viện cổ thư →',
  '知识库': 'Kho tri thức',
  '倪师方法论 · 知识库': 'Hệ thống Nghê Hải Hạ · Kho tri thức',
  '倪师方法论 · 古籍原典库': 'Hệ thống Nghê Hải Hạ · Thư viện cổ thư',
  '古籍原典库 · CLASSICS': 'THƯ VIỆN CỔ THƯ · CLASSICS',

  // ── /heming ──
  '合盘分析': 'Hợp lá số',
  '感情 · 合伙 · 亲子 · 朋友': 'Tình cảm · Hợp tác · Cha mẹ/Con cái · Bạn bè',
  '紫微合盘': 'Hợp lá số Tử Vi',
  '输入两个人的出生信息，AI 基于倪海厦体系分析双方命盘的缘分匹配度、感情走向与相处建议':
    'Nhập thông tin sinh của hai người để AI phân tích mức độ tương hợp, xu hướng tình cảm và cách hòa hợp theo hệ thống Nghê Hải Hạ.',
  '甲方 — A': 'Người thứ nhất — A',
  '乙方 — B': 'Người thứ hai — B',
  '合盘分析 · HEMING': 'HỢP LÁ SỐ · HEMING',
  '填好双方出生信息后，点击下方按钮': 'Sau khi điền đủ thông tin sinh của hai người, hãy bấm nút bên dưới',
  'AI 将基于倪海厦体系深度分析两人缘分匹配度':
    'AI sẽ phân tích chuyên sâu mức độ duyên phận và tương hợp theo hệ thống Nghê Hải Hạ',
  '请先填写双方完整出生信息': 'Vui lòng điền đầy đủ thông tin sinh của cả hai người trước.',
  '正在对比双方命盘…': 'Đang đối chiếu hai lá số…',
  '开源版不含合盘 AI 分析接口（/api/heming），需要你自己实现后才能用。两人的命盘可以分别到「排盘」页（/chart）查看。':
    'Bản mã nguồn mở không kèm API AI hợp lá số (/api/heming); bạn cần tự triển khai endpoint để sử dụng. Có thể xem riêng từng lá số tại trang Lập lá số (/chart).',
  '分析暂时不可用，请重试。': 'Tính năng phân tích tạm thời chưa khả dụng, vui lòng thử lại.',
  '针对此次合盘继续追问': 'Đặt câu hỏi tiếp về kết quả hợp lá số này',
  '感情匹配度如何？': 'Mức độ hòa hợp tình cảm ra sao?',
  '适合合伙创业吗？': 'Có hợp để cùng khởi nghiệp không?',
  '两人结婚是否合适？': 'Hai người kết hôn có hợp nhau không?',
  '哪方面最容易产生矛盾？': 'Phương diện nào dễ phát sinh mâu thuẫn nhất?',
  '财运是否互补？': 'Tài vận của hai người có bổ trợ nhau không?',
  '继续追问，如：哪几年是两人感情关键期？':
    'Hỏi tiếp, ví dụ: Những năm nào là giai đoạn bản lề trong tình cảm của hai người?',
  '分析中…': 'Đang phân tích…',
  '继续追问': 'Hỏi tiếp',

  // ── FamousPersonCard & lib/ziwei/famous.ts ──
  '名人命盘': 'Lá số danh nhân',
  '命盘亮点：': 'Điểm nổi bật của lá số:',
  '⚠️ 出生时辰为公开文献估算值，仅供研究参考。下方 AI 解读基于此命盘自动生成，与本人无关。':
    '⚠️ Giờ sinh được ước lượng từ tư liệu công khai, chỉ dùng để nghiên cứu tham khảo. Phần luận giải AI bên dưới sinh tự động từ lá số này, không liên quan trực tiếp tới cá nhân ngoài đời.',
  '商业': 'Kinh doanh',
  '文艺': 'Văn nghệ',
  '科技': 'Công nghệ',
  '体育': 'Thể thao',
  '历史': 'Lịch sử',
  '马云': 'Jack Ma (Mã Vân)',
  '阿里巴巴创始人': 'Nhà sáng lập Alibaba',
  '命盘显示极强的破格重建之力，官禄宫星曜与互联网商业帝国高度对应':
    'Lá số cho thấy nội lực phá cách lập mới rất mạnh; tổ hợp sao ở cung Quan Lộc tương ứng rõ với hành trình gây dựng đế chế thương mại internet.',
  '李嘉诚': 'Lý Gia Thành',
  '香港超级富豪，长和系创始人': 'Tỷ phú Hồng Kông, nhà sáng lập tập đoàn Trường Hòa (CK Hutchison)',
  '财帛宫四化是研究东方首富命盘的绝佳案例，禄存守财，越积越厚':
    'Tứ Hóa tại cung Tài Bạch là mẫu nghiên cứu tiêu biểu cho đại phú; Lộc Tồn thủ tài giúp tích lũy bền bỉ theo năm tháng.',
  '任正非': 'Nhậm Chính Phi',
  '华为创始人': 'Nhà sáng lập Huawei',
  '七杀入命格局，一生逆风而行，越打压越强大，倪师七杀理论的活教材':
    'Cách cục Thất Sát nhập Mệnh, một đời đi ngược gió, càng gặp áp lực càng vững mạnh — ví dụ sinh động cho luận điểm Thất Sát của thầy Nghê.',
  '张爱玲': 'Trương Ái Linh',
  '中国现代文学巨匠': 'Nữ văn hào kiệt xuất của văn học hiện đại Trung Quốc',
  '命盘孤独星曜组合与其传奇感情经历、文学成就形成神奇对照':
    'Tổ hợp sao cô khắc trên lá số tạo sự đối chiếu thú vị với đường tình duyên trắc trở và thành tựu văn chương lừng lẫy.',
  '周杰伦': 'Châu Kiệt Luân (Jay Chou)',
  '华语流行音乐天王': 'Thiên vương nhạc pop Hoa ngữ',
  '文曲星与贪狼的组合，天生才艺之命，命盘解释了他为何能横跨音乐各风格':
    'Tổ hợp Văn Khúc hội Tham Lang mang thiên tư nghệ thuật đa năng, lý giải khả năng biến hóa qua nhiều phong cách âm nhạc.',
  '王菲': 'Vương Phi (Faye Wong)',
  '华语乐坛最具传奇色彩的女歌手': 'Nữ danh ca mang dấu ấn huyền thoại của làng nhạc Hoa ngữ',
  '夫妻宫星曜与其两段传奇婚姻高度对应，感情格局极具研究价值':
    'Các sao tại cung Phu Thê tương ứng rõ với hai cuộc hôn nhân nổi tiếng, là trường hợp giàu giá trị nghiên cứu về tình duyên.',
  '林志玲': 'Lâm Chí Linh',
  '台湾名模、演员': 'Siêu mẫu, diễn viên nổi tiếng Đài Loan',
  '太阴守命的女性美貌典范，命盘完美印证倪师"太阴入命女孩最漂亮"的论断':
    'Mẫu điển hình của Thái Âm thủ Mệnh ở nữ mệnh, minh họa rõ nhận định “nữ mệnh Thái Âm nhập Mệnh dung mạo thanh tú” của thầy Nghê.',
  '乔布斯': 'Steve Jobs',
  '苹果公司联合创始人': 'Đồng sáng lập Apple',
  '破军入命格局，被亲生父母遗弃又创建苹果帝国，破而后立的命盘典范':
    'Cách Phá Quân nhập Mệnh, sớm xa cha mẹ ruột rồi dựng nên đế chế Apple — hình mẫu kinh điển của thế “phá cũ lập mới”.',
  '马斯克': 'Elon Musk',
  '特斯拉、SpaceX创始人': 'Nhà sáng lập SpaceX, CEO Tesla',
  '杀破狼格局的极致体现，命盘中驿马星旺盛，一生在改变人类未来边界':
    'Biểu hiện đậm nét của cách cục Sát Phá Tham cùng Thiên Mã vượng khí, cả đời không ngừng dịch chuyển và mở rộng giới hạn tương lai.',
  '姚明': 'Diêu Minh (Yao Ming)',
  'NBA传奇中锋，中国篮球代言人': 'Trung phong huyền thoại NBA, biểu tượng bóng rổ Trung Quốc',
  '天梁守命，高大威严，官禄宫星象与其职业成就高度吻合':
    'Thiên Lương thủ Mệnh mang phong thái đĩnh đạc uy nghiêm; cung Quan Lộc phản ánh sát với đỉnh cao sự nghiệp thi đấu.',
  '李娜': 'Lý Na',
  '中国网球大满贯得主': 'Nhà vô địch quần vợt Grand Slam người Trung Quốc',
  '七杀化气，命中注定与人竞争，大限流年与法网夺冠时间点精准对应':
    'Khí chất Thất Sát ưa tranh thắng, đại hạn và lưu niên ăn khớp với thời điểm đăng quang tại giải Pháp mở rộng.',

  // ── ShareModal & ShareCardCanvas ──
  '✦ 分享命盘': '✦ Chia sẻ lá số',
  '↑ 朋友圈 / 微信 / 抖音 / 小红书 都能用': '↑ Thích hợp để tải lên mạng xã hội hoặc gửi bạn bè',
  '生成中…': 'Đang tạo ảnh…',
  '⬇ 下载分享图': '⬇ Tải ảnh chia sẻ',
  '✓ 已复制链接': '✓ Đã sao chép liên kết',
  '🔗 复制命盘链接': '🔗 Sao chép liên kết lá số',
  '图片生成失败，请截图保存或刷新重试': 'Không tạo được ảnh, vui lòng chụp màn hình hoặc tải lại trang.',
  '使用提示：': 'Gợi ý sử dụng:',
  '· 下载图片可发朋友圈 / 抖音 / 小红书': '· Tải ảnh để đăng lên mạng xã hội hoặc lưu trữ',
  '· 复制链接发给微信好友，对方点开看自己的盘起点':
    '· Sao chép liên kết gửi bạn bè để mở ngay hoặc tự lập lá số riêng',
  '倪海厦正宗 · ZI WEI': 'CHÍNH TÔNG NGHÊ HẢI HẠ · TỬ VI',
  '男命': 'Nam mệnh',
  '女命': 'Nữ mệnh',
  '紫微为门 · 天地人为路': 'Tử Vi khai mở · Thiên Địa Nhân làm đạo',
  '倪海厦为师 · AI 答疑伴学': 'Theo hệ thống Nghê Hải Hạ · AI hỗ trợ giải đáp',
  '扫码起你的命盘 →': 'Quét mã để lập lá số của bạn →',

  // ── ScrollIntro & /preview ──
  '天枢 · 天璇 · 天玑 · 天权 · 玉衡 · 开阳 · 摇光':
    'Thiên Xu · Thiên Tuyền · Thiên Cơ · Thiên Quyền · Ngọc Hành · Khai Dương · Dao Quang',
  '观 天 之 象 · 察 人 之 命': 'Quan Thiên Chi Tượng · Sát Nhân Chi Mệnh',
  '倪海厦《天纪》正宗体系': 'Hệ thống Thiên Kỷ chính tông Nghê Hải Hạ',
  '跳 过 →': 'Bỏ qua →',
  '紫微卷轴 · 开场预览': 'Cuốn thư Tử Vi · Xem trước phần mở đầu',
  '刚才看到的卷轴效果会在每次进入主页时缓缓铺开。':
    'Hiệu ứng cuốn thư vừa hiển thị có thể mở ra chậm rãi mỗi lần vào trang chủ.',
  '如果满意，告诉我，我把它接到主页 / 上线。':
    'Đây là trang xem trước bản mẫu hiệu ứng mở đầu của trang chủ.',
  '再 播 放 一 次': 'Phát lại một lần nữa',
  '进 入 原 版 首 页': 'Vào trang chủ chính',
  '原版 ↗': 'Trang chủ ↗',
  '命盘': 'Lá số',
  '合盘': 'Hợp lá số',
  '动画时间轴': 'Dòng thời gian hiệu ứng',
  '· 0.0 ~ 1.7 s 卷轴从中央向两侧展开': '· 0.0 ~ 1.7 s  Cuốn thư từ trung tâm mở rộng sang hai bên',
  '· 1.9 ~ 2.7 s 宣纸内容浮现（标题 + 副标 + 朱砂印）':
    '· 1.9 ~ 2.7 s  Nội dung trên giấy Tuyên hiện dần (tiêu đề, phụ đề và ấn triện)',
  '· 2.7 ~ 3.5 s 停留欣赏': '· 2.7 ~ 3.5 s  Dừng nhẹ để quan sát',
  '· 3.5 ~ 4.2 s 整体淡出，进入主页': '· 3.5 ~ 4.2 s  Mờ dần toàn màn hình để vào trang chủ',
  '用户随时可点右下「跳过」直接进入主页。':
    'Người dùng có thể bấm nút “Bỏ qua” ở góc dưới bên phải bất cứ lúc nào để vào thẳng trang chủ.',

  // ── /knowledge & /knowledge/[star]/[topic] ──
  '紫微斗数知识库 · 14 主星 × 13 宫位 · 倪海厦正宗体系':
    'Kho tri thức Tử Vi Đẩu Số · 14 Chính Tinh × 13 Chủ đề · Hệ thống Nghê Hải Hạ',
  '基于倪海厦《天纪》体系与古籍《紫微斗数全集》《骨髓赋》编纂的紫微斗数知识库。覆盖 14 主星在 13 个宫位的完整论断，含一句话定调、核心论断、命盘依据、经典出处。':
    'Kho tri thức Tử Vi Đẩu Số biên soạn theo hệ thống Thiên Kỷ của thầy Nghê Hải Hạ cùng các cổ thư Toàn Tập và Cốt Tủy Phú, gồm 14 chính tinh qua 13 chủ đề cung vị.',
  '紫微斗数知识库': 'Kho Tri Thức Tử Vi Đẩu Số',
  '14 主星 × 13 宫位 =': '14 chính tinh × 13 chủ đề cung vị =',
  '项专题': 'chuyên mục',
  '基于倪海厦《天纪》体系编纂 · 含古籍引证':
    'Biên soạn theo hệ thống Thiên Kỷ của thầy Nghê Hải Hạ · Kèm dẫn chứng cổ thư',
  '十四主星': 'Mười bốn chính tinh',
  '一句话定调': 'Nhận định tổng quát',
  '核心论断': 'Luận giải cốt lõi',
  '命盘依据': 'Căn cứ trên lá số',
  '经典出处': 'Xuất xứ kinh điển',
  '输入生辰起盘 · 倪师正宗解读 · AI 答疑伴学':
    'Nhập ngày giờ sinh lập lá số · Luận giải chuẩn Nghê Hải Hạ · Hỏi đáp cùng AI',
  '立即起盘 →': 'Lập lá số ngay →',
  '想读原典？': 'Muốn đọc nguyên văn cổ thư?',
  '📜 查阅古籍原典库 — 紫微斗数全集 / 全书 / 骨髓赋 →':
    '📜 Tra cứu thư viện cổ thư — Tử Vi Đẩu Số Toàn Tập / Toàn Thư / Cốt Tủy Phú →',
  '紫微研究 · 基于倪海厦正宗体系 · 仅供学习参考':
    'Nghiên cứu Tử Vi · Theo hệ thống chính tông Nghê Hải Hạ · Chỉ phục vụ học tập tham khảo',
  '本平台不构成任何医疗、投资、法律或重大决策建议':
    'Nền tảng này không cấu thành bất kỳ lời khuyên y tế, đầu tư, pháp lý hay quyết định trọng đại nào',

  // TOPIC_LABEL (命格总览 & 性格特质 đã có ở cau.ts)
  '感情婚姻': 'Tình cảm và hôn nhân',
  '事业职业': 'Sự nghiệp và nghề nghiệp',
  '财富运势': 'Vận trình tài lộc',
  '健康状况': 'Tình trạng sức khỏe',
  '兄弟合伙': 'Huynh đệ và hợp tác',
  '子女缘分': 'Duyên con cái (Tử Tức)',
  '迁移外出': 'Thiên Di và xuất hành',
  '人际贵人': 'Quan hệ xã hội và quý nhân',
  '田宅不动产': 'Điền Trạch và bất động sản',
  '精神福德': 'Tinh thần và Phúc Đức',
  '父母长辈': 'Phụ Mẫu và trưởng bối',

  // ── /library khung & metadata (KHÔNG dịch nguyên văn đoạn cổ thư p.text) ──
  '倪师方法论 · 古籍原典库 · 紫微斗数全集 / 全书 / 骨髓赋':
    'Hệ thống Nghê Hải Hạ · Thư viện cổ thư · Toàn Tập / Toàn Thư / Cốt Tủy Phú',
  '紫微斗数权威古籍全文检索：《紫微斗数全集》《紫微斗数全书》《骨髓赋》倪海厦《天纪》引证来源':
    'Tra cứu toàn văn các cổ thư kinh điển Tử Vi Đẩu Số: Toàn Tập, Toàn Thư và Cốt Tủy Phú.',
  '紫微斗数权威古籍全文检索': 'Tra cứu toàn văn cổ thư kinh điển Tử Vi Đẩu Số',
  '收录': 'Sưu tầm',
  '部古籍 · 共': 'bộ cổ thư · tổng cộng',
  '段精华': 'đoạn tinh hoa',
  '进入查阅 →': 'Mở đọc ngay →',
  '关于本库': 'Giới thiệu thư viện',
  '所收录古籍均为公版（明代刊本）。': 'Các cổ thư lưu trữ đều thuộc phạm vi công cộng (bản khắc triều Minh).',
  '内容持续完善，未来将补全《紫微斗数全集》全本与倪海厦《天纪》引证目录。':
    'Nội dung tiếp tục được bổ sung để hoàn thiện bản đầy đủ của Tử Vi Đẩu Số Toàn Tập cùng mục lục dẫn chứng Thiên Kỷ.',
  '如发现任何错误请联系我们。': 'Nếu phát hiện sai sót chính tả trong nguyên văn, vui lòng liên hệ với chúng tôi.',
  '搜索古籍原文，如：七杀朝斗 / 双禄朝垣 / 化忌':
    'Tìm nguyên văn cổ thư bằng chữ Hán (VD: Thất Sát Triều Đẩu, Song Lộc Triều Viên, Hóa Kỵ)',
  '搜索': 'Tìm kiếm',
  'CHAPTERS · 章节目录': 'MỤC LỤC · CÁC CHƯƠNG',
  '← 上一章': '← Chương trước',
  '下一章 →': 'Chương sau →',
  '白话': 'Bạch thoại',
  '倪师注': 'Chú giải thầy Nghê',
  '搜索古籍 · 紫微斗数古籍原典库': 'Tìm kiếm cổ thư · Thư viện cổ thư Tử Vi Đẩu Số',
  '搜索 · 古籍原典库': 'Tìm kiếm · Thư viện cổ thư',
  '搜索结果': 'Kết quả tìm kiếm',
  '在《紫微斗数全集》《紫微斗数全书》《骨髓赋》中检索原文':
    'Tra cứu nguyên văn trong Tử Vi Đẩu Số Toàn Tập, Toàn Thư và Cốt Tủy Phú',
  '搜索关键词': 'Từ khóa tìm kiếm',
  '「（空）」': '「(Trống)」',
  '共找到': 'Tìm thấy tất cả',
  '条古籍原文匹配': 'đoạn nguyên văn cổ thư phù hợp',
  '暂未在已收录古籍中找到这个关键词': 'Chưa tìm thấy từ khóa này trong các cổ thư đã lưu trữ',
  '我们持续补充内容中。可尝试搜索：': 'Nội dung đang tiếp tục được bổ sung. Bạn có thể thử tìm bằng chữ Hán:',
  '请输入要搜索的关键词': 'Vui lòng nhập từ khóa chữ Hán cần tìm',

  // ── Metadata 3 bộ cổ thư trong lib/classics ──
  '骨髓赋': 'Cốt Tủy Phú',
  '紫微斗数全集': 'Tử Vi Đẩu Số Toàn Tập',
  '紫微斗数全书': 'Tử Vi Đẩu Số Toàn Thư',
  '明代 · 紫微斗数古籍传承（无确切作者）': 'Đời Minh · Cổ thư Tử Vi Đẩu Số lưu truyền (khuyết danh)',
  '明代 · 相传陈抟祖师传': 'Đời Minh · Tương truyền Trần Đoàn tổ sư truyền lại',
  '明代 · 罗洪先': 'Đời Minh · La Hồng Tiên',
  '明代 · 罗洪先 编': 'Đời Minh · La Hồng Tiên biên soạn',
  '紫微斗数最浓缩的核心口诀，全文约 1500 字。倪海厦《天纪》中多次援引此赋，是紫微学者必读经典。':
    'Bài phú cô đọng nhất các khẩu quyết cốt lõi của Tử Vi Đẩu Số (~1500 chữ), được thầy Nghê Hải Hạ nhiều lần dẫn giải trong Thiên Kỷ.',
  '紫微斗数最权威的古籍之一，相传由宋代陈抟祖师传授。倪海厦《天纪》体系的核心引证来源。':
    'Một trong những bộ cổ thư uy tín bậc nhất của Tử Vi Đẩu Số, tương truyền do tổ sư Trần Đoàn đời Tống truyền thụ.',
  '紫微斗数最系统的古籍，强调十二宫与四化的关系。是清代以降紫微学者的主要教材。':
    'Bộ cổ thư có hệ thống chặt chẽ, nhấn mạnh mối liên hệ giữa thập nhị cung và Tứ Hóa; là giáo trình trọng yếu từ đời Thanh trở về sau.',

  // Tên chương & phụ đề của 3 bộ cổ thư
  '总论篇': 'Thiên Tổng Luận',
  '紫微斗数的基本立论': 'Lập luận căn bản của Tử Vi Đẩu Số',
  '紫微星论': 'Luận sao Tử Vi',
  '帝座之尊，得辅则贵': 'Ngôi Đế Tọa tôn quý, đắc Tả Hữu phò tá mới hiển đạt',
  '七杀星论': 'Luận sao Thất Sát',
  '将星孤独，宜武职': 'Tướng tinh cô độc, hợp võ chức và khai phá',
  '开创闯荡，变动之命': 'Khai phá bứt phá, vận mệnh nhiều biến động',
  '机月同梁': 'Cơ Nguyệt Đồng Lương',
  '稳定累积，宜公职': 'Ổn định tích lũy, hợp công chức và chuyên môn',
  '四化星论': 'Luận Tứ Hóa tinh',
  '化禄化权化科化忌之吉凶': 'Cát hung của Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ',
  '辅弼魁钺论': 'Luận Tả Hữu Khôi Việt',
  '六吉星之贵': 'Quý khí của Lục Cát Tinh',
  '六煞星论': 'Luận Lục Sát Tinh',
  '羊陀火铃空劫之凶': 'Hung tính của Kình, Đà, Hỏa, Linh, Không, Kiếp',
  '十二宫论': 'Luận thập nhị cung',
  '各宫主象与吉凶': 'Chủ tượng và cát hung của từng cung vị',
  '卷一·总论': 'Quyển 1 · Tổng luận',
  '紫微斗数的基本立法': 'Nguyên tắc lập số căn bản của Tử Vi Đẩu Số',
  '卷二·紫微星论': 'Quyển 2 · Luận sao Tử Vi',
  '帝座之尊': 'Tôn quý ngôi Đế Tọa',
  '卷三·南斗六星论': 'Quyển 3 · Luận sáu sao Nam Đẩu',
  '天府、太阴、贪狼、巨门、天相、天梁': 'Thiên Phủ, Thái Âm, Tham Lang, Cự Môn, Thiên Tướng, Thiên Lương',
  '卷四·北斗六星论': 'Quyển 4 · Luận sáu sao Bắc Đẩu',
  '紫微、天机、太阳、武曲、廉贞、破军': 'Tử Vi, Thiên Cơ, Thái Dương, Vũ Khúc, Liêm Trinh, Phá Quân',
  '卷五·四化与格局论': 'Quyển 5 · Luận Tứ Hóa và cách cục',
  '四化之力与重要格局': 'Sức mạnh Tứ Hóa và các cách cục trọng yếu',
  '十二宫论·命宫': 'Luận thập nhị cung · Cung Mệnh',
  '看命之根本': 'Cái gốc để xem mệnh',
  '十二宫论·财帛宫': 'Luận thập nhị cung · Cung Tài Bạch',
  '财源所在': 'Nơi phát nguồn tài lộc',
  '十二宫论·官禄宫': 'Luận thập nhị cung · Cung Quan Lộc',
  '事业之根': 'Cội rễ của sự nghiệp',
  '十二宫论·夫妻宫': 'Luận thập nhị cung · Cung Phu Thê',
  '配偶气场': 'Khí tượng phối ngẫu và hôn nhân',
  '四化论': 'Luận Tứ Hóa',
  '化禄化权化科化忌': 'Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ',
  '稳定累积之命': 'Mệnh cục tích lũy ổn định',
  '双禄朝垣格': 'Cách Song Lộc Triều Viên',
  '富比陶朱': 'Giàu sánh Đào Chu',

  // ── /terms ──
  '服务条款 · 紫微命盘': 'Điều khoản dịch vụ · Lá số Tử Vi',
  '紫微命盘服务条款与用户协议': 'Điều khoản dịch vụ và thỏa thuận người dùng của Lá số Tử Vi',
  '服务条款': 'Điều khoản dịch vụ',
  '最后更新：2026年4月': 'Cập nhật lần cuối: tháng 4/2026',
  '1. 服务概述': '1. Tổng quan dịch vụ',
  '紫微命盘（以下简称"本平台"）基于倪海厦《天纪》紫微斗数体系提供命盘排盘与解读服务。本平台所有命理内容仅供参考，':
    'Lá số Tử Vi (sau đây gọi là “Nền tảng”) cung cấp dịch vụ lập và luận giải lá số dựa trên hệ thống Tử Vi Đẩu Số Thiên Kỷ của thầy Nghê Hải Hạ. Mọi nội dung mệnh lý chỉ mang tính tham khảo,',
  '不构成任何医疗、投资、法律、心理咨询或人生重大决策建议':
    'không cấu thành lời khuyên y tế, đầu tư, pháp lý, tham vấn tâm lý hay quyết định trọng đại trong đời sống',
  '2. 用户行为规范': '2. Quy tắc sử dụng của người dùng',
  '使用本平台即表示您同意：': 'Việc sử dụng Nền tảng đồng nghĩa với việc bạn đồng ý:',
  '仅出于合法、个人参考目的使用本平台': 'Chỉ sử dụng Nền tảng cho mục đích cá nhân, hợp pháp và tham khảo.',
  '不传播本平台内容用于商业销售、转载或公开发布':
    'Không sao chép, phân phối lại nội dung của Nền tảng cho mục đích thương mại hoặc xuất bản công khai.',
  '不进行扰乱平台正常运行的行为': 'Không thực hiện hành vi gây gián đoạn hoạt động bình thường của Nền tảng.',
  '提交的出生信息真实有效；本平台对错误信息导致的解读偏差不承担责任':
    'Cung cấp thông tin sinh trung thực; Nền tảng không chịu trách nhiệm đối với sai lệch luận giải do thông tin đầu vào không chính xác.',
  '3. 知识产权与禁止条款 · 反爬反训练': '3. Quyền sở hữu trí tuệ và các hành vi bị nghiêm cấm',
  '本平台所有命理内容、知识库（含 14 主星 × 12 宫 × 男女 × 四化 × 大限流年的全部解读文本）、UI 设计、算法整合方案、案例库均为本平台原创或经合法整理。':
    'Toàn bộ nội dung luận giải, kho tri thức (gồm 14 chính tinh × 12 cung × nam nữ × Tứ Hóa × đại hạn lưu niên), giao diện, giải pháp tích hợp thuật toán và kho ví dụ trên Nền tảng đều là sản phẩm sáng tạo hoặc biên soạn hợp pháp của Nền tảng.',
  '严格禁止以下行为，违者保留追究民事赔偿与刑事责任的权利：':
    'Nghiêm cấm các hành vi sau; người vi phạm có thể bị truy cứu trách nhiệm dân sự và pháp lý theo quy định:',
  '① 通过爬虫、自动化脚本、批量调用 API 等任何技术手段抓取本平台内容；':
    '① Thu thập dữ liệu Nền tảng bằng công cụ quét tự động, kịch bản hàng loạt hoặc gọi API trái phép.',
  '② 将本平台生成的命盘解读、文本、API 响应数据**用于训练任何机器学习模型**（含但不限于大语言模型、命理生成模型、文本生成模型等）；':
    '② Sử dụng bài luận giải, văn bản hoặc dữ liệu phản hồi từ Nền tảng để huấn luyện bất kỳ mô hình học máy hay mô hình ngôn ngữ lớn nào.',
  '③ 将本平台生成的内容转售、发布到其他网站、APP、自媒体账号；':
    '③ Bán lại hoặc phát tán nội dung do Nền tảng tạo ra sang website, ứng dụng hay kênh truyền thông khác.',
  '④ 反编译、复制、修改本平台前端或后端代码并以"自营"方式提供同类服务。':
    '④ Dịch ngược, sao chép hoặc chỉnh sửa mã nguồn nhằm cung cấp dịch vụ tương tự trái với giấy phép mã nguồn mở áp dụng.',
  '本平台输出文本嵌入有指纹追溯水印，违规复制 / 训练所产生的输出可被检测追溯。一经发现违规，本平台有权要求':
    'Văn bản xuất ra có thể gắn dấu vết nhận diện; nếu phát hiện sao chép hoặc sử dụng huấn luyện trái phép, Nền tảng có quyền yêu cầu',
  '每例违约赔偿 100 万元人民币': 'bồi thường thiệt hại theo mức luật định đối với mỗi trường hợp vi phạm',
  '，并保留向法院提起诉讼及配合公安机关调查的权利。':
    ' và bảo lưu quyền khởi kiện hoặc phối hợp với cơ quan chức năng giải quyết.',
  '4. 免责声明': '4. Tuyên bố miễn trừ trách nhiệm',
  '本平台命理内容基于传统紫微斗数与倪海厦体系的知识整理，':
    'Nội dung mệnh lý được tổng hợp từ Tử Vi Đẩu Số cổ truyền và hệ thống Nghê Hải Hạ,',
  '不保证 100% 准确': 'không cam kết chính xác tuyệt đối 100%',
  '。命运受天、地、人三才共同影响，本平台输出仅作为认识自我的参考，使用者应理性看待，不应过度依赖任何单一命理判断。':
    '. Vận mệnh chịu tác động tổng hòa của Thiên – Địa – Nhân; kết quả trên Nền tảng chỉ nhằm tự soi chiếu nhận thức bản thân, người dùng cần tiếp cận tỉnh táo và không phụ thuộc tuyệt đối vào một phán đoán đơn lẻ.',
  '因使用本平台内容产生的任何后果（包括但不限于决策失误、心理影响、关系变化等），本平台不承担法律责任。':
    'Nền tảng không chịu trách nhiệm pháp lý đối với mọi hệ quả phát sinh từ việc sử dụng nội dung tham khảo trên hệ thống.',
  '5. 服务变更与终止': '5. Thay đổi và chấm dứt dịch vụ',
  '本平台保留随时调整、暂停或终止部分或全部服务的权利。重大变更将以站内公告或邮件方式通知用户。':
    'Nền tảng có quyền điều chỉnh, tạm ngưng hoặc chấm dứt một phần hay toàn bộ dịch vụ; các thay đổi lớn sẽ được thông báo tới người dùng.',
  '6. 法律适用与争议解决': '6. Luật áp dụng và giải quyết tranh chấp',
  '本条款适用中华人民共和国法律。若发生争议，双方应友好协商；协商不成的，提交本平台运营主体所在地有管辖权的人民法院诉讼解决。':
    'Mọi tranh chấp phát sinh được ưu tiên giải quyết thông qua thương lượng thiện chí giữa hai bên; trường hợp không đạt thỏa thuận sẽ giải quyết tại tòa án có thẩm quyền theo quy định pháp luật.',
  '7. 联系方式': '7. Thông tin liên hệ',
  '如有疑问，请通过本平台公布的客服微信 / 邮箱联系。':
    'Nếu có thắc mắc, vui lòng liên hệ qua kênh hỗ trợ chính thức được công bố trên Nền tảng.',

  // ── /privacy ──
  '隐私政策 · 紫微命盘': 'Chính sách quyền riêng tư · Lá số Tử Vi',
  '紫微命盘隐私政策': 'Chính sách quyền riêng tư của Lá số Tử Vi',
  '1. 我们收集的信息': '1. Thông tin chúng tôi thu thập',
  '为提供紫微命盘排盘与解读服务，我们可能收集以下信息：':
    'Để cung cấp tính năng lập và luận giải lá số Tử Vi, hệ thống có thể xử lý các nhóm thông tin sau:',
  '命盘必要信息': 'Thông tin lập lá số',
  '：姓名（选填）、出生公历年月日、出生时辰、性别、出生地经度':
    ': Họ tên (không bắt buộc), ngày tháng năm sinh dương lịch, giờ sinh, giới tính và kinh độ nơi sinh.',
  '账号信息（注册后）': 'Thông tin tài khoản (nếu đăng ký)',
  '：手机号（用于短信验证与会员服务）': ': Số điện thoại (phục vụ xác thực và dịch vụ hội viên).',
  '交互信息': 'Dữ liệu tương tác',
  '：你在站内的点击、浏览、命盘历史记录': ': Lịch sử thao tác, xem trang và lịch sử lá số đã lập trong phiên.',
  '反馈信息': 'Phản hồi người dùng',
  '：你对解读内容的"准 / 不准"打分与文字反馈': ': Đánh giá mức độ phù hợp và góp ý nội dung luận giải.',
  '支付信息': 'Thông tin thanh toán',
  '：购买会员或单项服务时通过第三方支付（支付宝 / 微信支付）处理，本平台不存储完整卡号或密码':
    ': Khi sử dụng dịch vụ có phí qua cổng thanh toán bên thứ ba, Nền tảng không lưu trữ số thẻ đầy đủ hay mật khẩu thanh toán.',
  '2. 我们如何使用信息': '2. Cách chúng tôi sử dụng thông tin',
  '命盘信息仅用于本次解读与你账号下的历史命盘记录':
    'Thông tin ngày giờ sinh chỉ dùng để lập và luận giải lá số hiện tại hoặc lưu trong lịch sử cá nhân của bạn.',
  '手机号用于注册、登录、订单通知': 'Thông tin liên hệ dùng cho đăng ký, đăng nhập và thông báo dịch vụ.',
  '反馈信息用于持续改进命理内容质量（脱敏后聚合分析）':
    'Dữ liệu phản hồi được tổng hợp ẩn danh nhằm cải thiện chất lượng nội dung và độ chính xác giao diện.',
  '聚合数据可能用于行业研究与平台优化':
    'Dữ liệu thống kê tổng hợp (đã ẩn danh) có thể được dùng để tối ưu hiệu năng hệ thống.',
  '3. 信息共享与第三方': '3. Chia sẻ thông tin và bên thứ ba',
  '除以下情形外，我们不会向第三方共享你的个人信息：':
    'Chúng tôi không chia sẻ thông tin cá nhân của bạn cho bên thứ ba, ngoại trừ các trường hợp sau:',
  '支付服务商（支付宝 / 微信支付）：处理订单结算':
    'Đơn vị trung gian thanh toán: xử lý giao dịch khi có phát sinh đơn hàng.',
  '短信服务商（如阿里云短信）：发送验证码': 'Nhà cung cấp dịch vụ tin nhắn: gửi mã xác thực tài khoản.',
  '云服务商（如 Vercel / Cloudflare / 阿里云）：技术承载':
    'Nhà cung cấp hạ tầng đám mây: lưu trữ và vận hành hệ thống kỹ thuật.',
  'AI 解读服务（如 Anthropic Claude）：处理你的"自由追问"对话（已做匿名化）':
    'Dịch vụ AI luận giải: xử lý câu hỏi mở rộng của bạn dưới dạng đã ẩn danh thông tin định danh.',
  '司法机关或政府部门基于法律法规的合法要求':
    'Yêu cầu hợp pháp từ cơ quan tư pháp hoặc cơ quan quản lý nhà nước theo quy định pháp luật.',
  '4. 信息安全': '4. Bảo mật thông tin',
  '我们采取业界常见的技术与管理手段保护你的信息（HTTPS 传输加密、数据库加密存储、访问权限控制等）。但请注意，互联网传输无法保证 100% 安全。':
    'Chúng tôi áp dụng các biện pháp bảo mật tiêu chuẩn (mã hóa truyền tải HTTPS, kiểm soát truy cập, mã hóa lưu trữ). Tuy nhiên, không có phương thức truyền tải nào trên internet bảo đảm an toàn tuyệt đối 100%.',
  '5. 你的权利': '5. Quyền của bạn',
  '查询': 'Tra cứu',
  '：可通过账号中心查看你的所有历史命盘与订单': ': Xem lại lịch sử lá số và thông tin liên quan trong tài khoản của bạn.',
  '删除': 'Xóa dữ liệu',
  '：联系客服删除账号下指定命盘 / 注销账号': ': Yêu cầu xóa lá số đã lưu hoặc hủy tài khoản khi cần.',
  '导出': 'Xuất dữ liệu',
  '：可申请导出你的全部个人数据': ': Yêu cầu xuất toàn bộ dữ liệu cá nhân đang lưu trữ.',
  '6. Cookie 与本地存储': '6. Cookie và bộ nhớ cục bộ (localStorage)',
  '本站使用 cookie / localStorage 用于：保存你的暗黑/亮色主题偏好、最近的命盘历史、会员登录状态。你可在浏览器设置中关闭，但部分功能可能受影响。':
    'Trang web sử dụng cookie và localStorage để ghi nhớ chế độ sáng/tối, lịch sử lá số gần đây và trạng thái phiên. Bạn có thể tắt trong cài đặt trình duyệt, nhưng một số tính năng có thể bị ảnh hưởng.',
  '7. 未成年人': '7. Người chưa thành niên',
  '本平台命理内容面向 18 岁以上成年用户。未成年人请在监护人同意下使用，并不得将解读用于重大人生决策。':
    'Nội dung trên Nền tảng hướng tới người dùng từ 18 tuổi trở lên. Người chưa thành niên cần có sự đồng ý của người giám hộ khi sử dụng và không dựa vào luận giải cho các quyết định lớn.',
  '8. 政策变更': '8. Thay đổi chính sách',
  '本政策可能不定期更新。重大变更将以显著方式通知。继续使用即表示同意更新后的版本。':
    'Chính sách này có thể được cập nhật theo từng giai đoạn. Nếu có thay đổi quan trọng, chúng tôi sẽ thông báo rõ ràng; việc tiếp tục sử dụng đồng nghĩa bạn chấp thuận phiên bản cập nhật.',
};
