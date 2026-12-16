/**
 * Từ điển mô tả sao & Tứ Hóa (Giai đoạn 2):
 * - components/StarDetailPanel.tsx (14 chính tinh + 14 phụ/sát tinh + nhãn)
 * - lib/ziwei/constants.ts (STAR_DESCRIPTIONS)
 * - app/page.tsx (STAR_BRIEF, SIHUA_BRIEF)
 * - lib/seo/knowledge.ts (STAR_BRIEF_SEO)
 * Luôn dùng dấu kiểu cũ: Hóa, Hỏa, Thủy, Hỷ, Kỵ, Quý.
 */

export const CAU_SAO: Record<string, string> = {
  // ── Nhãn & phân loại trong StarDetailPanel ──
  '主星': 'Chính tinh',
  '吉星': 'Cát tinh',
  '煞星': 'Sát tinh',
  '杂星': 'Tạp tinh',
  '星曜特质': 'Đặc tính tinh diệu',
  '古书原文': 'Nguyên văn cổ thư',
  '倪海厦老师解读': 'Luận giải của thầy Nghê Hải Hạ',
  '事业方向': 'Định hướng sự nghiệp',
  '感情特质': 'Đặc điểm tình cảm',
  '财运分析': 'Phân tích tài lộc',
  '健康提示': 'Lưu ý sức khỏe',
  '最佳宫位': 'Cung đắc vị',
  '注意宫位': 'Cung cần lưu ý',

  // ── Tính chất & từ khóa trong STAR_DESCRIPTIONS (constants.ts) ──
  '中性偏吉': 'Trung tính thiên cát',
  '中性': 'Trung tính',
  '凶中带吉': 'Hung trung đới cát',
  '凶星': 'Hung tinh',
  '帝王': 'Đế vương',
  '谋略': 'Mưu lược',
  '刑囚': 'Hình tù',
  '阴柔': 'Âm nhu',
  '破坏': 'Phá bỏ',

  // ── 14 chính tinh: STAR_DETAIL (StarDetailPanel.tsx) ──
  // Tử Vi
  '倪师认为紫微是皇帝星，坐命宫者有孤傲之气，喜独处，不喜被人管辖。紫微需要左辅右弼相夹才能发挥帝王气质，否则只是孤君，富而不贵。紫微在辰戌宫最佳，与天府形成双星格局，财官双美，可出将入相。紫微最怕火星、铃星、擎羊、陀罗同宫，加煞则孤贵，有权而无财。':
    'Thầy Nghê xem Tử Vi là sao Đế tinh; người có Tử Vi thủ Mệnh thường có khí chất cao ngạo, thích độc lập, không ưa bị người khác kiềm tỏa. Tử Vi cần có Tả Phù, Hữu Bật phò tá hoặc giáp chiếu mới phát huy trọn vẹn uy nghi bậc đế vương, bằng không chỉ là “cô quân”, giàu mà không quý. Tử Vi đóng ở Thìn, Tuất là đẹp nhất, dễ phối cùng Thiên Phủ thành thế Tài Quan song mỹ, có thể xuất tướng nhập tướng. Sao này kỵ nhất đồng cung với Hỏa Tinh, Linh Tinh, Kình Dương, Đà La; gặp sát tinh thì cô quý, có quyền mà khó tụ tài.',
  '古诀：「紫微帝座临命主尊贵，统领众星，坐命者主权威显达。」南北山人注：「紫微守命于辰位，财官双美，出将入相，位至三公；子宫安命者，富贵不耐久，日后不美。」':
    'Cổ quyết chép: “Tử Vi đế tọa lâm Mệnh chủ tôn quý, thống lĩnh chúng tinh, tọa Mệnh giả chủ uy quyền hiển đạt.” Nam Bắc Sơn Nhân chú: “Tử Vi thủ Mệnh tại cung Thìn, Tài Quan song mỹ, xuất tướng nhập tướng, vị trí Tam Công; an Mệnh tại cung Tý, phú quý khó bền, hậu vận kém đẹp.”',
  '命宫（辰戌）、官禄宫': 'Cung Mệnh (Thìn, Tuất), cung Quan Lộc',
  '疾厄宫、夫妻宫': 'Cung Tật Ách, cung Phu Thê',
  '政界、管理层、独立创业，天生帝王气质，适合独当一面的领导岗位':
    'Chính giới, quản lý cấp cao, tự lập nghiệp; mang sẵn khí chất lãnh đạo, hợp vị trí đứng mũi chịu sào.',
  '感情被动，自尊心强，需对方主动，有孤独倾向，晚婚则吉':
    'Tình cảm thụ động, lòng tự tôn cao, cần đối phương chủ động, dễ có xu hướng cô độc; kết hôn muộn thì tốt.',
  '财运稳定，守成强于进取，辰戌位财官双美，最宜积累型投资':
    'Tài lộc ổn định, giỏi giữ thành quả hơn là liều lĩnh; đóng tại Thìn, Tuất là thế Tài Quan song mỹ, hợp đầu tư tích lũy dài hạn.',
  '土属性，注意脾胃、消化系统。忌过劳，宜保持规律作息':
    'Thuộc hành Thổ, cần chú ý tỳ vị và hệ tiêu hóa; tránh lao lực quá độ, nên giữ nếp sinh hoạt điều độ.',

  // Thiên Cơ
  '倪师说天机是参谋星，最聪明的星，但聪明外漏则伤身。天机化忌最麻烦，代表聪明反被聪明误。天机属木，善变灵动，在命宫者思维敏捷，但往往多谋少决，需离开故乡远行才能发展，应事机变、随机应变是其最大特质。':
    'Thầy Nghê gọi Thiên Cơ là sao tham mưu, thông minh bậc nhất, nhưng để cái khôn lộ liễu quá dễ tự chuốc hại vào thân. Thiên Cơ Hóa Kỵ là đáng ngại nhất, ứng vào cảnh “thông minh quá hóa dại”. Thiên Cơ thuộc Mộc, linh hoạt biến hóa; thủ cung Mệnh thì tư duy nhạy bén nhưng hay đa mưu thiếu quyết, thường phải rời quê lập nghiệp mới mở mang được, sở trường lớn nhất là ứng biến linh hoạt.',
  '古诀：「为人生精滑，自好作经营，天机星属木，商买皆多机见，离宗必远亲，机谋必远离亲。」南北山人注：「天机居庙旺地，主人生精明，善策划；居陷地则暗淡，人人皆从商为业。」':
    'Cổ quyết chép: “Vi nhân sinh tinh hoạt, tự hiếu tác kinh doanh, Thiên Cơ tinh thuộc Mộc, thương mại giai đa cơ kiến, ly tông tất viễn thân, cơ mưu tất viễn ly thân.” Nam Bắc Sơn Nhân chú: “Thiên Cơ cư miếu vượng địa, chủ tính tình tinh anh, giỏi trù hoạch; cư hãm địa thì tối tăm, phần nhiều phải mưu sinh bằng buôn bán.”',
  '命宫（卯位）、官禄宫': 'Cung Mệnh (Mão), cung Quan Lộc',
  '夫妻宫': 'Cung Phu Thê',
  '技术专家、谋士、研究员、IT、策划，动脑胜于动手，适合离乡发展':
    'Chuyên gia kỹ thuật, quân sư, nghiên cứu, công nghệ thông tin, hoạch định chiến lược; thiên về trí óc hơn chân tay, hợp lập nghiệp xa quê.',
  '感情多变，想法太多，难以专一，宜晚婚，婚后需学会放下思虑':
    'Tình cảm hay thay đổi, suy nghĩ quá nhiều nên khó chuyên nhất; nên lập gia đình muộn và học cách bớt lo nghĩ.',
  '靠智慧与技能赚钱，不擅守财，以专业技术为业则财运稳定':
    'Kiếm tiền bằng trí tuệ và tay nghề chuyên môn, không giỏi giữ của; lấy nghề chuyên sâu làm gốc thì tài vận vững.',
  '木属性，注意肝胆、神经系统。心思过重易失眠，宜练习静心冥想':
    'Thuộc hành Mộc, chú ý gan mật và hệ thần kinh; suy nghĩ nhiều dễ mất ngủ, nên tập tĩnh tâm điều hòa.',

  // Thái Dương
  '倪师认为太阳是大男人主义的星，在卯至午位入庙，光明正大；午后渐落陷。太阳坐命的人慷慨好面子，男命宜，女命太强势。太阳代表父亲与长辈，在命宫主人性格外向开朗，喜被众人看见，最宜公职或公众事业。落陷者先勤后懒，孤寡劳碌。':
    'Thầy Nghê ví Thái Dương là ngôi sao mang khí chất nam tính mạnh: từ cung Mão đến Ngọ là đắc miếu, quang minh chính đại; qua Ngọ thì dần lạc hãm. Người có Thái Dương thủ Mệnh hào phóng, trọng thể diện, hợp với nam mệnh còn nữ mệnh thì dễ quá cứng cỏi. Thái Dương tượng trưng cho cha và bậc trưởng bối; nhập Mệnh thì tính tình cởi mở, thích tỏa sáng trước đám đông, rất hợp công chức hoặc việc công chúng. Nếu lạc hãm dễ “tiên cần hậu lãn”, cô độc vất vả.',
  '古诀：「太阳居午为入庙，光辉大放，主贵显，男命最佳；落陷则孤寡劳碌，先勤后懒。」南北山人注：「太阳在午宫守命，财官双美，出将入相；辰位安命，中年财官变美，乙年生人遇凶亦大利。」':
    'Cổ quyết chép: “Thái Dương cư Ngọ vi nhập miếu, quang huy đại phóng, chủ quý hiển, nam mệnh tối giai; lạc hãm tắc cô quả lao lục, tiên cần hậu lãn.” Nam Bắc Sơn Nhân chú: “Thái Dương thủ Mệnh tại cung Ngọ, Tài Quan song mỹ, xuất tướng nhập tướng; an Mệnh tại Thìn thì trung niên Tài Quan khởi sắc, người tuổi Ất gặp hung vẫn đại lợi.”',
  '命宫（卯至午）、官禄宫': 'Cung Mệnh (Mão đến Ngọ), cung Quan Lộc',
  '夫妻宫（女命）、疾厄宫': 'Cung Phu Thê (nữ mệnh), cung Tật Ách',
  '公职、政界、管理、公关、教育、传媒，喜欢站在众人面前，适合公众事业':
    'Công chức, chính giới, quản lý, đối ngoại, giáo dục, truyền thông; ưa xuất hiện trước công chúng, hợp sự nghiệp mang tính cộng đồng.',
  '男命缘佳但花心，女命独立强势，婚姻需磨合，宜找温柔体贴的伴侣':
    'Nam mệnh đào hoa nhưng dễ đa tình; nữ mệnh độc lập, mạnh mẽ, hôn nhân cần nhường nhịn dung hòa, hợp bạn đời dịu dàng.',
  '财运靠努力，慷慨好施，不擅积累；入庙财运旺，落陷财运起伏':
    'Tài lộc đến từ công sức tự thân, hào sảng hay giúp người nhưng khó tụ; nhập miếu thì tài vượng, lạc hãm thì lên xuống thất thường.',
  '火属性，注意心脏、眼睛。落陷位时易过劳，需注意充分休息':
    'Thuộc hành Hỏa, chú ý tim mạch và mắt; khi lạc hãm dễ lao lực quá sức, cần nghỉ ngơi điều độ.',

  // Vũ Khúc
  '倪师视武曲为财帛主星，刚硬不屈，最怕孤克。武曲坐命的人意志坚定，适合金融、理财，但感情上太直，容易伤人。武曲化忌要小心意外血光。武曲在辰戌丑未得旺地，与七杀同宫可成将财格，是极佳的财富格局。':
    'Thầy Nghê xem Vũ Khúc là chủ tinh cung Tài Bạch, tính cương nghị bất khuất nhưng rất sợ cô khắc. Người có Vũ Khúc thủ Mệnh ý chí sắt đá, hợp tài chính, quản lý tiền bạc, song trong tình cảm lại quá thẳng thắn dễ làm tổn thương người thân. Vũ Khúc Hóa Kỵ cần đề phòng tai nạn đổ máu. Đóng ở Thìn, Tuất, Sửu, Mùi là đất vượng; đồng cung với Thất Sát thành Tướng Tài cách, là đại cách về tiền tài.',
  '古诀：「武曲属金，刚强之性，一生多刑克；守命于旺地，出将入相。」南北山人注：「武曲守命，三方四正俱吉，财官双美，武职加辅弼昌曲，亦主大贵；与七杀同宫，为将财格，主大富。」':
    'Cổ quyết chép: “Vũ Khúc thuộc Kim, cương cường chi tính, nhất sinh đa hình khắc; thủ Mệnh vu vượng địa, xuất tướng nhập tướng.” Nam Bắc Sơn Nhân chú: “Vũ Khúc thủ Mệnh, Tam Phương Tứ Chính câu cát, Tài Quan song mỹ, võ chức gia Phụ Bật Xương Khúc diệc chủ đại quý; đồng cung Thất Sát vi Tướng Tài cách, chủ đại phú.”',
  '命宫（辰戌丑未）、财帛宫、官禄宫': 'Cung Mệnh (Thìn, Tuất, Sửu, Mùi), cung Tài Bạch, cung Quan Lộc',
  '金融、军警、会计、工程，执行力极强，适合需要魄力与决断力的领域':
    'Tài chính, quân đội – công an, kế toán, kỹ thuật; năng lực thực thi cực mạnh, hợp lĩnh vực cần bản lĩnh và sự quyết đoán.',
  '感情直来直往，缺乏情趣，需要温柔伴侣互补，忌感情孤克':
    'Tình cảm bộc trực, thiếu lãng mạn, cần người bạn đời dịu dàng bù đắp để tránh cô khắc trong hôn nhân.',
  '财星本命，财运极强，理财能力超群，辰戌位财官双美':
    'Chính là Tài tinh nhập Mệnh, tài vận cực vượng, năng lực quản lý tài chính xuất sắc; đóng tại Thìn, Tuất là Tài Quan song mỹ.',
  '金属性，注意肺部、呼吸系统、牙齿。化忌时需防意外血光之灾':
    'Thuộc hành Kim, chú ý phổi, hệ hô hấp và răng; gặp Hóa Kỵ phải đề phòng tai nạn thương tích, đổ máu.',

  // Thiên Đồng
  '倪师说天同是福星，最懒的星。天同坐命喜享福，不爱竞争，适合稳定工作。天同与天梁同宫最好，可以享福又有保障。天同化禄是最美的化禄，主一生衣食无忧，快乐悠游。天同忌落陷，落陷则福减，需与凶星化解。':
    'Thầy Nghê bảo Thiên Đồng là Phúc tinh, cũng là ngôi sao “lười” nhất. Người có Thiên Đồng thủ Mệnh thích an nhàn hưởng phúc, ngại tranh đấu, hợp công việc ổn định. Thiên Đồng đồng cung với Thiên Lương là đẹp nhất, vừa có phúc hưởng lại có chỗ dựa che chở. Thiên Đồng Hóa Lộc là cách Hóa Lộc đẹp nhất, chủ cả đời cơm áo đủ đầy, vui vẻ ung dung. Sao này sợ lạc hãm vì phúc khí giảm sút, phải gặp thêm sao chế hóa.',
  '古诀：「天同为福德之星，坐命者享福有余，主一生逍遥自在，不必劳苦。」南北山人注：「天同守命，三方无煞，一生快乐，衣食丰足；加吉星则富贵双全，为人温和，多人缘。」':
    'Cổ quyết chép: “Thiên Đồng vi Phúc Đức chi tinh, tọa Mệnh giả hưởng phúc hữu dư, chủ nhất sinh tiêu dao tự tại, bất tất lao khổ.” Nam Bắc Sơn Nhân chú: “Thiên Đồng thủ Mệnh, tam phương vô sát, nhất sinh khoái lạc, y thực phong túc; gia cát tinh tắc phú quý song toàn, vi nhân ôn hòa, đa nhân duyên.”',
  '命宫、福德宫': 'Cung Mệnh, cung Phúc Đức',
  '官禄宫': 'Cung Quan Lộc',
  '服务业、娱乐、餐饮、文艺，轻松愉快的环境最适合，忌高压竞争':
    'Dịch vụ, giải trí, ẩm thực, văn nghệ; hợp môi trường nhẹ nhàng thoải mái, kỵ áp lực cạnh tranh gay gắt.',
  '感情温和，不主动，容易被动接受，婚姻较稳定，性格随和可亲':
    'Tình cảm ôn hòa, ít chủ động và dễ thuận theo duyên số; hôn nhân khá ổn định nhờ tính tình dễ mến.',
  '财运不突出，靠稳定薪资，不擅投机，衣食无忧但难大富':
    'Tài lộc không quá bứt phá, chủ yếu nhờ lương bổng ổn định, không hợp đầu cơ; đủ ăn mặc nhưng khó đại phú.',
  '水属性，注意肾脏、膀胱。体质较弱，宜适度运动，保持轻松心态':
    'Thuộc hành Thủy, chú ý thận và bàng quang; thể chất hơi yếu, nên vận động vừa sức và giữ tinh thần thư thái.',

  // Liêm Trinh
  '倪师认为廉贞是次桃花，才华横溢但感情复杂。廉贞化忌非常凶，代表官司、牢狱、意外。廉贞与天相同宫则化凶为吉，成为行政印绶之格。廉贞五行属火，性格刚烈，一生多起伏，才艺出众，若能守正不邪，可成大器。':
    'Thầy Nghê nhận định Liêm Trinh là sao Thứ Đào Hoa, tài hoa dồi dào nhưng đường tình cảm phức tạp. Liêm Trinh Hóa Kỵ rất hung, ứng với kiện tụng, tù tội, tai nạn. Liêm Trinh đồng cung với Thiên Tướng lại hóa hung thành cát, thành cách hành chính ấn thụ. Ngũ hành thuộc Hỏa, tính khí cương liệt, đời nhiều thăng trầm nhưng tài nghệ nổi bật; biết giữ mình ngay thẳng thì thành đại khí.',
  '古诀：「廉贞为次桃花，才华横溢，感情多波折；廉相同宫，化凶为吉，成行政印绶格，可掌权柄。」南北山人注：「廉贞守命，见吉星则才华出众，化忌则官司缠身，主血光之灾，须防。」':
    'Cổ quyết chép: “Liêm Trinh vi thứ đào hoa, tài hoa hoành dật, tình cảm đa ba chiết; Liêm Tướng đồng cung, hóa hung vi cát, thành hành chính ấn thụ cách, khả chưởng quyền bính.” Nam Bắc Sơn Nhân chú: “Liêm Trinh thủ Mệnh, kiến cát tinh tắc tài hoa xuất chúng, Hóa Kỵ tắc quan ty triền thân, chủ huyết quang chi tai, tu phòng.”',
  '官禄宫（配天相）、命宫（化禄时）': 'Cung Quan Lộc (phối Thiên Tướng), cung Mệnh (khi Hóa Lộc)',
  '命宫（化忌时）、夫妻宫': 'Cung Mệnh (khi Hóa Kỵ), cung Phu Thê',
  '艺术、娱乐、法律、公职（配天相），才艺出众，宜守正业方能长久':
    'Nghệ thuật, giải trí, pháp luật, công chức (khi đi cùng Thiên Tướng); tài hoa nổi trội, nên giữ nghề chính đạo mới bền lâu.',
  '桃花多，感情复杂，容易遭遇感情纠纷，宜晚婚，选择稳重伴侣':
    'Đào hoa vượng, tình cảm phức tạp, dễ vướng rắc rối lứa đôi; nên kết hôn muộn và chọn bạn đời chín chắn.',
  '财运起伏，靠才艺谋财，化忌时防财务纠纷与法律风险':
    'Tài vận thăng trầm, kiếm tiền bằng tài nghệ; khi Hóa Kỵ phải đề phòng tranh chấp tài chính và rủi ro pháp lý.',
  '火属性，注意心脏、血液、肝脏。化忌时防意外与手术，留意血光':
    'Thuộc hành Hỏa, chú ý tim mạch, huyết dịch và gan; gặp Hóa Kỵ cần đề phòng tai nạn, phẫu thuật và họa huyết quang.',

  // Thiên Phủ
  '倪师说天府是财库星，守成之星，不主动发财但能守住财富。天府坐命者稳重保守，女命最佳，能旺夫兴家。天府最喜紫微同宫或对照，形成双星格局，财官双美。天府怕空劫夹，见空劫则财库见底，守不住财。':
    'Thầy Nghê ví Thiên Phủ là ngôi sao tài khố, chủ giữ gìn cơ nghiệp, không thiên về kiếm tiền mạo hiểm mà giỏi giữ của. Người có Thiên Phủ thủ Mệnh điềm đạm, cẩn trọng; hợp nhất với nữ mệnh vì vượng phu ích tử, hưng vượng gia đạo. Thiên Phủ ưa nhất đồng cung hoặc đối chiếu với Tử Vi tạo thế Tài Quan song mỹ, nhưng rất sợ Không Kiếp giáp chiếu vì dễ thành “kho trống đáy rỗng”, khó giữ tiền.',
  '古诀：「天府为财库之星，守命者稳重保守，主积财旺家；女命逢之，能旺夫益子，家道兴隆。」南北山人注：「天府守命，三方吉聚，财官双美，富贵安康；遇空劫，则财库破漏，难以积财。」':
    'Cổ quyết chép: “Thiên Phủ vi tài khố chi tinh, thủ Mệnh giả ổn trọng bảo thủ, chủ tích tài vượng gia; nữ mệnh phùng chi, năng vượng phu ích tử, gia đạo hưng long.” Nam Bắc Sơn Nhân chú: “Thiên Phủ thủ Mệnh, tam phương cát tụ, Tài Quan song mỹ, phú quý an khang; ngộ Không Kiếp tắc tài khố phá lậu, nan dĩ tích tài.”',
  '命宫、财帛宫、田宅宫': 'Cung Mệnh, cung Tài Bạch, cung Điền Trạch',
  '迁移宫': 'Cung Thiên Di',
  '行政管理、财务、保险、房地产，求稳不冒险，适合守成型职业':
    'Quản trị hành chính, tài chính, bảo hiểm, bất động sản; chuộng sự ổn định, hợp công việc giữ gìn và phát triển bền vững.',
  '感情稳定，顾家，是好的伴侣，注重家庭安全感与经济保障':
    'Tình cảm ổn định, biết chăm lo gia đình, là bạn đời đáng tin cậy, coi trọng sự an toàn và nền tảng kinh tế.',
  '财运极佳，守财能力强，最适合积累型投资与不动产置业':
    'Tài lộc rất tốt, giữ tiền giỏi, đặc biệt hợp đầu tư tích lũy và tạo dựng điền sản.',
  '土属性，注意脾胃、消化。体质稳健，宜保持规律饮食与生活':
    'Thuộc hành Thổ, lưu ý tỳ vị và tiêu hóa; thể chất nhìn chung vững vàng, nên giữ ăn uống sinh hoạt điều độ.',

  // Thái Âm
  '倪师认为太阴是财星，利女命，也是男命母亲和妻子的代表星。太阴入庙则财运极佳，陷地则财运受阻。太阴化忌要注意女性亲人的问题。太阴在亥子位入庙，光辉全照，代表优雅细腻，感情丰富，重视内心世界与精神生活。':
    'Thầy Nghê xem Thái Âm là Tài tinh, rất lợi cho nữ mệnh, đồng thời tượng trưng cho mẹ và vợ trong lá số nam. Thái Âm nhập miếu thì tài vận cực vượng, lạc hãm thì tiền bạc trắc trở; nếu Hóa Kỵ cần lưu tâm đến người thân nữ giới. Đóng ở Hợi, Tý là đất nhập miếu, ánh trăng tròn sáng, biểu thị phong thái tao nhã, tinh tế, giàu cảm xúc và trọng đời sống nội tâm.',
  '古诀：「太阴为财星，利女命；亥子入庙，光辉全照，财运极旺；午位落陷，忧郁多情，财运平淡。」南北山人注：「太阴守命，入庙者财富优厚，女命尤佳；落陷者需努力方能致富，情感细腻。」':
    'Cổ quyết chép: “Thái Âm vi tài tinh, lợi nữ mệnh; Hợi Tý nhập miếu, quang huy toàn chiếu, tài vận cực vượng; Ngọ vị lạc hãm, ưu uất đa tình, tài vận bình đạm.” Nam Bắc Sơn Nhân chú: “Thái Âm thủ Mệnh, nhập miếu giả tài phú ưu hậu, nữ mệnh vưu giai; lạc hãm giả tu nỗ lực phương năng trí phú, tình cảm tế nhị.”',
  '命宫（亥子）、财帛宫': 'Cung Mệnh (Hợi, Tý), cung Tài Bạch',
  '命宫（午位陷地）': 'Cung Mệnh (cung Ngọ hãm địa)',
  '财务、金融、房地产、艺术、教育，细腻耐心，适合需要美感与温柔的职业':
    'Tài chính, ngân hàng, bất động sản, nghệ thuật, giáo dục; hợp nghề đòi hỏi sự tỉ mỉ, kiên nhẫn, thẩm mỹ và mềm mại.',
  '感情温柔细腻，重视内心感受，需要有安全感的稳定关系':
    'Tình cảm dịu dàng sâu sắc, coi trọng sự đồng điệu tinh thần và cần một mối quan hệ bền vững, an toàn.',
  '入庙财运极旺，落陷则需努力；理财细心，善于积累，不擅冒险':
    'Nhập miếu tài lộc rất vượng, lạc hãm phải tự lực vươn lên; quản lý tiền bạc cẩn thận, giỏi tích lũy, không chuộng mạo hiểm.',
  '水属性，注意肾脏、子宫（女命）。情绪波动影响健康，宜保持心情舒畅':
    'Thuộc hành Thủy, chú ý thận và tử cung (với nữ mệnh); tâm trạng dễ tác động đến sức khỏe, nên giữ tinh thần thư thái.',

  // Tham Lang
  '倪师说贪狼是最多才多艺的星，桃花最重。贪狼化禄入命则魅力四射，人见人爱。贪狼属晚发之星，中年后才能真正发达。贪狼在寅申位入庙最佳，桃花旺盛，才艺超群；化禄后财运大发，但若遇空劫则一生多波折，难聚财。':
    'Thầy Nghê nhận xét Tham Lang là ngôi sao đa tài đa nghệ nhất và cũng nặng đào hoa nhất. Tham Lang Hóa Lộc thủ Mệnh thì sức hút rạng ngời, ai gặp cũng mến. Đây là sao phát muộn, thường qua trung niên mới thực sự hưng thịnh. Đóng ở Dần, Thân là đẹp nhất, tài nghệ xuất chúng; Hóa Lộc thì tài lộc phát mạnh, nhưng nếu gặp Không Kiếp dễ nhiều trắc trở, khó tụ tài.',
  '古诀：「贪狼发福亨通，多才多艺，桃花最重；然难过三十岁，晚发者众。落陷遇煞反吉，此系贪狼落陷之理。」南北山人注：「贪狼守命，遇吉则福禄多寿，发福亨通；但久后不得善终，故宜修身养德，方可善终。」':
    'Cổ quyết chép: “Tham Lang phát phúc hanh thông, đa tài đa nghệ, đào hoa tối trọng; nhiên nan quá tam thập tuế, vãn phát giả chúng. Lạc hãm ngộ sát phản cát, thử hệ Tham Lang lạc hãm chi lý.” Nam Bắc Sơn Nhân chú: “Tham Lang thủ Mệnh, ngộ cát tắc phúc lộc đa thọ, phát phúc hanh thông; đãn cửu hậu bất đắc thiện chung, cố nghi tu thân dưỡng đức, phương khả thiện chung.”',
  '命宫（化禄）、福德宫、迁移宫': 'Cung Mệnh (Hóa Lộc), cung Phúc Đức, cung Thiên Di',
  '疾厄宫': 'Cung Tật Ách',
  '艺术、娱乐、公关、销售、风水五术，靠人脉与才艺，多才多艺型':
    'Nghệ thuật, giải trí, đối ngoại, kinh doanh – bán hàng, phong thủy – ngũ thuật; phát triển nhờ nhân mạch và tài hoa đa năng.',
  '桃花极旺，感情多元化，宜晚婚，婚后需克制桃花方能白首偕老':
    'Đào hoa rất vượng, chuyện tình cảm đa dạng; nên kết hôn muộn và biết tiết chế tình duyên sau cưới để bền lâu.',
  '靠人脉和才艺赚钱，财运中晚年才稳，化禄后财源广进，早年宜稳守':
    'Kiếm tiền nhờ quan hệ rộng và tài nghệ; hậu vận tài chính mới vững, gặp Hóa Lộc tài nguyên dồi dào, tiền vận nên thận trọng.',
  '木属性（含水），注意肝脏、肾脏。桃花过旺易耗损精力，宜节制调养':
    'Hành Mộc đới Thủy, chú ý gan và thận; sinh hoạt quá độ dễ hao tổn tinh lực, nên giữ chừng mực và điều dưỡng.',

  // Cự Môn
  '倪师认为巨门是口舌是非星，但化禄化权后转吉，变成靠口才赚钱的格局。巨门坐命多疑，善辩，适合律师、教师、销售。巨门最忌化忌，主口舌是非不断，甚至引发诉讼。巨门在子午位较佳，口才好，主以言语立身。':
    'Thầy Nghê xem Cự Môn là sao khẩu thiệt thị phi, nhưng khi Hóa Lộc hoặc Hóa Quyền sẽ chuyển cát, thành cách kiếm tiền bằng tài ăn nói. Người có Cự Môn thủ Mệnh hay đa nghi, giỏi biện luận, hợp nghề luật sư, giảng dạy, bán hàng. Cự Môn kỵ nhất Hóa Kỵ vì dễ vướng thị phi liên miên, thậm chí kiện tụng. Đóng ở Tý, Ngọ là đẹp, khẩu tài sắc sảo, lấy lời nói lập thân.',
  '古诀：「巨门为暗曜，主口舌是非；化禄权则转为以口才谋生，主富贵。」南北山人注：「巨门守命，逢化禄权，以口舌为业者大吉；化忌则口舌连累，官司缠身，需谨慎言语。」':
    'Cổ quyết chép: “Cự Môn vi ám diệu, chủ khẩu thiệt thị phi; Hóa Lộc Quyền tắc chuyển vi dĩ khẩu tài mưu sinh, chủ phú quý.” Nam Bắc Sơn Nhân chú: “Cự Môn thủ Mệnh, phùng Hóa Lộc Quyền, dĩ khẩu thiệt vi nghiệp giả đại cát; Hóa Kỵ tắc khẩu thiệt liên lụy, quan ty triền thân, tu cẩn thận ngôn ngữ.”',
  '官禄宫（化禄权）、命宫（子午）': 'Cung Quan Lộc (Hóa Lộc/Quyền), cung Mệnh (Tý, Ngọ)',
  '夫妻宫、疾厄宫（化忌）': 'Cung Phu Thê, cung Tật Ách (Hóa Kỵ)',
  '律师、教师、销售、主持人、谈判专家，口才是核心竞争力':
    'Luật sư, giáo viên, bán hàng, dẫn chương trình, chuyên gia đàm phán; khẩu tài là thế mạnh cốt lõi.',
  '多疑多虑，容易想太多，沟通是婚姻关键，需选有耐心的伴侣':
    'Hay suy diễn, dễ đa nghi nghĩ ngợi; giao tiếp thẳng thắn là chìa khóa hôn nhân, nên chọn bạn đời điềm đạm kiên nhẫn.',
  '靠口才和专业技能赚钱，化禄后财运较佳，化忌防财务纠纷口舌连累':
    'Kiếm tiền bằng tài ăn nói và chuyên môn; gặp Hóa Lộc tài vận khá, gặp Hóa Kỵ phải đề phòng tranh chấp tiền bạc từ lời nói.',
  '水属性，注意肾脏、耳朵、口腔。多思多虑易伤身，宜学习放松减压':
    'Thuộc hành Thủy, chú ý thận, tai và răng miệng; suy tư quá độ dễ tổn hao thân tâm, nên học cách buông thư giảm áp lực.',

  // Thiên Tướng
  '倪师说天相是印绶星，负责行政庶务。天相坐命者中规中矩，适合公职行政。天相最需要有强星相配才能发挥，单独坐命较平淡。天相最喜廉贞相伴，形成廉相格，可主行政大权；最怕破军同宫，形成刑忌夹印格，主凶险。':
    'Thầy Nghê gọi Thiên Tướng là Ấn tinh, coi về hành chính, giấy tờ và điều phối. Người có Thiên Tướng thủ Mệnh chừng mực, giữ phép tắc, rất hợp công chức hành chính. Thiên Tướng cần phối hợp với sao mạnh mới phát huy hết lực, đứng một mình thường bình lặng. Đẹp nhất là đồng cung với Liêm Trinh thành Liêm Tướng cách nắm đại quyền hành chính; ngại nhất gặp sát tinh xung phá thành thế Hình Kỵ giáp Ấn, chủ hiểm nguy.',
  '古诀：「天相为印绶之星，主行政庶务；廉相同宫，化凶为吉，掌行政大权。」南北山人注：「天相守命，中规中矩，适合公职；得廉贞相配，可成国家栋梁；破军同守，则刑克难免。」':
    'Cổ quyết chép: “Thiên Tướng vi ấn thụ chi tinh, chủ hành chính thứ vụ; Liêm Tướng đồng cung, hóa hung vi cát, chưởng hành chính đại quyền.” Nam Bắc Sơn Nhân chú: “Thiên Tướng thủ Mệnh, trung quy trung củ, thích hợp công chức; đắc Liêm Trinh tương phối, khả thành quốc gia đống lương; Phá Quân đồng thủ, tắc hình khắc nan miễn.”',
  '官禄宫、命宫（配廉贞）': 'Cung Quan Lộc, cung Mệnh (phối Liêm Trinh)',
  '财帛宫、命宫（配破军则刑忌夹印）': 'Cung Tài Bạch, cung Mệnh (phối Phá Quân thành Hình Kỵ giáp Ấn)',
  '公职、行政管理、秘书、助理，擅长辅助支持型角色，需要强星引路':
    'Công chức, quản trị hành chính, thư ký, trợ lý; giỏi vai trò điều phối phò tá, cần chính tinh mạnh dẫn dắt.',
  '感情稳定，忠厚老实，是好的伴侣，但需要对方主导方向':
    'Tình cảm bền vững, chung thủy đôn hậu, là bạn đời tốt nhưng thường cần người kia giữ vai trò định hướng.',
  '财运平稳，靠薪资积累，不适合冒险投资，守成型理财最宜':
    'Tài lộc bình ổn, tích lũy từ thu nhập đều đặn, không hợp đầu tư mạo hiểm mà hợp cách quản lý thận trọng.',
  '水属性，注意肾脏、淋巴系统。体质中等，宜保持规律生活习惯':
    'Thuộc hành Thủy, chú ý thận và hệ bạch huyết; thể chất trung bình, nên duy trì thói quen sinh hoạt đều đặn.',

  // Thiên Lương
  '倪师认为天梁是荫星，能保护别人，也代表医药宗教。天梁坐命者有长辈缘，早年多磨难，晚年享福。天梁最怕化忌，代表长辈或健康有问题。天梁与太阳同宫最佳，日月并明，贵人庇荫，一生有贵人相助，终得平安。':
    'Thầy Nghê xem Thiên Lương là Ấm tinh, chủ che chở cứu giúp người khác, cũng đại diện cho y dược và tôn giáo. Người có Thiên Lương thủ Mệnh có duyên với trưởng bối, tiền vận nhiều thử thách rèn giũa, hậu vận hưởng phúc. Thiên Lương rất ngại Hóa Kỵ vì dễ ứng chuyện sức khỏe hoặc trưởng bối bất an. Đẹp nhất là phối cùng Thái Dương đắc địa, suốt đời có quý nhân nâng đỡ và bình an.',
  '古诀：「天梁为荫星，主庇荫保护；坐命者有长辈缘，早年受磨练，晚年享清福。」南北山人注：「天梁守命，须逢吉星方能发达；遇太阳同宫，日月并明，主贵显，一生多贵人相助。」':
    'Cổ quyết chép: “Thiên Lương vi ấm tinh, chủ tý ấm bảo hộ; tọa Mệnh giả hữu trưởng bối duyên, tảo niên thụ ma luyện, vãn niên hưởng thanh phúc.” Nam Bắc Sơn Nhân chú: “Thiên Lương thủ Mệnh, tu phùng cát tinh phương năng phát đạt; ngộ Thái Dương đồng cung, Nhật Nguyệt tịnh minh, chủ quý hiển, nhất sinh đa quý nhân tương trợ.”',
  '命宫、父母宫、福德宫': 'Cung Mệnh, cung Phụ Mẫu, cung Phúc Đức',
  '命宫（化忌时）、财帛宫': 'Cung Mệnh (khi Hóa Kỵ), cung Tài Bạch',
  '医疗、宗教、法律、社工、慈善，喜帮助别人，有荫庇众人之心':
    'Y tế, tôn giáo, luật pháp, công tác xã hội, thiện nguyện; giàu lòng trắc ẩn và có tâm che chở mọi người.',
  '感情多与年龄差距较大者，或缘分晚来，需等待耐心方得良缘':
    'Tình duyên hay gắn với người chênh lệch tuổi tác hoặc đến muộn; cần kiên nhẫn chờ đúng duyên lành.',
  '财运靠贵人相助，早年财运不佳，晚年财运才稳固，宜守不宜冲':
    'Tài lộc thường nhờ quý nhân nâng đỡ; tiền vận chưa vượng, hậu vận mới vững vàng, hợp giữ hơn liều.',
  '土属性，注意脾胃、骨骼。需重视老年健康保健，宜早做预防调养':
    'Thuộc hành Thổ, chú ý tỳ vị và xương khớp; cần quan tâm dưỡng sinh phòng bệnh từ sớm.',

  // Thất Sát
  '倪师说七杀是将军星，果决冲劲强，但有孤克之性。七杀坐命必须有辅星化解孤性，否则六亲缘薄。七杀与武曲同宫是将财格，极佳。七杀最怕竹罗三限（羊陀火铃齐照），主大凶，须防意外。七杀化禄后反为吉，可成大将之材。':
    'Thầy Nghê gọi Thất Sát là Tướng tinh, quyết đoán và xông xáo nhưng mang tính cô khắc. Thất Sát thủ Mệnh cần có phụ tinh nâng đỡ để hóa giải sự cô độc, bằng không duyên lục thân mỏng. Đồng cung với Vũ Khúc thành Tướng Tài cách, rất đẹp. Sao này sợ nhất hạn Trúc La Tam Hạn (Kình, Đà, Hỏa, Linh hội chiếu) dễ gặp biến cố lớn; nếu có cát hóa phụ trợ lại thành bậc đại tướng.',
  '古诀：「七杀为将军之星，果决冲劲强；守命者孤克性重，六亲缘薄。」南北山人注：「七杀守命，三合吉聚则大贵；遇竹罗三限（羊陀火铃），主大凶，防意外之灾，防刑克。」':
    'Cổ quyết chép: “Thất Sát vi tướng quân chi tinh, quả quyết xung kính cường; thủ Mệnh giả cô khắc tính trọng, lục thân duyên bạc.” Nam Bắc Sơn Nhân chú: “Thất Sát thủ Mệnh, tam hợp cát tụ tắc đại quý; ngộ Trúc La Tam Hạn (Dương Đà Hỏa Linh), chủ đại hung, phòng ngoài ý chi tai, phòng hình khắc.”',
  '命宫（有辅星）、官禄宫': 'Cung Mệnh (có phụ tinh), cung Quan Lộc',
  '夫妻宫、父母宫': 'Cung Phu Thê, cung Phụ Mẫu',
  '军警、创业、金融交易、独当一面的领域，需要快速决断与魄力':
    'Quân đội – công an, khởi nghiệp, giao dịch tài chính, vị trí tự chủ quyết đoán đòi hỏi bản lĩnh cao.',
  '感情孤克，难找合适伴侣，需要能包容强势个性的对象，宜晚婚':
    'Tình cảm có phần cô khắc, khó tìm người hợp ý, cần bạn đời bao dung được cá tính mạnh; nên lập gia đình muộn.',
  '财运波动大，有机会大富，也有大起大落；武曲同宫可成将财格大贵':
    'Tài vận biến động mạnh, có cơ hội đại phú nhưng cũng dễ lên xuống thất thường; đi cùng Vũ Khúc thành Tướng Tài cách rất tốt.',
  '金属性，注意肺部、大肠。性情急躁易伤身，宜学习控制情绪与修身':
    'Thuộc hành Kim, chú ý phổi và đại tràng; tính tình nóng vội dễ tổn thân, nên rèn cách tiết chế cảm xúc.',

  // Phá Quân
  '倪师说破军是最能破旧立新的星，也是最孤克的星之一。破军化禄后才变好，代表能破而后立。破军坐命六亲缘薄，但开创能力极强。破军最适合改革、创新；化禄时财运转旺，一破一立，终能成就事业。':
    'Thầy Nghê xem Phá Quân là ngôi sao cải cách, phá cũ lập mới mạnh mẽ nhất, đồng thời cũng cô khắc bậc nhất. Phá Quân Hóa Lộc mới chuyển tốt vì tượng trưng cho “phá rồi mới lập”. Thủ Mệnh thì duyên lục thân mỏng nhưng sức khai phá phi thường, rất hợp đổi mới cải cách; gặp Hóa Lộc tài vận khởi vượng, phá xong dựng lại nên đại nghiệp.',
  '古诀：「破军为最能破旧立新之星，坐命者孤克，六亲缘薄，然开创能力超强；化禄后破而后立，可成大业。」南北山人注：「破军守命，一生多波折；化禄者，破财之后方能重建，财运终归好转，主晚年成就。」':
    'Cổ quyết chép: “Phá Quân vi tối năng phá cựu lập tân chi tinh, tọa Mệnh giả cô khắc, lục thân duyên bạc, nhiên khai sáng năng lực siêu cường; Hóa Lộc hậu phá nhi hậu lập, khả thành đại nghiệp.” Nam Bắc Sơn Nhân chú: “Phá Quân thủ Mệnh, nhất sinh đa ba chiết; Hóa Lộc giả, phá tài chi hậu phương năng trùng kiến, tài vận chung quy hảo chuyển, chủ vãn niên thành tựu.”',
  '官禄宫（化禄）、迁移宫': 'Cung Quan Lộc (Hóa Lộc), cung Thiên Di',
  '开创型事业、军警、改革、变革管理，适合不断开拓新领域的先驱型工作':
    'Sự nghiệp khai phá, quân đội – công an, cải tổ, quản trị đổi mới; hợp công việc tiên phong mở lối.',
  '感情多波折，离合不定，六亲缘薄，需选择独立且包容力强的伴侣':
    'Tình duyên nhiều sóng gió, dễ hợp tan, lục thân ít gắn bó; cần chọn người độc lập và có độ lượng lớn.',
  '财运起伏大，化禄后财运转好；守成则财退，需不断开创新局才能积财':
    'Tiền bạc thăng trầm lớn, gặp Hóa Lộc mới hanh thông; giữ lối cũ dễ hao tài, phải liên tục mở hướng mới mới tích lũy được.',
  '水属性，注意肾脏、膀胱、生殖系统。体质起伏，宜保持规律运动习惯':
    'Thuộc hành Thủy, chú ý thận, bàng quang và hệ sinh sản; thể trạng dễ dao động, nên duy trì vận động đều đặn.',

  // ── 14 phụ/sát tinh trong StarDetailPanel.tsx ──
  '文昌入宫，主学业考试顺利，文书印鉴有利，宜从事文字相关工作。古诀：「文昌科甲，主文章显达，逢考必第。」':
    'Văn Xương nhập cung chủ học hành thi cử thuận lợi, giấy tờ ấn tín hanh thông, hợp công việc văn bút. Cổ quyết chép: “Văn Xương khoa giáp, chủ văn chương hiển đạt, phùng khảo tất đệ.”',
  '文曲入宫，主才艺出众，口才佳，善于表达，艺术天赋强。古诀：「文曲为才艺之星，能文能武，口才胜人。」':
    'Văn Khúc nhập cung chủ tài nghệ nổi bật, khẩu tài tốt, khéo diễn đạt, giàu năng khiếu nghệ thuật. Cổ quyết chép: “Văn Khúc vi tài nghệ chi tinh, năng văn năng võ, khẩu tài thắng nhân.”',
  '左辅入宫，主贵人相助，有人提携，该宫位事项受到善意支持。古诀：「左辅为助力之星，坐命则贵人多，逢凶化吉。」':
    'Tả Phù nhập cung chủ có quý nhân phù trợ, được nâng đỡ, các việc thuộc cung này nhận được sự hỗ trợ thiện chí. Cổ quyết chép: “Tả Phù vi trợ lực chi tinh, tọa Mệnh tắc quý nhân đa, phùng hung hóa cát.”',
  '右弼入宫，主贵人相助，多出女性贵人，该宫位事项有人协助。古诀：「右弼为阴助之星，多女性贵人，化险为夷。」':
    'Hữu Bật nhập cung chủ có quý nhân giúp sức, thường gặp nữ quý nhân, mọi việc ở cung này có người tiếp tay. Cổ quyết chép: “Hữu Bật vi âm trợ chi tinh, đa nữ tính quý nhân, hóa hiểm vi di.”',
  '天魁入宫，主白天出生的贵人，男性贵人多，逢凶化吉之力。古诀：「天魁为天乙贵人，逢之必有贵人扶持。」':
    'Thiên Khôi nhập cung chủ quý nhân ban ngày, thường là nam quý nhân, có sức hóa dữ thành lành. Cổ quyết chép: “Thiên Khôi vi Thiên Ất Quý Nhân, phùng chi tất hữu quý nhân phù trì.”',
  '天钺入宫，主夜晚出生的贵人，女性贵人多，增添吉祥之气。古诀：「天钺为玉堂贵人，主阴助，女贵人多。」':
    'Thiên Việt nhập cung chủ quý nhân ban đêm, thường là nữ quý nhân, tăng thêm khí cát tường. Cổ quyết chép: “Thiên Việt vi Ngọc Đường Quý Nhân, chủ âm trợ, nữ quý nhân đa.”',
  '禄存入宫，主财禄守成，该宫位有财气，但属于保守型财运。古诀：「禄存为财禄之星，主守财有余，进财稳健。」':
    'Lộc Tồn nhập cung chủ tài lộc bền chắc, cung này có khí tài lộc theo hướng tích lũy thận trọng. Cổ quyết chép: “Lộc Tồn vi tài lộc chi tinh, chủ thủ tài hữu dư, tiến tài ổn kiện.”',
  '天马入宫，主奔波动荡，动中求财，宜主动出击，不宜守株待兔。古诀：「天马主动，逢禄则财禄双全，动中生财。」':
    'Thiên Mã nhập cung chủ bôn ba dịch chuyển, cầu tài trong sự vận động, nên chủ động tiến bước chứ không ngồi chờ. Cổ quyết chép: “Thiên Mã chủ động, phùng Lộc tắc tài lộc song toàn, động trung sinh tài.”',
  '地空入宫，主该宫位事项有落空感，精神耗散，宜注意心理健康。古诀：「地空主虚耗，入命宫者多精神迷茫，须防空想。」':
    'Địa Không nhập cung chủ việc thuộc cung này dễ hụt hẫng, tinh thần phân tán, cần chú ý cân bằng tâm lý. Cổ quyết chép: “Địa Không chủ hư hao, nhập cung Mệnh giả đa tinh thần mê mang, tu phòng không tưởng.”',
  '地劫入宫，主该宫位事项有意外损失，财物需谨慎，防小人。古诀：「地劫主劫财，入命宫者财运受损，防意外之失。」':
    'Địa Kiếp nhập cung chủ việc thuộc cung này dễ hao tổn bất ngờ, tiền bạc cần cẩn trọng, đề phòng tiểu nhân. Cổ quyết chép: “Địa Kiếp chủ kiếp tài, nhập cung Mệnh giả tài vận tổn thương, phòng ngoài ý chi thất.”',
  '火星入宫，主该宫位事项急躁冲动，情绪波动，但若遇贪狼则反吉。古诀：「火星主急燥，然遇贪狼同宫，反为火贪格，主暴发。」':
    'Hỏa Tinh nhập cung chủ sự nóng nảy bốc đồng, cảm xúc dễ bùng phát, nhưng gặp Tham Lang lại hóa cát. Cổ quyết chép: “Hỏa Tinh chủ cấp táo, nhiên ngộ Tham Lang đồng cung phản vi Hỏa Tham cách, chủ bạo phát.”',
  '铃星入宫，主该宫位事项有暗中阻碍，防背后小人，凡事宜低调。古诀：「铃星主暗煞，入命者多暗中受敌，须防背后是非。」':
    'Linh Tinh nhập cung chủ trở ngại ngầm, cần đề phòng tiểu nhân sau lưng, làm việc nên kín kẽ. Cổ quyết chép: “Linh Tinh chủ ám sát, nhập Mệnh giả đa ám trung thụ địch, tu phòng bối hậu thị phi.”',
  '擎羊入宫，主刑克，该宫位事项多波折，有血光之灾或意外。古诀：「擎羊为刑克之星，入命宫者多刑克，须防意外血光。」':
    'Kình Dương nhập cung chủ hình khắc, việc thuộc cung này nhiều trắc trở, dễ gặp va chạm hoặc thương tích. Cổ quyết chép: “Kình Dương vi hình khắc chi tinh, nhập cung Mệnh giả đa hình khắc, tu phòng ngoài ý huyết quang.”',
  '陀罗入宫，主是非缠身，该宫位事项拖延不决，凡事宜早做准备。古诀：「陀罗主是非拖延，入命宫者做事迟缓，须防纠缠不清。」':
    'Đà La nhập cung chủ thị phi đeo bám, công việc ở cung này hay dây dưa trì trệ, nên chuẩn bị sớm từ đầu. Cổ quyết chép: “Đà La chủ thị phi đà diên, nhập cung Mệnh giả tác sự trì hoãn, tu phòng củ triền bất thanh.”',

  // ── SIHUA_BRIEF & STAR_BRIEF trên trang chủ (app/page.tsx) ──
  '吉化·增益': 'Cát hóa · Tăng ích',
  '福星到宫，主财运与福气增益。所在宫位事物顺遂，能力增强，是命盘中最受欢迎的化星。':
    'Phúc khí tụ về cung, tăng cường tài lộc và may mắn; sự việc tại cung đó hanh thông thuận lợi, là hóa tinh được ưa chuộng nhất.',
  '吉化·权威': 'Cát hóa · Uy quyền',
  '权力星到宫，主掌控与领导力。所在宫位主强势与决断，喜入官禄宫与命宫，主事业上的实权。':
    'Quyền tinh nhập cung, tăng sức kiểm soát và khả năng lãnh đạo; rất hợp đóng ở Quan Lộc hoặc Mệnh để nắm thực quyền sự nghiệp.',
  '吉化·名誉': 'Cát hóa · Danh dự',
  '科名星到宫，主声誉与贵人缘。所在宫位主文名与考运，有贵人扶持，宜学术、考试与公开场合。':
    'Khoa danh nhập cung, chủ danh tiếng, thi cử và duyên quý nhân; rất lợi cho học thuật, bằng cấp và uy tín xã hội.',
  '凶化·阻碍': 'Hung hóa · Trở ngại',
  '劫数星到宫，主执念与阻碍。所在宫位需特别关注，该宫人生课题将成为重要考验。':
    'Hóa tinh mang tính trắc trở và chấp niệm; cung có Hóa Kỵ là điểm cần đặc biệt lưu tâm vì chứa bài học thử thách lớn của đời người.',
  '土·帝王星': 'Thổ · Đế tinh',
  '天皇贵星，统御众星。坐命者有孤傲之气，主权威显达，天生具备领导气质，适合独当一面的领导岗位。':
    'Tôn tinh bậc đế vương thống lĩnh quần tinh; thủ Mệnh mang khí chất tự tôn và uy quyền, hợp vị trí lãnh đạo độc lập.',
  '木·智慧星': 'Mộc · Sao trí tuệ',
  '益寿星，主智谋与变动。聪慧机灵，善于筹谋，心思细腻，宜从事策划、顾问、技术类工作。':
    'Sao trí mưu và biến hóa; đầu óc linh hoạt, giỏi tính toán đường dài, hợp việc hoạch định, cố vấn, kỹ thuật.',
  '火·官禄主': 'Hỏa · Quan Lộc chủ',
  '官禄主星，主声誉与名望。慷慨大度，重视公众形象，利官场与公职，男命力强，入庙时光明磊落。':
    'Chủ tinh cung Quan Lộc, tượng trưng danh vọng và sự quang minh; hào sảng trọng thể diện, hợp công danh và việc công.',
  '金·财帛主': 'Kim · Tài Bạch chủ',
  '财帛主星，主财务与决断。意志坚定，行动果敢，适合财务、金融、军警类职业，孤克之星，利晚婚。':
    'Chủ tinh cung Tài Bạch, tượng trưng tiền tài và quyết đoán; ý chí cứng cỏi, hợp tài chính – quân cảnh, kết hôn muộn thì đẹp.',
  '水·福星': 'Thủy · Phúc tinh',
  '福德主星，主享乐与人缘。性情温和，人缘极好，注重生活品质，感情细腻，晚年运势佳。':
    'Chủ tinh cung Phúc Đức; tính tình ôn hòa, giàu nhân duyên, thích cuộc sống an nhàn, hậu vận tốt đẹp.',
  '火·才艺星': 'Hỏa · Sao tài nghệ',
  '次桃花星，主才艺与情欲。才华出众，感情丰富，适合艺术、政界，多才多艺但需防桃花是非。':
    'Sao Thứ Đào Hoa, giàu tài hoa và cảm xúc; hợp nghệ thuật, chính giới, cần tiết chế chuyện tình cảm để tránh thị phi.',
  '土·财库星': 'Thổ · Sao tài khố',
  '南斗主星，主财库与积蓄。稳重保守，理财能力强，是命盘的稳定力量，适合管理财务与行政。':
    'Chủ tinh Nam Đẩu, tượng trưng kho tàng tích lũy; chín chắn giữ của tốt, hợp quản trị tài chính và hành chính.',
  '水·田宅主': 'Thủy · Điền Trạch chủ',
  '田宅主星，主财富与阴柔。细腻温柔，感受力强，女命尤佳，利不动产与积蓄，适合文艺或服务业。':
    'Chủ tinh cung Điền Trạch, tượng trưng tài sản và nét âm nhu; tinh tế dịu dàng, đặc biệt hợp nữ mệnh và tích lũy điền sản.',
  '木水·桃花': 'Mộc Thủy · Đào hoa',
  '桃花星，主欲望与才艺。多才多艺，欲望旺盛，社交活跃，宜从事艺术、公关、商业，人缘极好。':
    'Sao Đào Hoa chủ khát vọng và tài hoa; giao tiếp rộng, đa tài, hợp nghệ thuật, đối ngoại và kinh doanh.',
  '水·是非星': 'Thủy · Sao thị phi',
  '暗星，主口才与是非。口才出众，思辨能力强，适合律师、教育、媒体，注意口舌是非，以辩才立身。':
    'Ám tinh chủ ngôn từ và tranh biện; tài ăn nói sắc bén, hợp luật, giảng dạy, truyền thông, cần cẩn trọng lời nói.',
  '水·印星': 'Thủy · Ấn tinh',
  '印星，主辅佐与印绶。善于协调，重视礼节，正直守法，适合幕僚、行政、法律类工作，贵人运佳。':
    'Ấn tinh chủ phò tá và phép tắc; khéo điều hòa, ngay thẳng giữ luật, hợp tham mưu, hành chính, pháp lý.',
  '土·荫星': 'Thổ · Ấm tinh',
  '荫星，主老成与荫蔽。正直稳重，慈悲心强，老天爷会保佑，适合医疗、社会工作、宗教领域。':
    'Ấm tinh chủ che chở và nhân hậu; chững chạc ngay thẳng, hay gặp may mắn hóa giải, hợp y dược, thiện nguyện, tôn giáo.',
  '金火·将星': 'Kim Hỏa · Tướng tinh',
  '将星，主刚烈与开创。性格刚毅，行动力强，勇于挑战，适合创业、军警、竞争性行业，逢凶化吉。':
    'Tướng tinh chủ cương quyết và xung trận; hành động mạnh mẽ, dám dấn thân, hợp khởi nghiệp, quân cảnh và ngành cạnh tranh.',
  '水·耗星': 'Thủy · Hao tinh',
  '耗星，主变动与开拓。勇于突破，不惧改变，一生变动大但有魄力，适合开拓型工作，走别人没走过的路。':
    'Hao tinh chủ biến động và khai phá; dám phá bỏ lối mòn, giàu bản lĩnh mở đường mới.',

  // ── STAR_BRIEF_SEO (lib/seo/knowledge.ts) ──
  '紫微为帝星，主尊贵，化气为尊。落命主有领导气场、宜大平台高位。':
    'Tử Vi là Đế tinh, chủ tôn quý, hóa khí là Tôn; nhập Mệnh tạo khí chất lãnh đạo, hợp môi trường quy mô lớn.',
  '天机为智慧星，主善变机灵，化气为善。落命主聪明机变、宜辅佐策划。':
    'Thiên Cơ là sao trí tuệ, linh hoạt nhạy bén, hóa khí là Thiện; nhập Mệnh thông minh ứng biến, hợp vai trò tham mưu hoạch định.',
  '太阳为男贵星，主名誉公务，化气为贵。落命主光明磊落、宜公职名声。':
    'Thái Dương là sao quý hiển phương nam/nam tính, chủ danh dự công vụ, hóa khí là Quý; nhập Mệnh quang minh chính trực, hợp việc công.',
  '武曲为财星，主刚毅果决，化气为财。落命主理财能力强、宜实业金融。':
    'Vũ Khúc là Tài tinh, tính cương nghị quả quyết, hóa khí là Tài; nhập Mệnh giỏi quản lý tiền bạc, hợp thực nghiệp và tài chính.',
  '天同为福星，主温和享乐，化气为福。落命主性情温和、有福气。':
    'Thiên Đồng là Phúc tinh, tính ôn hòa an nhàn, hóa khí là Phúc; nhập Mệnh hiền hòa dễ mến, nhiều phúc khí.',
  '廉贞为次桃花星，文武兼备，化气为囚。落命主多才多艺、感情丰富。':
    'Liêm Trinh là Thứ Đào Hoa, văn võ kiêm toàn, hóa khí là Tù; nhập Mệnh đa tài đa nghệ, đời sống tình cảm phong phú.',
  '天府为南帝守财星，主稳重保守，化气为令。落命主品行端正、善守财库。':
    'Thiên Phủ là sao giữ kho tài lộc Nam Đẩu, điềm đạm chắc chắn, hóa khí là Lệnh; nhập Mệnh đoan chính, giỏi giữ cơ nghiệp.',
  '太阴为月亮富贵星，主田宅富贵，化气为富。落命主感情细腻、女命最吉。':
    'Thái Âm tượng trưng vầng trăng phú quý, chủ điền sản, hóa khí là Phú; nhập Mệnh tinh tế giàu tình cảm, rất cát cho nữ mệnh.',
  '贪狼为桃花欲望星，多才多社交，化气为桃花。落命主多才艺、社交广。':
    'Tham Lang là sao Đào Hoa và khát vọng, đa tài giỏi giao tế, hóa khí là Đào Hoa; nhập Mệnh quảng giao, nhiều tài lẻ.',
  '巨门为是非口才星，主辩论传媒，化气为暗。落命主口才好、宜律师教师。':
    'Cự Môn là sao khẩu tài và thị phi, giỏi biện luận truyền đạt, hóa khí là Ám; nhập Mệnh sắc sảo lời nói, hợp luật và giảng dạy.',
  '天相为印星辅佐，主忠厚老实，化气为印。落命主品行端正、宜行政法务。':
    'Thiên Tướng là Ấn tinh phò tá, trung hậu giữ phép, hóa khí là Ấn; nhập Mệnh ngay thẳng, hợp hành chính và pháp chế.',
  '天梁为老人星荫星，善逢凶化吉，化气为荫。落命主慈悲善良、宜法律医学。':
    'Thiên Lương là Ấm tinh trưởng thượng, giỏi hóa giải tai ương, hóa khí là Ấm; nhập Mệnh nhân từ bao dung, hợp y dược và luật pháp.',
  '七杀为将星，主孤独果决冒险，化气为肃杀。落命主刚毅果决、宜军警创业。':
    'Thất Sát là Tướng tinh, cô độc quả quyết ưa thử thách, hóa khí là Túc Sát; nhập Mệnh cứng cỏi dứt khoát, hợp võ nghiệp và khởi nghiệp.',
  '破军为破坏创新星，主六亲缘薄，化气为耗。落命主开创变动、宜技术专长。':
    'Phá Quân là sao phá cũ lập mới, lục thân duyên mỏng, hóa khí là Hao; nhập Mệnh ưa khai phá đổi thay, hợp chuyên môn kỹ thuật.',
};
