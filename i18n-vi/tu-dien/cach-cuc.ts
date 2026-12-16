/**
 * Từ điển mô tả cách cục, điều kiện成立/điểm cộng/phá cách, xuất xứ và lời chú cổ thư
 * từ lib/ziwei/patterns.ts và lib/ziwei/patterns-ding*.ts (Giai đoạn 2).
 * Luôn dùng dấu kiểu cũ: Hóa, Hỏa, Thủy, Hỷ, Kỵ, Quý.
 */

export const CAU_CACH_CUC: Record<string, string> = {
  // ── Nguồn / Xuất xứ (source) ──
  '《紫微斗数全书·君臣庆会格》': 'Tử Vi Đẩu Số Toàn Thư · Quân Thần khánh hội cách',
  '《紫微斗数全书·紫府同宫格》': 'Tử Vi Đẩu Số Toàn Thư · Tử Phủ đồng cung cách',
  '《紫微斗数全书·府相朝垣格》': 'Tử Vi Đẩu Số Toàn Thư · Phủ Tướng triều viên cách',
  '《紫微斗数全书·阳梁昌禄格》': 'Tử Vi Đẩu Số Toàn Thư · Dương Lương Xương Lộc cách',
  '《紫微斗数骨髓赋》': 'Tử Vi Đẩu Số Cốt Tủy Phú',
  '《紫微斗数全书·杀破狼》': 'Tử Vi Đẩu Số Toàn Thư · Sát Phá Tham',
  '《紫微斗数全书·机月同梁格》': 'Tử Vi Đẩu Số Toàn Thư · Cơ Nguyệt Đồng Lương cách',
  '《紫微斗数全书》': 'Tử Vi Đẩu Số Toàn Thư',
  '《紫微斗数全书·日月夹命》': 'Tử Vi Đẩu Số Toàn Thư · Nhật Nguyệt giáp Mệnh',
  '《紫微斗数全书·巨日同宫》': 'Tử Vi Đẩu Số Toàn Thư · Cự Nhật đồng cung',
  '《紫微斗数骨髓赋·石中隐玉》': 'Tử Vi Đẩu Số Cốt Tủy Phú · Thạch trung ẩn ngọc',
  '《紫微斗数全集·明珠出海》': 'Tử Vi Đẩu Số Toàn Tập · Minh châu xuất hải',
  '《紫微斗数全书·辅弼夹命》': 'Tử Vi Đẩu Số Toàn Thư · Tả Hữu giáp Mệnh',
  '《紫微斗数全书·双禄朝垣》': 'Tử Vi Đẩu Số Toàn Thư · Song Lộc triều viên',
  '《紫微斗数全书·三奇加会》': 'Tử Vi Đẩu Số Toàn Thư · Tam Kỳ gia hội',
  '《紫微斗数骨髓赋·羊陀夹忌》': 'Tử Vi Đẩu Số Cốt Tủy Phú · Kình Đà giáp Kỵ',
  '《紫微斗数全书·廉杀羊》': 'Tử Vi Đẩu Số Toàn Thư · Liêm Sát Kình',
  '《紫微斗数骨髓赋·巨火羊》': 'Tử Vi Đẩu Số Cốt Tủy Phú · Cự Hỏa Kình',
  '《紫微斗数骨髓赋·铃昌陀武》': 'Tử Vi Đẩu Số Cốt Tủy Phú · Linh Xương Đà Vũ',
  '《紫微斗数骨髓赋·马头带箭》': 'Tử Vi Đẩu Số Cốt Tủy Phú · Mã đầu đới tiễn',
  '《紫微斗数全书·禄存星》': 'Tử Vi Đẩu Số Toàn Thư · Sao Lộc Tồn',
  '《紫微斗数全书·天马星》': 'Tử Vi Đẩu Số Toàn Thư · Sao Thiên Mã',
  '《紫微斗数全书·四化论》': 'Tử Vi Đẩu Số Toàn Thư · Tứ Hóa luận',
  '《紫微斗数全书·文星论》': 'Tử Vi Đẩu Số Toàn Thư · Văn tinh luận',
  '《紫微斗数全书·辅弼论》': 'Tử Vi Đẩu Số Toàn Thư · Phụ Bật luận',
  '《紫微斗数全书·魁钺论》': 'Tử Vi Đẩu Số Toàn Thư · Khôi Việt luận',
  '《紫微斗数全书·四化会照》': 'Tử Vi Đẩu Số Toàn Thư · Tứ Hóa hội chiếu',

  // ── Mô tả cách cục cố định (patterns.ts) ──
  '紫微入命，左辅右弼同会，帝王得贤臣辅佐，主大富大贵、统御之命。一生贵人不绝，宜走政商高位、跨界领袖之途。':
    'Tử Vi tọa Mệnh có Tả Phù, Hữu Bật hội chiếu, ví như bậc đế vương có hiền thần phò tá, chủ đại phú đại quý và năng lực thống lĩnh. Suốt đời hay gặp quý nhân, hợp giữ vị trí cao trong chính trường hoặc điều hành doanh nghiệp lớn.',
  '紫微天府同入命宫，帝相并临，尊贵之命。主品行端正、衣食无忧、有领导才能，宜担任要职。需要左右辅弼来配合方为完整大格。':
    'Tử Vi và Thiên Phủ đồng tọa cung Mệnh, Đế tinh sánh bước cùng tài khố, chủ phẩm hạnh đoan chính, cơm áo dư dả, có tài lãnh đạo và hợp đảm nhiệm trọng trách; cần thêm Tả Hữu phò tá mới thành đại cách trọn vẹn.',
  '紫微天府同宫但未坐命，主一生有贵人贵气依托，但本身不一定大富贵，需看会照吉煞而定。':
    'Tử Vi, Thiên Phủ đồng cung nhưng không đóng tại cung Mệnh; suốt đời có quý nhân và chỗ dựa tôn quý, còn mức độ phú quý của bản thân còn tùy cát sát hội chiếu.',
  '天府天相分守命宫三方四正，文武并济、权印双辉，主一生衣食丰足、地位崇高。古书云"府相朝垣千钟食禄"，常见于政界、企业管理者。':
    'Thiên Phủ và Thiên Tướng chia nhau giữ trong Tam Phương Tứ Chính của cung Mệnh, quyền và ấn cùng sáng, chủ một đời sung túc, địa vị vững vàng. Cổ thư chép: “Phủ Tướng triều viên thiên chung thực lộc”, thường gặp ở giới quản lý và chính giới.',
  '太阳、天梁、文昌、禄存四星齐会命宫三方，号称"科举之星"，主清贵显达、考运极佳，宜走学术、文教、研究、专业认证之路，一生功名易就。':
    'Bốn sao Thái Dương, Thiên Lương, Văn Xương, Lộc Tồn hội đủ về tam phương cung Mệnh, gọi là cách “khoa cử chi tinh”, chủ thanh quý hiển đạt, thi cử hanh thông, hợp học thuật, nghiên cứu, giáo dục hoặc chuyên gia đầu ngành.',
  '武曲贪狼会命，财星与桃花欲望星交辉，古书云"武贪不发少年人"——三十岁后方能厚积薄发。主中年以后大富大贵，财源由人脉、应酬、欲望管理而来，适合金融、投机、销售、娱乐业。':
    'Vũ Khúc và Tham Lang hội Mệnh, Tài tinh gặp sao khát vọng, cổ thư viết: “Vũ Tham bất phát thiếu niên nhân” — thường qua tuổi ba mươi mới tích lũy đủ để bứt phá mạnh mẽ. Trung vận trở đi dễ phát lớn nhờ nhân mạch và giao tế, hợp tài chính, kinh doanh, giải trí.',
  '七杀、破军、贪狼三星会命，开创闯荡之命格。一生变动多、不甘平凡，宜创业、军警、业务、销售。中年后才能稳定守成，年轻时易因冲动失利。':
    'Thất Sát, Phá Quân, Tham Lang hội chiếu cung Mệnh, là cách cục khai phá dấn thân. Cuộc đời nhiều biến động, không chịu an phận, hợp khởi nghiệp, quân cảnh, kinh doanh; qua trung vận mới dần ổn định, thời trẻ cần tránh nóng vội.',
  '天机太阴天同天梁四星齐入命迁财官，文质彬彬、聪慧善谋。最适合公职、学术、文艺、医疗、服务等需稳定累积的行业，不宜大冒险大投机。':
    'Bốn sao Thiên Cơ, Thái Âm, Thiên Đồng, Thiên Lương hội đủ trong Mệnh – Tài – Quan – Di, phong thái nho nhã, thông minh mưu lược; rất hợp công chức, học thuật, văn nghệ, y tế hoặc ngành tích lũy ổn định, không hợp đầu cơ mạo hiểm.',
  '廉贞天相同宫，印绶格局，主秉公处事、清廉之名，宜任公职、行政管理、法务、企划。怕见擎羊化忌，则反主官非。':
    'Liêm Trinh và Thiên Tướng đồng cung thành thế ấn thụ, chủ làm việc công tâm giữ phép tắc, có thanh danh, hợp công chức, quản trị, pháp lý, hoạch định; ngại gặp Kình Dương hoặc Hóa Kỵ dễ vướng kiện tụng thị phi.',
  '武曲七杀同宫，将星配财星，主果决刚毅、理财能力强，适合金融、军警、创业。但忌见化忌煞星，否则凶险。一生奋斗、积财但操心。':
    'Vũ Khúc, Thất Sát đồng cung là Tài tinh phối Tướng tinh, chủ tính khí quả quyết cứng cỏi, giỏi xoay xở tiền bạc, hợp tài chính, quân cảnh, lập nghiệp; kỵ gặp Hóa Kỵ và sát tinh kẻo nhiều hiểm trở, cả đời lập nghiệp vất vả mới tụ tài.',
  '天同天梁同宫，福星与荫星共会，主宽厚和善、乐于助人，宜医疗、教育、宗教、社会公益。但偏温和保守，难成大富大贵之局。':
    'Thiên Đồng và Thiên Lương đồng cung, Phúc tinh gặp Ấm tinh, chủ lòng nhân hậu rộng lượng, hay giúp người, hợp y dược, giáo dục, tôn giáo, công tác xã hội; tính hơi an phận nên khó thành đại phú đại quý bạo phát.',
  '太阳太阴分居命宫两侧夹照，光明磊落，一生贵人相助，事业蓬勃。男主官贵，女主旺夫兴家。日月须不落陷方为真夹。':
    'Thái Dương và Thái Âm chia nhau đứng hai bên giáp cung Mệnh, quang minh lỗi lạc, suốt đời được quý nhân trợ giúp, sự nghiệp khởi sắc; nam dễ hiển quý, nữ vượng phu ích gia (cần Nhật Nguyệt không lạc hãm mới đắc cách).',
  '巨门坐命子午，外表平凡而内蕴才学。早年默默无闻、中年方显贵气，宜走专业、研究、口才、传媒。需有禄权或文昌相助方能"凿石见玉"。':
    'Cự Môn thủ Mệnh tại Tý hoặc Ngọ, ngoài bình dị mà trong ẩn chứa tài học; tiền vận âm thầm tích lũy, trung vận mới hiển lộ tài hoa, hợp chuyên môn sâu, nghiên cứu, truyền thông, thuyết giảng (cần có Lộc Quyền hoặc Văn Xương mới “đẽo đá thấy ngọc”).',
  '命未空宫，对宫丑宫日月同辉拱照，号"明珠出海"。主出生平凡、后天努力出头，宜远赴他乡、学术研究或大公司高位，主大富大贵。':
    'Cung Mệnh tại Mùi Vô chính diệu, được Nhật Nguyệt đồng cung tại Sửu ở đối cung chiếu sáng, gọi là cách “Minh châu xuất hải”; xuất thân bình dị nhưng hậu vận vươn lên rực rỡ, hợp phát triển xa quê, học thuật hoặc giữ vị trí cao.',
  '紫微独坐命宫，帝王之星，自尊心强、有领导魅力。但紫微最忌"在野孤君"——若无左右辅弼相会，反成孤高自傲、易招毁谤。':
    'Tử Vi độc tọa cung Mệnh, khí chất đế vương, tự trọng cao và có sức hút lãnh đạo; nhưng sợ nhất rơi vào thế “tại dã cô quân” nếu thiếu Tả Phụ, Hữu Bật hội trợ, dễ thành cô độc kiêu ngạo hoặc chuốc gièm pha.',
  '左辅右弼夹命，传统论述认为此格象征贵人相助与福厚特质。适合走仕途、大企业管理等能发挥组织才能的方向。古书云"左辅右弼，终身福厚"——强调此格在组织协调中的优势。':
    'Tả Phù và Hữu Bật giáp hai bên cung Mệnh, tượng trưng cho phúc hậu và quý nhân nâng đỡ suốt đời, hợp quan lộ hoặc quản trị tổ chức lớn. Cổ thư chép: “Tả Phụ Hữu Bật, chung thân phúc hậu”.',
  '文昌文曲夹命宫，主聪明俊秀、文采斐然，宜走文教、学术、艺术、写作。古书云"昌曲夹命主科甲"，最利考运。':
    'Văn Xương, Văn Khúc giáp cung Mệnh, chủ thông minh thanh tú, văn chương xuất sắc, hợp văn giáo, học thuật, nghệ thuật, viết lách. Cổ thư chép: “Xương Khúc giáp Mệnh chủ khoa giáp”, rất lợi cho đường thi cử.',
  '天魁天钺夹命，男称天乙、女称玉堂，一生贵人提携。考试、求职、关键时刻常有意外贵人相助。':
    'Thiên Khôi, Thiên Việt giáp cung Mệnh (cặp quý nhân Thiên Ất và Ngọc Đường), cả đời hay được nâng đỡ; những lúc thi cử, cầu việc hay bước ngoặt quan trọng thường bất ngờ gặp người giúp sức.',
  '化禄、禄存同会命宫三方四正，财源涌动、衣食丰足。古书云"双禄朝垣，富比陶朱"，主一生不愁财，多有正财横财兼得。':
    'Hóa Lộc và Lộc Tồn cùng hội về Tam Phương Tứ Chính cung Mệnh, tài khí dồi dào, cơm áo sung túc. Cổ thư chép: “Song Lộc triều viên, phú tỷ Đào Chu”, chủ một đời không lo túng thiếu.',
  '化禄、化权、化科三吉化齐会命宫三方四正，号称"三奇加会"。主一生功名、财富、贵人三全，是紫微斗数最高吉格之一。':
    'Ba cát hóa Hóa Lộc, Hóa Quyền, Hóa Khoa cùng hội trong Tam Phương Tứ Chính cung Mệnh, gọi là “Tam Kỳ gia hội”, chủ công danh, tài lộc và quý nhân đủ đầy, thuộc hàng đại cát cách bậc nhất trong Tử Vi.',
  '化禄坐命，左右擎羊陀罗夹命，古书云"羊陀夹忌为败局"，主一生劳碌奔波、坎坷不顺、身心俱疲。需以德行修养与积极做事化解，凡事谨慎为上。':
    'Hóa Kỵ đóng Mệnh lại bị Kình Dương, Đà La kẹp hai bên; cổ thư chép “Dương Đà giáp Kỵ vi bại cục”, chủ đời nhiều vất vả trắc trở, tâm thân mỏi mệt, cần tu dưỡng bền bỉ và thận trọng trong mọi việc để hóa giải.',
  '火星铃星分居命宫前后两宫夹命，主性急、易冲动、突发意外或纠纷。需培养耐性、避免冲动决策。':
    'Hỏa Tinh và Linh Tinh đóng ở hai cung kề bên giáp cung Mệnh, chủ tính tình nóng nảy, dễ bốc đồng hoặc phát sinh bất ngờ, tranh chấp; cần rèn sự kiên nhẫn và tránh quyết định vội vàng.',
  '地空地劫夹命，主财来财去、思想脱俗、易遁入宗教哲学。古书云"空劫夹命，财不聚"。宜技艺、宗教、研究等不重物质之业。':
    'Địa Không, Địa Kiếp giáp cung Mệnh, chủ tiền bạc tụ rồi tán, tư tưởng thoát tục dễ hướng về triết học, tâm linh. Cổ thư viết: “Không Kiếp giáp Mệnh, tài bất tụ”, hợp kỹ nghệ, nghiên cứu hoặc lĩnh vực ít nặng vật chất.',
  '廉贞、七杀、擎羊三星会照命宫三方，传统论述中标记为需要特别关注的组合。此格在大限流年触发时提醒保持谨慎态度：驾驶安全、人际和平、医疗决策需理性——强调主动管理而非消极宿命。':
    'Ba sao Liêm Trinh, Thất Sát, Kình Dương hội chiếu tam phương cung Mệnh — tổ hợp truyền thống nhắc nhở cần đặc biệt thận trọng. Khi gặp hạn kích hoạt nên chú ý an toàn đi lại, giữ hòa khí và cân nhắc kỹ việc sức khỏe.',
  '巨门、火星、擎羊三星会照，传统古籍记载此格为需要警惕之组合（古文"终身缢死"为宿命论表述，今已不适用）。现代理解为：此组合象征直言易触发冲突、情绪激烈时需要自我觉察。修养方向是：练习温和表达、主动化解对立、培养情绪管理。':
    'Cự Môn, Hỏa Tinh, Kình Dương hội chiếu — cổ thư cảnh báo là tổ hợp nhiều xung sát (lời cổ mang sắc thái cực đoan ngày nay chỉ xem như lời răn). Hiểu theo hiện đại là dễ bộc trực gây va chạm và căng thẳng cảm xúc, nên rèn cách nói ôn hòa và làm chủ tâm tính.',
  '铃星、文昌、陀罗、武曲四星齐会，传统古籍记载此为需要特别关注之组合（古文"限至投河"为宿命论表述，非现代理解）。现代建议为：此组合在大限流年触发时，提醒理性处理重大决策、关注情绪波动、维持生活的稳定性——强调主动管理而非消极等待。':
    'Linh Tinh, Văn Xương, Đà La, Vũ Khúc hội chiếu — cổ thư xếp vào tổ hợp cần lưu tâm đặc biệt khi vận hạn đi qua (lời cổ mang tính cảnh báo cực đoan). Góc nhìn hiện đại khuyên giữ tỉnh táo trước các quyết định lớn, điều tiết cảm xúc và giữ nhịp sống ổn định.',
  '擎羊于午宫坐命，号"马头带箭"，古书云"威镇边疆"。此格象征果决行动力与竞争精神，适合需要执行力与果敢决策的职业方向。传统论述同时提醒此格需要配合吉利星曜才能最优发挥——强调组合影响而非单星独论。':
    'Kình Dương thủ Mệnh tại cung Ngọ, gọi là “Mã đầu đới tiễn”, cổ thư ví “uy trấn biên cương”. Biểu thị sức hành động quyết liệt và bản lĩnh cạnh tranh, hợp nghề cần thực thi táo bạo; cần thêm cát tinh phối hợp mới phát huy tốt nhất.',
  '禄存坐命，主一生衣食无忧、财禄稳定。性格保守，善积累，但羊陀夹禄须防小人。最宜配化禄、左辅右弼方为大格。':
    'Lộc Tồn thủ Mệnh chủ cả đời cơm áo đủ đầy, tài lộc ổn định. Tính tình thận trọng giỏi tích lũy, nhưng vì Kình Đà luôn giáp hai bên Lộc Tồn nên cần đề phòng tiểu nhân ganh ghét; phối thêm Hóa Lộc, Tả Hữu thì rất đẹp.',
  '禄存入身宫，主中年后财源稳定、得禄自享。倪师说「禄存入身，财气近身」——配偶或事业方向能带来稳定财禄。':
    'Lộc Tồn nhập cung Thân chủ từ trung vận tài nguyên vững vàng, có lộc tự hưởng. Thầy Nghê nói “Lộc Tồn nhập Thân, tài khí cận thân” — bạn đời hoặc hướng sự nghiệp giúp mang lại nguồn lộc bền bỉ.',
  '天马坐命，主一生奔波、动中得财，宜走商旅、外勤、跨界发展。倪师说「天马入命，无禄不发」——若再会禄存或化禄即「禄马交驰」之富格。':
    'Thiên Mã thủ Mệnh chủ cuộc đời hay dịch chuyển, cầu tài trong sự vận động, hợp thương mại, công tác xa, mở rộng thị trường. Thầy Nghê nhắc “Thiên Mã nhập Mệnh, vô Lộc bất phát” — gặp thêm Lộc Tồn hoặc Hóa Lộc sẽ thành cách phú quý “Lộc Mã giao trì”.',
  '天马在迁移宫，主外出有利、远行得财，宜异乡发展。配化禄主异地生财，配煞星则旅途多波折。':
    'Thiên Mã đóng cung Thiên Di chủ xuất ngoại thuận lợi, đi xa cầu tài rất hợp lập nghiệp phương xa; gặp Hóa Lộc dễ phát tài nơi đất khách, gặp sát tinh thì đường đi lắm trắc trở.',
  '文昌文曲同入命宫，主聪明俊秀、文采斐然，宜文学、教育、写作、咨询。最忌化忌——昌曲化忌主文书契约暗亏。':
    'Văn Xương, Văn Khúc đồng tọa cung Mệnh chủ thông minh thanh tú, tài hoa văn bút, hợp văn học, giáo dục, viết lách, tư vấn; kỵ nhất gặp Hóa Kỵ vì dễ thua thiệt về giấy tờ, khế ước.',
  '文昌文曲同会三方四正，主才华横溢、口才文笔俱佳。宜走需要表达与文采的行业，化科加持则名声大显。':
    'Văn Xương, Văn Khúc hội trong Tam Phương Tứ Chính chủ tài hoa rạng rỡ, giỏi cả diễn đạt lẫn văn chương; có thêm Hóa Khoa thì danh tiếng càng vang xa.',
  '左辅右弼同会命宫三方四正，主一生贵人不绝、人缘极佳。最宜领导岗位与团队合作型工作。倪师说「辅弼夹命，平生贵人多」——你不是单打独斗的命，要善用人际网络。':
    'Tả Phù, Hữu Bật cùng hội trong Tam Phương Tứ Chính cung Mệnh, suốt đời nhân duyên tốt và hay có người trợ lực, hợp vai trò lãnh đạo, phối hợp đội nhóm; cần biết phát huy mạng lưới quan hệ.',
  '天魁天钺同会命宫三方四正，主"天乙贵人"加持，关键时刻总有贵人提携。倪师说「魁钺夹命，必为贵人」——遇到困难时身边会出现得力相助者，宜主动维护人脉。':
    'Thiên Khôi, Thiên Việt cùng hội Tam Phương Tứ Chính cung Mệnh, được cát lực của cặp sao quý nhân nâng đỡ; lúc khó khăn thường có người ra tay giúp, nên chủ động giữ gìn nhân duyên.',
  '化科 + 化权 同会三方四正，主名权双美——既有学识/名声（科），又有掌控力（权），宜走"专业权威"路线（如医生、律师、教授、技术骨干），名利双收且根基扎实。':
    'Hóa Khoa và Hóa Quyền cùng hội Tam Phương Tứ Chính tạo thế danh quyền song mỹ — vừa có học thức uy tín (Khoa) vừa có thực quyền điều hành (Quyền), hợp làm chuyên gia đầu ngành như bác sĩ, luật sư, giảng viên, nòng cốt kỹ thuật.',

  // ── Điều kiện bắt buộc / điểm cộng / phá cách (patterns.ts) ──
  '紫微入命': 'Tử Vi nhập Mệnh',
  '左辅右弼同会三方四正': 'Tả Phù và Hữu Bật cùng hội Tam Phương Tứ Chính',
  '再会文昌或文曲': 'Hội thêm Văn Xương hoặc Văn Khúc',
  '魁钺贵人加照': 'Có quý nhân Khôi Việt gia chiếu',
  '紫微化权': 'Tử Vi Hóa Quyền',
  '地空地劫双夹会照（紫微忌空劫）': 'Địa Không, Địa Kiếp giáp hoặc hội chiếu (Tử Vi kỵ Không Kiếp)',
  '紫微天府同入命宫': 'Tử Vi và Thiên Phủ đồng tọa cung Mệnh',
  '紫微天府同宫（不在命宫，会照减力）': 'Tử Vi, Thiên Phủ đồng cung (không đóng Mệnh nên giảm lực)',
  '左辅右弼同会': 'Tả Phù, Hữu Bật đồng hội',
  '再会昌曲': 'Hội thêm Xương Khúc',
  '紫府宫坐空劫（破紫府之贵气）': 'Cung Tử Phủ gặp Không Kiếp (làm giảm quý khí)',
  '紫府宫见双煞同坐': 'Cung Tử Phủ có song sát đồng tọa',
  '天府坐命三方': 'Thiên Phủ đóng tam phương cung Mệnh',
  '天相坐命三方': 'Thiên Tướng đóng tam phương cung Mệnh',
  '两星不同宫': 'Hai sao không đồng cung',
  '命宫见禄': 'Cung Mệnh thấy Lộc',
  '再会左辅': 'Hội thêm Tả Phù',
  '命宫坐煞星': 'Cung Mệnh có sát tinh tọa thủ',
  '三方四正煞星过多': 'Tam Phương Tứ Chính quá nhiều sát tinh',
  '太阳会命宫三方': 'Thái Dương hội tam phương cung Mệnh',
  '天梁会命宫三方': 'Thiên Lương hội tam phương cung Mệnh',
  '文昌会命宫三方': 'Văn Xương hội tam phương cung Mệnh',
  '禄存会命宫三方': 'Lộc Tồn hội tam phương cung Mệnh',
  '太阳庙旺': 'Thái Dương miếu vượng',
  '天梁庙旺': 'Thiên Lương miếu vượng',
  '再会化科': 'Hội thêm Hóa Khoa',
  '太阳落陷（阳梁失辉）': 'Thái Dương lạc hãm (giảm ánh sáng của cách Dương Lương)',
  '三方煞重': 'Tam phương sát tinh nặng',
  '贪狼会照命宫三方': 'Tham Lang hội chiếu tam phương cung Mệnh',
  '贪狼庙旺': 'Tham Lang miếu vượng',
  '贪狼化禄/化权': 'Tham Lang Hóa Lộc / Hóa Quyền',
  '贪狼宫又见羊陀（破横发之力）': 'Cung Tham Lang lại gặp Kình Đà (chiết giảm lực bạo phát)',
  '贪狼遇空劫（财来财去）': 'Tham Lang gặp Không Kiếp (tài lộc tụ tán thất thường)',
  '武曲贪狼同宫（丑/未）': 'Vũ Khúc, Tham Lang đồng cung (Sửu / Mùi)',
  '武曲贪狼对宫拱照': 'Vũ Khúc, Tham Lang đối cung xung chiếu',
  '会照命宫三方': 'Hội chiếu tam phương cung Mệnh',
  '再遇火星/铃星（火贪/铃贪叠加）': 'Gặp thêm Hỏa Tinh / Linh Tinh (cộng hưởng Hỏa Tham / Linh Tham)',
  '武曲化禄': 'Vũ Khúc Hóa Lộc',
  '武贪宫见羊陀': 'Cung Vũ Tham gặp Kình Đà',
  '武贪宫遇空劫': 'Cung Vũ Tham gặp Không Kiếp',
  '七杀、破军、贪狼三星齐入命宫三方四正': 'Ba sao Thất Sát, Phá Quân, Tham Lang hội đủ trong Tam Phương Tứ Chính cung Mệnh',
  '三方有化禄或化权（动得有力）': 'Tam phương có Hóa Lộc hoặc Hóa Quyền (biến động có lực)',
  '辅弼同会（变动中得贵人）': 'Tả Hữu đồng hội (trong biến động vẫn gặp quý nhân)',
  '煞星过重（动而无成）': 'Sát tinh quá nặng (bôn ba mà khó thành)',
  '命坐空劫（动得辛苦）': 'Mệnh tọa Không Kiếp (vất vả nhiều)',
  '天机、太阴、天同、天梁四星齐入命宫三方四正': 'Bốn sao Thiên Cơ, Thái Âm, Thiên Đồng, Thiên Lương hội đủ Tam Phương Tứ Chính cung Mệnh',
  '煞星过多（机月同梁忌煞）': 'Quá nhiều sát tinh (cách Cơ Nguyệt Đồng Lương kỵ sát)',
  '命宫坐煞': 'Cung Mệnh có sát tinh tọa thủ',
  '廉贞天相同宫': 'Liêm Trinh, Thiên Tướng đồng cung',
  '见禄存或廉贞化禄': 'Thấy Lộc Tồn hoặc Liêm Trinh Hóa Lộc',
  '左辅会照': 'Tả Phù hội chiếu',
  '廉相宫坐擎羊（廉杀羊倾向）': 'Cung Liêm Tướng có Kình Dương đồng tọa',
  '廉贞化忌': 'Liêm Trinh Hóa Kỵ',
  '武曲七杀同宫': 'Vũ Khúc, Thất Sát đồng cung',
  '武曲化权': 'Vũ Khúc Hóa Quyền',
  '武曲化忌（武曲化忌为财劫之兆）': 'Vũ Khúc Hóa Kỵ (dấu hiệu hao tổn tiền bạc)',
  '武杀宫煞星过多': 'Cung Vũ Sát quá nhiều sát tinh',
  '天同天梁同宫': 'Thiên Đồng, Thiên Lương đồng cung',
  '文昌会照': 'Văn Xương hội chiếu',
  '天同化禄': 'Thiên Đồng Hóa Lộc',
  '煞星同坐': 'Có sát tinh đồng tọa',
  '未宫日月同辉（古书云未宫日月双美）': 'Nhật Nguyệt đồng cung tại Mùi (cổ thư khen đẹp)',
  '昌曲会照': 'Xương Khúc hội chiếu',
  '日月宫煞星同坐': 'Cung Nhật Nguyệt có sát tinh đồng tọa',
  '太阳太阴分居命宫前后两宫': 'Thái Dương và Thái Âm chia nhau đứng trước sau giáp cung Mệnh',
  '太阴庙旺': 'Thái Âm miếu vượng',
  '日月落陷（夹命无光）': 'Nhật Nguyệt lạc hãm (giáp Mệnh kém sáng)',
  '寅宫太阳庙旺，巨门得日光化解是非': 'Thái Dương miếu vượng tại Dần giúp Cự Môn giải bớt thị phi',
  '巨门化禄/化权（口才生财）': 'Cự Môn Hóa Lộc / Hóa Quyền (khẩu tài sinh tài)',
  '巨门化忌（口舌官非）': 'Cự Môn Hóa Kỵ (khẩu thiệt, kiện tụng)',
  '申宫太阳偏西，巨门暗曜更显': 'Tại Thân Thái Dương ngả chiều, tính ám của Cự Môn lộ rõ hơn',
  '巨门化禄/化权': 'Cự Môn Hóa Lộc / Hóa Quyền',
  '文昌会照（石中隐玉得明）': 'Văn Xương hội chiếu (ngọc ẩn trong đá được mài sáng)',
  '巨门化忌（玉藏深泥）': 'Cự Môn Hóa Kỵ (ngọc ẩn sâu khó phát lộ)',
  '命坐煞星': 'Mệnh có sát tinh tọa thủ',
  '命宫在未为空宫': 'Cung Mệnh tại Mùi là cung Vô chính diệu',
  '对宫丑宫为太阳太阴同度': 'Đối cung Sửu có Thái Dương, Thái Âm đồng độ',
  '辅弼相助': 'Có Tả Hữu trợ giúp',
  '煞星会照（珠光黯淡）': 'Sát tinh hội chiếu (làm mờ ánh ngọc)',
  '紫微独坐命宫（无天府同坐）': 'Tử Vi độc tọa cung Mệnh (không có Thiên Phủ đồng tọa)',
  '文昌文曲同会': 'Văn Xương, Văn Khúc đồng hội',
  '无辅弼（孤君无臣）': 'Thiếu Tả Hữu (cô quân vô thần)',
  '紫微遇空劫（古书最忌）': 'Tử Vi gặp Không Kiếp (cổ thư rất kỵ)',
  '左辅右弼分居命宫前后两宫': 'Tả Phù, Hữu Bật đứng hai bên giáp cung Mệnh',
  '再会魁钺': 'Hội thêm Khôi Việt',
  '文昌文曲分居命宫前后两宫': 'Văn Xương, Văn Khúc đứng hai bên giáp cung Mệnh',
  '天魁天钺分居命宫前后两宫': 'Thiên Khôi, Thiên Việt đứng hai bên giáp cung Mệnh',
  '化禄会照三方四正': 'Hóa Lộc hội chiếu Tam Phương Tứ Chính',
  '禄存会照三方四正': 'Lộc Tồn hội chiếu Tam Phương Tứ Chính',
  '命坐空劫（双禄遇空，财来财去）': 'Mệnh tọa Không Kiếp (Song Lộc ngộ Không, tài tụ rồi tán)',
  '化禄、化权、化科三吉化齐会命宫三方四正': 'Ba cát hóa Lộc – Quyền – Khoa cùng hội Tam Phương Tứ Chính cung Mệnh',
  '化忌坐命': 'Hóa Kỵ đóng cung Mệnh',
  '擎羊陀罗分居命宫前后两宫': 'Kình Dương, Đà La đứng hai bên giáp cung Mệnh',
  '火星铃星分居命宫前后两宫': 'Hỏa Tinh, Linh Tinh đứng hai bên giáp cung Mệnh',
  '地空地劫分居命宫前后两宫': 'Địa Không, Địa Kiếp đứng hai bên giáp cung Mệnh',
  '廉贞、七杀、擎羊三星会照三方四正': 'Liêm Trinh, Thất Sát, Kình Dương hội chiếu Tam Phương Tứ Chính',
  '巨门、火星、擎羊三星会照三方四正': 'Cự Môn, Hỏa Tinh, Kình Dương hội chiếu Tam Phương Tứ Chính',
  '铃星、文昌、陀罗、武曲四星会照三方四正': 'Linh Tinh, Văn Xương, Đà La, Vũ Khúc hội chiếu Tam Phương Tứ Chính',
  '擎羊于午宫坐命': 'Kình Dương thủ Mệnh tại cung Ngọ',
  '再会七杀或破军（武职大贵）': 'Hội thêm Thất Sát hoặc Phá Quân (võ chức đại quý)',
  '禄存入命宫': 'Lộc Tồn nhập cung Mệnh',
  '禄存入身宫': 'Lộc Tồn nhập cung Thân',
  '天马入命宫': 'Thiên Mã nhập cung Mệnh',
  '天马入迁移宫': 'Thiên Mã nhập cung Thiên Di',
  '文昌、文曲同会命宫三方四正': 'Văn Xương, Văn Khúc cùng hội Tam Phương Tứ Chính cung Mệnh',
  '左辅、右弼同会命宫三方四正': 'Tả Phù, Hữu Bật cùng hội Tam Phương Tứ Chính cung Mệnh',
  '天魁、天钺同会命宫三方四正': 'Thiên Khôi, Thiên Việt cùng hội Tam Phương Tứ Chính cung Mệnh',
  '化科、化权同会命宫三方四正': 'Hóa Khoa, Hóa Quyền cùng hội Tam Phương Tứ Chính cung Mệnh',

  // ── Lời chú cổ thư nguyên văn (patterns-ding*.ts) ──
  // Định Quý Cục
  '不坐空亡，遇逢本宫有吉星是也': 'Không đóng cung Không Vong, bản cung lại gặp cát tinh vậy.',
  '日在卯守命是也，守官禄宫亦然': 'Thái Dương tại Mão thủ Mệnh, hoặc thủ cung Quan Lộc cũng vậy.',
  '月在亥守命是也，又名月朗天门': 'Thái Âm tại Hợi thủ Mệnh, còn gọi là Nguyệt lãng thiên môn.',
  '月在子宫守田宅是也': 'Thái Âm tại cung Tý thủ cung Điền Trạch vậy.',
  '紫微守命，二星来拱是也，夹之亦然': 'Tử Vi thủ Mệnh có hai sao Tả Hữu củng chiếu, hoặc giáp hai bên cũng vậy.',
  '紫微左右同守命是也，更会相武阴妙上': 'Tử Vi cùng Tả Hữu đồng thủ Mệnh, hội thêm Tướng, Vũ, Âm càng đẹp.',
  '禄守命，梁相来夹是也，入财亦然': 'Lộc Tồn thủ Mệnh có Thiên Lương, Thiên Tướng giáp hai bên; nhập cung Tài Bạch cũng vậy.',
  '马前有禄，印星同宫是也': 'Trước Thiên Mã có Lộc Tồn (hoặc Hóa Lộc), lại thêm Ấn tinh đồng cung vậy.',
  '谓魁钺在命迭相坐拱是也': 'Chỉ Thiên Khôi, Thiên Việt đóng Mệnh và đối cung tương chiếu vậy.',
  '谓马有刃是也，不是居午格': 'Ý nói Thiên Mã gặp Kình Dương (nhận), không phải cách Kình Dương cư Ngọ.',
  '见前批注。〈骨髓赋〉：「七杀朝斗，爵禄荣昌」': 'Xem chú giải trước. Cốt Tủy Phú viết: “Thất Sát triều Đẩu, tước lộc vinh xương.”',
  '见前批注。通行解：太阳在巳、太阴在酉，命坐巳或酉': 'Xem chú giải trước. Cách hiểu phổ thông: Thái Dương tại Tỵ, Thái Âm tại Dậu, Mệnh đóng Tỵ hoặc Dậu.',
  '见前批注。命未空宫，对宫丑日月同度拱照': 'Xem chú giải trước. Mệnh ở Mùi Vô chính diệu, đối cung Sửu có Nhật Nguyệt đồng độ xung chiếu.',
  '见前批注。日月同宫守命': 'Xem chú giải trước. Thái Dương, Thái Âm đồng cung thủ Mệnh.',
  '天刑廉贞同临身命，主武勇之人': 'Thiên Hình và Liêm Trinh cùng lâm Thân Mệnh, chủ người dũng võ.',
  '见前批注。科权禄三化会命三方': 'Xem chú giải trước. Ba hóa Khoa, Quyền, Lộc hội tam phương cung Mệnh.',
  '谓二星守命同居庙旺是也': 'Chỉ Tham Lang và Hỏa Tinh cùng thủ Mệnh ở đất miếu vượng vậy.',
  '武守命卯宫是也，余不是': 'Vũ Khúc thủ Mệnh tại cung Mão vậy, các cung khác không phải.',
  '见前批注。命寅申，府相分居财帛、官禄朝命': 'Xem chú giải trước. Mệnh tại Dần/Thân, Thiên Phủ và Thiên Tướng đóng Tài Bạch, Quan Lộc chầu về Mệnh.',
  '见前批注。命坐寅申，紫府同宫': 'Xem chú giải trước. Mệnh đóng Dần hoặc Thân, Tử Vi và Thiên Phủ đồng cung.',
  '见前批注。昌曲夹命（暗拱）': 'Xem chú giải trước. Văn Xương, Văn Khúc giáp Mệnh (ám củng).',
  '二星守命庙旺是也，陷不是': 'Hai sao Quyền, Lộc thủ Mệnh ở đất miếu vượng vậy, lạc hãm thì không phải.',
  '辰戌丑未守命遇吉是也': 'Kình Dương đóng tại Thìn, Tuất, Sửu, Mùi thủ Mệnh gặp cát tinh vậy.',
  '见前批注。巨门天机同宫卯守命': 'Xem chú giải trước. Cự Môn và Thiên Cơ đồng cung tại Mão thủ Mệnh.',
  '见前批注。禄存守命（明），对宫化禄（暗）': 'Xem chú giải trước. Lộc Tồn thủ Mệnh (minh), đối cung có Hóa Lộc (ám).',
  '见前批注（所指赋句不明，通行注家有二解）': 'Xem chú giải trước (câu phú gốc chưa rõ mạch, các nhà chú giải có hai cách hiểu).',
  '紫微守命，前后有日月来夹是也': 'Tử Vi thủ Mệnh, trước sau có Thái Dương, Thái Âm giáp chiếu vậy.',

  // Định Phú Cục
  '相守命，武梁来夹是也，田宅宫亦然': 'Thiên Tướng thủ Mệnh có Vũ Khúc (hoặc Lộc) và Thiên Lương giáp; cung Điền Trạch cũng vậy.',
  '武守命，日月来夹是也，财帛宫亦然': 'Vũ Khúc thủ Mệnh có Thái Dương, Thái Âm giáp; cung Tài Bạch cũng vậy.',
  '马守命，武禄来夹是也，逢生旺尤妙': 'Thiên Mã thủ Mệnh có Vũ Khúc, Lộc Tồn giáp; gặp cung sinh vượng càng hay.',
  '身临田宅，梁相拱冲是也，勿坐空亡': 'Thân lâm Điền Trạch có Thiên Lương, Thiên Tướng củng chiếu vậy, chớ đóng Không Vong.',
  '日月临田宅宫是也，喜居墓库': 'Thái Dương, Thái Âm lâm cung Điền Trạch vậy, ưa đóng đất mộ khố.',
  '太阳单守，命在午宫是也': 'Thái Dương độc thủ, cung Mệnh đóng tại Ngọ vậy.',

  // Định Bần Tiện Cục
  '命坐空亡逢廉贞是也': 'Mệnh đóng cung Không Vong lại gặp Liêm Trinh vậy.',
  '禄坐空亡又逢空劫杀星是也': 'Lộc đóng cung Không Vong lại gặp Không Kiếp và sát tinh vậy.',
  '马既落亡，虽禄冲会无用，主奔波': 'Thiên Mã đã rơi Không Vong, dẫu có Lộc xung hội cũng khó thành, chủ đời bôn ba.',
  '日月反背又逢巨暗是也': 'Nhật Nguyệt phản bối lại gặp ám tinh Cự Môn vậy.',
  '武贞同守身命是也': 'Vũ Khúc và Liêm Trinh đồng thủ Thân Mệnh vậy.',
  '谓破守命星陷地是也': 'Chỉ Phá Quân thủ Mệnh tại nơi hãm địa vậy.',
  '谓四杀守身命而言临陷地是也': 'Chỉ Tứ Sát thủ Thân Mệnh lại rơi vào đất hãm vậy.',
  '谓禄存化禄坐命遇空劫是也': 'Chỉ Lộc Tồn hoặc Hóa Lộc tọa Mệnh mà gặp Địa Không, Địa Kiếp vậy.',

  // Định Tạp Cục
  '身命虽弱二限逢禄马是也': 'Thân Mệnh tuy yếu nhưng nhị hạn gặp Lộc Mã vậy.',
  '谓限破恶星而行吉地是也': 'Chỉ đại hạn vượt qua ác tinh mà đi vào đất cát vậy.',
  '限逢七杀禄马空亡是也': 'Đại hạn gặp Thất Sát cùng Lộc Mã rơi Không Vong vậy.',
  '少年不遂四十后行墓运是也': 'Tuổi trẻ chưa toại chí, ngoài 40 đi vào vận mộ khố vậy.',
  '前限接后限连绵不分是也': 'Hạn trước nối hạn sau chìm nổi triền miên khó dứt vậy.',
  '一年好一年不好是也': 'Một năm tốt lại xen một năm xấu vậy.',
  '命有主星限前则发限衰不发是也': 'Mệnh có chính tinh, gặp hạn vượng thì phát, gặp hạn suy thì kém vậy.',
  '谓命衰限好是也': 'Chỉ bản mệnh suy yếu nhưng gặp đại hạn tốt vậy.',
};
