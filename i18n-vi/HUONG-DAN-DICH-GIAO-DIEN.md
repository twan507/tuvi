# Hướng dẫn dịch giao diện sang tiếng Việt

Tài liệu giao việc cho agent. Đọc hết trước khi sửa bất cứ file nào.

## 1. Mục tiêu

Hiển thị toàn bộ **giao diện** của app (chữ trên nút, nhãn, tiêu đề, ô lá số, mô tả sao, trang giới thiệu…) bằng tiếng Việt, dùng **thuật ngữ Hán-Việt chuẩn của Tử Vi Đẩu Số**, văn phong tự nhiên. Không dịch máy từng chữ.

**Không dịch:**

- Nội dung luận giải trong khung bên phải trang `/chart` (lấy từ bộ dữ liệu, giữ nguyên tiếng Trung).
- Nguyên văn sách cổ ở `/library` (chỉ dịch phần khung: tiêu đề trang, nút, ô tìm kiếm).
- Các câu lệnh ẩn gửi lên `/api/interpret` (`TOPIC_PROMPTS` và prompt trong `components/InsightPanel.tsx`). Route `app/api/interpret/route.ts` nhận diện chủ đề bằng chính các câu tiếng Trung này. Chúng không hiển thị nên tầng dịch sẽ không chạm tới; tuyệt đối không sửa.
- Chú thích trong code, tên biến, `lib/nihai/*`, `lib/ziwei/heming-knowledge.ts` (giao diện không dùng).

## 2. Ràng buộc bắt buộc: không sửa file của upstream

Repo là fork của `Renhuai123/ziwei-doushu` và phải sync được khi họ ra bản mới (`git merge upstream/main`).

- **Không sửa bất kỳ file nào đã có sẵn.** Chỉ được thêm file mới.
- Không dịch chuỗi trong `lib/ziwei/*`. Tên sao, tên cung, Tứ Hóa… ở đó **là khóa logic**: code so sánh `s.name === '紫微'`, tra bảng theo `'命宫'`, test hồi quy kiểm tra chữ Hán. Đổi chúng là lá số tính sai và `npm test` hỏng.
- Không đổi thuộc tính `value` của `<option>`/`<input>`. Form gửi giá trị tiếng Trung cho engine; chỉ dịch chữ hiển thị.

## 3. Cách làm: dịch ở tầng hiển thị

Next.js 16 tự chạy file `instrumentation-client.ts` ở gốc repo phía trình duyệt (đã thử: có chạy). Dùng nó để gắn một bộ dịch theo dõi DOM.

### Các file cần tạo

| File | Nội dung |
|---|---|
| `instrumentation-client.ts` | Chỉ một dòng `import './i18n-vi/overlay';` |
| `i18n-vi/overlay.ts` | Bộ dịch: `MutationObserver` + thuật toán ở dưới |
| `i18n-vi/tu-dien/cau.ts` | Từ điển **câu nguyên văn** zh → vi, chia theo trang/thành phần |
| `i18n-vi/tu-dien/mau.ts` | Quy tắc regex cho chuỗi ghép có số (ngày tháng, giờ, tuổi…) |
| `i18n-vi/tu-dien/thuat-ngu.ts` | Sinh từ `i18n-vi/thuat-ngu.tsv` bằng script, **không sửa tay** |
| `i18n-vi/scripts/build-thuat-ngu.mjs` | Script chuyển TSV → TS |

`i18n-vi/thuat-ngu.tsv` là nguồn chuẩn duy nhất cho thuật ngữ. Muốn đổi cách dịch một thuật ngữ thì sửa TSV rồi chạy lại script.

### Thuật toán dịch một đoạn chữ

1. Bỏ qua nếu không có chữ Hán, hoặc nằm trong `input`, `textarea`, `script`, `style`, `code`, `[contenteditable]`.
2. **Khớp nguyên văn** (sau khi trim) trong `cau.ts` → thay.
3. **Khớp quy tắc** trong `mau.ts` → thay (ví dụ `/^(\d+) 时$/` → `$1 giờ`).
4. **Ghép thuật ngữ** chỉ khi chuỗi ngắn (≤ 12 chữ Hán) và không có dấu câu `。，；！？`. Thay theo thuật ngữ dài nhất trước. **Chỉ nhận kết quả nếu sau khi thay không còn chữ Hán nào**; nếu còn sót thì giữ nguyên bản gốc. Quy tắc này ngăn câu lai kiểu `Mệnh格总览` và tự động để yên văn bản luận giải.
5. Không khớp gì → giữ nguyên, ghi chuỗi vào `window.__viMissing` (một `Set`) khi chạy dev để rà soát.

Dịch thêm các thuộc tính `placeholder`, `title`, `aria-label`, `alt`. Đặt `document.documentElement.lang = 'vi'`. Dịch `document.title` và `<meta name="description">`.

### Lưu ý kỹ thuật

- `instrumentation-client` chạy **trước** khi React hydrate. Nếu sửa DOM lúc đó sẽ gây lỗi hydration. Chỉ bắt đầu dịch sau sự kiện `load` + `requestIdleCallback` (dự phòng `setTimeout`). Kiểm tra console không có cảnh báo hydration.
- React cập nhật lại chữ khi state đổi (đổi tab đại hạn/lưu niên, bấm cung…). Theo dõi `characterData` và `childList` để dịch lại. Lưu bản gốc trong `WeakMap<Text, string>`, bỏ qua nút có chữ bằng đúng bản dịch để không lặp vô hạn. Gom xử lý theo `requestAnimationFrame`.
- Chấp nhận chữ Trung hiện chớp nhoáng khi tải trang.
- Rủi ro sync duy nhất: nếu upstream sau này cũng tạo `instrumentation-client.ts` thì sẽ xung đột ở file đó. Khi ấy gộp tay một dòng import là xong.

## 4. Quy tắc dịch

### Thuật ngữ

- Dùng **đúng** bảng `thuat-ngu.tsv` (322 mục). Cột `nguon`: `iztro` lấy từ bản tiếng Việt của thư viện iztro; `sửa iztro` là chỗ iztro sai đã được sửa (ví dụ 陷 = **Hãm**, không phải "Hạn"; 子女 = **Tử Tức**; 童限 = **Đồng Hạn**); `bổ sung` là thuật ngữ giao diện iztro không có.
- Gặp thuật ngữ chưa có trong bảng: tra theo cách gọi của sách Tử Vi Việt Nam, thêm vào TSV kèm ghi chú, **không tự chế**.
- Tên sao, tên cung, cách cục viết hoa từng chữ: Thiên Cơ, Thái Âm, Hóa Kỵ, Tử Phủ đồng cung (cách cục chỉ viết hoa tên sao).
- Thống nhất dấu kiểu cũ: **Hóa, Hỏa, Thủy, Hỷ, Kỵ, Quý**.
- 命宫: nhãn ô lá số ghi "Mệnh"; trong câu ghi "cung Mệnh". 身宫 (cung Thân) phải phân biệt với địa chi 申 (Thân): huy hiệu cung Thân dùng kiểu chữ khác tên chi.
- 交友 và 仆役 là cùng một cung: đều dịch **Nô Bộc**.
- Can chi ghép: dịch từng chữ, cách nhau một dấu cách: 甲申 → Giáp Thân, 乙丑年 → năm Ất Sửu.
- Độ sáng sao trong ô: ưu tiên chữ đủ (Miếu, Vượng, Đắc, Lợi, Bình, Bất, Hãm). Nếu ô bị tràn trên điện thoại thì dùng viết tắt M/V/Đ/L/B/Bt/H và thêm chú giải ở chân lá số.
- Huy hiệu Tứ Hóa một chữ: 禄 → Lộc, 权 → Quyền, 科 → Khoa, 忌 → Kỵ.

### Câu giao diện

- Viết như người Việt viết giao diện: ngắn, rõ, động từ đầu câu với nút bấm. Không bê nguyên trật tự từ tiếng Trung.
- Ngày theo kiểu Việt: `1985年7月4日` → `4/7/1985`; `7 月` → `Tháng 7`; `4 日` → `Ngày 4`; `08 时` → `08 giờ`; `10 分` → `10 phút`; `42–51岁` → `42–51 tuổi`; `虚岁 42` → `42 tuổi mụ`.
- Giờ sinh: `戌时 (19:00-21:00)` → `giờ Tuất (19:00–21:00)`.
- Địa danh Trung Quốc trong ô chọn nơi sinh: đọc Hán-Việt quen dùng (北京 Bắc Kinh, 上海 Thượng Hải, 广东省 tỉnh Quảng Đông, 香港 Hồng Kông, 台湾 Đài Loan). Chỉ đổi chữ hiển thị, không đổi `value`.

### Ví dụ

| Gốc | Đúng | Sai (dịch máy) |
|---|---|---|
| 紫微斗数排盘 | Lập lá số Tử Vi | Xếp đĩa Tử Vi Đẩu Số |
| 输入出生年月日时，开源排盘引擎即时生成命盘。 | Nhập ngày giờ sinh, bộ máy mã nguồn mở sẽ lập lá số ngay. | Nhập năm tháng ngày giờ sinh, động cơ xếp đĩa nguồn mở tạo đĩa mệnh tức thì. |
| 立即起盘 · 解命运密码 | Lập lá số · Giải mã vận mệnh | Ngay lập tức khởi đĩa · Giải mật mã vận mệnh |
| 点击宫位看三方四正 | Bấm vào một cung để xem Tam Phương Tứ Chính | Nhấp vị trí cung xem ba phương bốn chính |
| 本命 / 大限 / 流年 | Bản mệnh / Đại hạn / Lưu niên | Mệnh gốc / Giới hạn lớn / Năm trôi |
| 天机 (庙) 化禄 | Thiên Cơ (Miếu) Hóa Lộc | Thiên Máy (Đền) Hóa Lộc |
| 五行局 · 当前大限 | Ngũ Hành Cục · Đại hạn hiện tại | Cục năm hành · Hạn lớn hiện nay |
| 空宫（借对宫） | Vô chính diệu (mượn đối cung) | Cung trống (mượn cung đối) |

## 5. Phạm vi theo file

Số đoạn chữ Hán đếm bằng script quét mã nguồn (không tính chú thích). Đây là ước lượng: danh sách thật lấy từ `window.__viMissing` khi chạy app.

| Ưu tiên | File | Đoạn | Ghi chú |
|---|---|---|---|
| 1 | `components/BirthForm.tsx` | 55 | Form nhập ngày giờ sinh |
| 1 | `components/ChartBoard.tsx`, `PalaceCell.tsx`, `TimeNav.tsx`, `ChartSummary.tsx`, `PatternsCard.tsx` | ~90 | Bàn lá số; nhiều chữ đến từ engine (tên sao/cung) → xử lý bằng thuật ngữ |
| 1 | `components/InsightPanel.tsx`, `ChatPanel.tsx` | ~120 | **Chỉ** nút chủ đề, nhãn, placeholder, thông báo. Không đụng prompt |
| 1 | `app/chart/page.tsx`, `app/layout.tsx` | 10 | Tiêu đề trang, meta |
| 2 | `components/StarDetailPanel.tsx` + `STAR_DESCRIPTIONS` trong `lib/ziwei/constants.ts` | ~180 | Mô tả sao khi bấm vào sao: văn xuôi, dịch kỹ, giữ lời trích 「…」 dạng trích dẫn |
| 2 | `lib/ziwei/patterns*.ts` (phần hiển thị) | nhiều | `PatternsCard` và `ChartSummary` hiện `name`, `description`, `source` ("出处 · …" → "Xuất xứ · …"). Tên dùng Hán-Việt theo bảng thuật ngữ. Mô tả là văn xuôi dài nên phải có trong `cau.ts`; nếu mô tả chèn biến (tên cung, tên sao) thì viết quy tắc trong `mau.ts` |
| 2 | `lib/ziwei/cities.ts` | 518 | Tên tỉnh/thành trong ô chọn |
| 2 | `app/page.tsx` | 266 | Trang chủ giới thiệu |
| 3 | `app/heming/page.tsx`, `components/FamousPersonCard.tsx`, `ShareModal.tsx`, `ShareCardCanvas.tsx`, `ScrollIntro.tsx` | ~110 | |
| 3 | `app/knowledge/*`, `lib/seo/knowledge.ts`, `app/library/*` (khung) | ~130 | |
| 3 | `app/terms/page.tsx`, `app/privacy/page.tsx` | 95 | Văn bản điều khoản |

Tổng khối lượng cần dịch ước khoảng 25–30 nghìn chữ Hán, phần lớn ở mô tả sao, cách cục và trang chủ.

## 6. Kiểm tra trước khi bàn giao

1. `git status` chỉ có file mới (`instrumentation-client.ts`, `i18n-vi/**`). Nếu `next dev` tự sửa `next-env.d.ts`, `tsconfig.json` thì trả lại: `git checkout -- next-env.d.ts tsconfig.json`.
2. `npm run typecheck` và `npm test` qua hết.
3. Mở từng trang: `/`, `/chart` (lập lá số mẫu 4/7/1985 20:10 Thượng Hải nam, bấm từng cung, từng sao, từng nút chủ đề, đổi Bản mệnh/Đại hạn/Lưu niên), `/heming`, `/knowledge`, một trang sao trong `/knowledge`, `/library`, `/terms`, `/privacy`.
   - Console không có lỗi/cảnh báo hydration.
   - `window.__viMissing` rỗng (trừ nội dung luận giải và nguyên văn sách cổ).
4. Chụp màn hình ở 1280px và 375px: chữ trong ô cung không tràn, không chồng lên nhau.
5. Lá số vẫn đúng: so ảnh trước/sau khi bật tầng dịch, vị trí sao và cung không đổi.
6. Rà nhất quán: viết một script nhỏ đối chiếu mọi bản dịch trong `cau.ts` với `thuat-ngu.tsv`, báo chỗ cùng một thuật ngữ mà dịch khác nhau.
