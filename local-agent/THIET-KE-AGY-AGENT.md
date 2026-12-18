# Thiết kế kỹ thuật: Phủ lớp Agent `agy` luận giải & dịch tiếng Việt cho Tử Vi Đẩu Số

- **Trạng thái:** Đã triển khai trên nhánh `feat/agy-agent` (tách từ `twan` `5d42f19`).
- **Nhánh Git nền:** `twan` (`5d42f19`, tách từ `main` `51899f9`, đã gộp `local/dataset-interpret` + `local/i18n-vi`).
- **Nhánh triển khai dự kiến:** `feat/agy-agent` (mở từ `twan`).
- **Môi trường kiểm chứng:** Windows 11, `Node.js v24.22.1` (có sẵn `node:zlib` zstd), `agy.exe 1.5.32`.
- **Kiến trúc tham chiếu:** Port mẫu điều khiển `agy` ACP v1 + cô lập phiên + kiểm soát quyền fail-closed từ `D:\ai-build\alo247\alo247` (`acp.rs`, `isolation.rs`, `policy.rs`, `session.rs`, `SPEC-agent-chat-events.md`).

---

## 1. Bối cảnh & các quyết định đã chốt

1. **Chiến lược Git & sync fork:**
   - Nhánh `main` giữ nguyên 100% sạch theo upstream `Renhuai123/ziwei-doushu`.
   - Nhánh `twan` là nhánh tổng hợp cá nhân (tách từ `main`). Không tạo nhánh con dạng `twan/...` vì Git không cho nhánh và thư mục ref trùng tên (`refs/heads/twan`); mọi nhánh tính năng mở từ `twan` đặt tên dạng `feat/agy-agent`.
   - **Chốt Cách 2 (sửa trực tiếp `/chart`):** Chỉnh tối thiểu `app/chart/page.tsx` (~63 dòng) để thay `<InsightPanel />` bằng `<TuviAgentPanel />` và nối thêm sự kiện chọn Tứ Hóa (`onSiHuaClick`). Đây là **tệp upstream duy nhất** được chạm tới, đổi lại toàn bộ liên kết trên trang chủ `/`, `/heming`, `/library`, `/knowledge` và launcher desktop cổng `3939` (`local-app/tuvi.ps1`) đi thẳng vào cùng một đường dẫn `/chart`.
   - Toàn bộ mã nguồn mới của lớp agent, giao diện mới và tài liệu đặt trong thư mục/route riêng (`lib/local-agent/`, `components/local-agent/`, `app/api/agent/`, `app/api/internal/mcp-bridge/`, `app/api/interpret/`, `app/api/heming/`, `local-agent/`).

2. **Chiến lược kho dữ liệu (38,58 GB để ngoài Git, Cách A):**
   - Tải đầy đủ 60 tệp Hoa Giáp `.jsonl.zst` của release `final-edition` (~38,58 GB nén `zstd --long=27`, chứa 518.400 lá số × 1.729 đoạn = 896.313.600 đoạn luận giải, tương đương 2,362 TB văn bản thô).
   - Đặt thư mục kho `tuvi-dataset/` **ngang hàng bên ngoài repo Git** trong cùng thư mục `tuvi` cha để dùng chung giữa mọi nhánh và không bao giờ đưa dữ liệu lớn vào Git.
   - Áp dụng **Cách A** khi tra cứu: giữ nguyên các tệp `jiazi-*.jsonl.zst` (~640 MB/tệp), stream giải nén từng dòng trong RAM và **dừng ngay khi gặp đúng khóa lá số**, chỉ ghi cache lẻ lá số đã xem (~0,5 MB/lá số) vào `charts/<jz>/<key>.json.zst` — tránh bung 2,36 TB thô hoặc tách 8.640 tệp/năm (~3–4 GB/năm, ~180–240 GB toàn kho).

3. **Lớp Agent AI (`agy` ACP v1 thuần Node.js):**
   - Không cần API key ngoài và không cần dựng runtime Rust/Tauri riêng: Next.js Node runtime điều khiển trực tiếp `agy.exe acp` mà người dùng đã cài và tự đăng nhập sẵn trên máy.
   - Giao diện tách bạch **Tab Luận Giải** (6 tab chủ đề + tab Cung/Tứ Hóa đang chọn, lưu cache đĩa) và **Cửa sổ Chat Hỏi Thêm** (phiên ACP riêng theo lá số, giữ ngữ cảnh hỏi đáp nối tiếp bằng tiếng Việt).

---

## 2. Bố cục thư mục trên đĩa & quy trình Git

### 2.1. Bố cục thư mục cha chung (sau khi người dùng sắp xếp lại)

```text
<thu-muc-tuvi-chung>/
├── tuvi/                                 # Repo Git (branch twan -> feat/agy-agent)
│   ├── app/chart/page.tsx                # [SỬA TỐI THIỂU] Gắn <TuviAgentPanel />
│   ├── app/api/interpret/route.ts        # Nâng cấp gọi agy + disk cache (giữ SSE tương thích)
│   ├── app/api/heming/route.ts           # [MỚI] Hợp lá số bằng agy + heming-knowledge
│   ├── app/api/agent/...                 # [MỚI] API quản lý tab luận giải, chat & stream SSE
│   ├── app/api/internal/mcp-bridge/      # [MỚI] Bridge nội bộ 127.0.0.1 bảo vệ bằng nonce
│   ├── components/local-agent/           # [MỚI] TuviAgentPanel, TabView, ChatDrawer, ToolCard
│   ├── lib/local-dataset/                # [CẬP NHẬT] paths.ts (dò ../tuvi-dataset) + store.ts (Cách A)
│   ├── lib/local-agent/                  # [MỚI] ACP driver, isolation, policy, session, cache, mcp
│   ├── local-agent/                      # [MỚI] Tài liệu thiết kế & script tải full 38,58 GB
│   └── local-data/                       # Đã chặn trong .git/info/exclude (không vào Git)
│       ├── edge-profile/                 # Hồ sơ Microsoft Edge của launcher
│       ├── app-logs/                     # Log build/server cổng 3939
│       ├── agy-profile/                  # --gemini-dir cô lập riêng cho agy của app Tử Vi
│       ├── agent-sessions/               # Thư mục cwd cô lập theo từng phiên chat
│       └── vi-cache/                     # Cache đĩa bản luận giải & dịch tiếng Việt theo lá số
│
└── tuvi-dataset/                         # Kho 38,58 GB ngoài Git (nằm cạnh repo tuvi/)
    ├── MANIFEST.json                     # Danh sách 60 shard + checksum/kích thước
    ├── SHA256SUMS.txt                    # Bảng kiểm toàn vẹn SHA-256
    ├── solar-to-universal-bc4713-ad2099.jsonl.zst
    ├── calendar-1800-2099.json           # Cache bảng lịch 1800–2099 để nạp nhanh
    ├── jiazi-00-jiazi.jsonl.zst          # ... đến jiazi-59-guihai.jsonl.zst (~640 MB/tệp)
    └── charts/<jz>/<key>.json.zst        # Cache từng lá số đã mở (~0,5 MB/lá số)
```

### 2.2. Quy tắc tự động dò kho dữ liệu trong `lib/local-dataset/paths.ts`

Thứ tự ưu tiên xác định `DATA_DIR`:
1. Biến môi trường `process.env.LOCAL_DATASET_DIR` (nếu người dùng đặt tường minh).
2. Thư mục ngang hàng `path.resolve(process.cwd(), '..', 'tuvi-dataset')` nếu thư mục này tồn tại (hoặc có `MANIFEST.json` / `SHA256SUMS.txt` / tệp `.jsonl.zst`).
3. Fallback về `path.join(process.cwd(), 'local-data', 'dataset')` như cũ.

> **Lưu ý an toàn:** Khi dời đường dẫn repo `tuvi/` trên Windows, chạy lại `local-app\tao-shortcut.ps1` một lần để cập nhật shortcut Desktop/Start Menu trỏ về vị trí `tuvi/` mới.

### 2.3. Quy trình sync fork về sau

```powershell
git checkout main
git pull upstream main
git checkout twan
git merge main
git checkout feat/agy-agent
git merge twan
```

- Điểm xung đột duy nhất có thể xảy ra khi upstream cập nhật là `app/chart/page.tsx` (chỉ có ~4 dòng chênh lệch quanh `<TuviAgentPanel />` và `onSiHuaClick`), xử lý gộp tay trong vài giây.
- `local-data/` đã nằm trong `.git/info/exclude`, còn `../tuvi-dataset/` nằm hẳn ngoài repo nên không ảnh hưởng `git status` hay `git merge`.

---

## 3. Chiến lược lưu trữ & tra cứu bộ dữ liệu 38,58 GB (Cách A)

### 3.1. Cải tiến `lib/local-dataset/store.ts` (giữ nguyên shard `.jsonl.zst`)

Hiện tại `store.ts` giải nén toàn bộ shard của một năm rồi nén tách thành 8.640 tệp con và xóa shard gốc (phình ổ lên ~3–4 GB/năm, ~180–240 GB toàn kho). Khi chuyển sang **Cách A**:

1. **Tầng 1 — Cache lá số đã mở (`charts/<jz>/<key>.json.zst`):**
   - Kiểm tra `chartFile(jz, key)` trước. Nếu đã tồn tại, giải nén và trả về trong `< 5 ms`.
2. **Tầng 2 — Quét stream dừng sớm trên shard gốc (`<jzFile>.jsonl.zst`):**
   - Dùng `shardInfo(jz)` lấy tên tệp `info.file` trong `MANIFEST.json` (tìm tại `DATA_DIR/info.file`).
   - Nếu tệp `info.file` chưa có trên đĩa (trường hợp chưa chạy script tải full hoặc tải thiếu), vẫn giữ cơ chế tự động tải qua `ensureAsset(info.file, onProgress)` và phát `%` tiến độ.
   - Mở luồng `createReadStream(shardPath).pipe(zstdDecompressStream())`.
   - **Tối ưu tốc độ:** Quét trực tiếp trên `Buffer` tìm byte xuống dòng (`0x0A`) và kiểm tra chuỗi khóa `"k":"<key>"` (hoặc tiền tố dòng) thay vì parse JSON toàn bộ 8.640 dòng.
   - **Dừng ngay khi khớp:** Khi gặp đúng `key`, ghi nguyên tử dòng đó nén `zstd` (mức 6) vào `charts/<jz>/<key>.json.zst`, hủy/đóng stream ngay lập tức để không phải giải nén phần còn lại của tệp (trung bình chỉ đọc ~50% tệp → ~15–45 giây tùy CPU), và **tuyệt đối không xóa `shardPath`**.
   - Nếu đang có 2 yêu cầu cùng tìm 1 lá số trên cùng `jz`, gộp chung qua hàng đợi `jobs` trên bộ nhớ để không giải nén trùng.

### 3.2. Script tải trọn bộ `local-agent/scripts/download-full-dataset.mjs`

- Chạy độc lập bằng `node local-agent/scripts/download-full-dataset.mjs [--dir <path>] [--concurrency 2]`.
- Mặc định đích tải là `../tuvi-dataset` (theo đúng `DATA_DIR` đã phân giải).
- Trình tự thực hiện:
  1. Tải `MANIFEST.json` và `SHA256SUMS.txt` từ `RELEASE_BASE` (`https://github.com/Renhuai123/ziwei-doushu/releases/download/final-edition`).
  2. Tải `solar-to-universal-bc4713-ad2099.jsonl.zst`, kiểm SHA-256, và dựng sẵn `calendar-1800-2099.json`.
  3. Lần lượt tải 60 tệp Hoa Giáp theo danh sách trong `MANIFEST.json`: kiểm tra kích thước / SHA-256 nếu tệp đã tồn tại để **hỗ trợ tải tiếp (resume/skip)**, tải vào `<file>.part` rồi verify SHA-256 trước khi đổi tên hoàn tất.
  4. In tiến độ rõ ràng (`[xx/60] jiazi-XX-... MB / tổng GB`), báo lỗi/thử lại với từng tệp hỏng mà không mất các tệp đã tải xong.

---

## 4. Kiến trúc lớp Agent `agy` ACP v1 + MCP Bridge

### 4.1. Sơ đồ tổng thể

```text
Trình duyệt / Edge App (http://localhost:3939/chart)
   │  POST /api/agent/tab | /api/agent/chat | /api/agent/cancel
   │  ◀── SSE stream (status, tool_call, tool_call_update, agent_thought, agent_text, turn_ended)
   ▼
Next.js Node Runtime (lib/local-agent/session-manager.ts + cache.ts)
   ├── Kiểm tra Disk Cache (local-data/vi-cache/<chartKey>.json) ──▶ Trả ngay nếu đã có
   │
   ├── Node ACP Driver (lib/local-agent/acp-client.ts)
   │     └── spawn: agy.exe acp --gemini-dir <repo>/local-data/agy-profile --disable-telemetry
   │         • stdin / stdout: JSON-RPC 2.0 (NDJSON)
   │         • initialize -> session/new -> session/prompt / session/cancel
   │         • session/request_permission -> kiểm tra policy fail-closed
   │
   └── MCP Server "tuvi" (stdio node script: lib/local-agent/mcp-server.mjs)
         └── Gọi HTTP POST 127.0.0.1:<ephemeral-port>/mcp-rpc (bridge-server.ts)
             • Kèm header X-Tuvi-Nonce (token ngẫu nhiên 256-bit theo phiên, lưu trong RAM)
             • Thực thi trực tiếp các hàm TypeScript của server (store.ts, patterns.ts, classics, nihai...)
```

**Vì sao MCP server gọi qua localhost bridge thay vì tự import dữ liệu?**
1. Các module trong `lib/ziwei/patterns.ts` dùng `import 'server-only'` và `lib/local-dataset/store.ts` giữ hàng đợi giải nén/tải dùng chung trên `globalThis` của server Next.js — bridge giúp MCP chia sẻ nguyên trạng态, tránh trùng khóa đọc đĩa và biên dịch lại TypeScript khi khởi chạy tiến trình con.
2. Quá trình khởi chạy `mcp-server.mjs` chỉ là một file Node ESM thuần không phụ thuộc ngoài, khởi động trong vài chục mili-giây khi `agy` gọi `session/new`.

### 4.2. Quy tắc cô lập & kiểm soát quyền (học trực tiếp từ `alo247`)

1. **Tìm tệp thực thi `agy` (không động chạm credential):**
   - Tìm `agy.exe` / `agy.cmd` trong `PATH` và `%LOCALAPPDATA%\agy\bin\agy.exe`.
   - Tuyệt đối không đọc/sao chép credential người dùng; nếu stderr/stdout báo lỗi đăng nhập (`authenticate`, `not logged in`, `agy login`, `unauthenticated`, `credential`), trả thông báo hướng dẫn người dùng tự mở terminal chạy `agy login`.
2. **Cô lập hồ sơ & thư mục làm việc (`lib/local-agent/isolation.ts`):**
   - Hồ sơ riêng: `<repo>/local-data/agy-profile/` (truyền qua `--gemini-dir`), tách biệt 100% khỏi `%USERPROFILE%\.gemini` để không lọt các MCP server toàn máy (`alo247`, `mcp-qlda`, `auto-xalo`...).
   - Tạo/cập nhật nguyên tử `<repo>/local-data/agy-profile/antigravity-cli/settings.json` trước mỗi phiên:
     ```json
     {
       "permissions": {
         "deny": [
           "write_file(*)",
           "command(*)",
           "read_url(*)",
           "execute_url(*)"
         ]
       }
     }
     ```
   - Truyền `--disable-telemetry`, biến môi trường `AGY_CLI_DISABLE_AUTO_UPDATE=true`, xóa các biến env phiên ngoài có thể gây nhiễu (`CLAUDECODE`, `CLAUDE_CODE_SESSION_ID`, `CLAUDE_PID`, `ELECTRON_RUN_AS_NODE`, `CHROME_CRASHPAD_PIPE_NAME`...), bật `windowsHide: true`.
   - Thư mục làm việc (`cwd`) của mỗi phiên đặt tại `<repo>/local-data/agent-sessions/<sessionId>`. **Từ chối mở phiên** nếu `cwd` nằm trong `%TEMP%`, `%TMP%` hoặc `os.tmpdir()`.
3. **Bắt tay ACP v1 & Chính sách quyền fail-closed (`lib/local-agent/policy.ts`):**
   - `initialize`: gửi `protocolVersion: 1`, `clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false }`. Timeout handshake mặc định 60 giây.
   - `session/new`: truyền `cwd` và `mcpServers: [{ name: "tuvi", command: process.execPath, args: [mcpServerScriptPath], env: [{ name: "TUVI_BRIDGE_URL", value: ... }, { name: "TUVI_MCP_NONCE", value: ... }] }]`.
   - Khi nhận `session/request_permission`:
     - Nếu là `call_mcp_tool` với `rawInput.ServerName === "tuvi"` và `ToolName` nằm trong allowlist 7 công cụ chỉ đọc → tự động trả `allow_once`.
     - Nếu là công cụ đọc tệp (`read_file` / `view_file` / `list_dir`) trỏ đúng vào thư mục schema MCP `<agy-profile>/antigravity-cli/mcp/tuvi` hoặc `session_cwd` (không chạm tệp nhạy cảm `.env`, `*.token`, `*.db`) → trả `allow_once`.
     - **Mọi trường hợp khác** (`write_file`, `edit_file`, `run_command`, `read_url`, `search_web`, MCP server ngoài `"tuvi"`) → **từ chối ngay** (`reject_once` hoặc `cancelled`).
4. **Bảo mật Bridge nội bộ (`/api/internal/mcp-bridge`):**
   - Chỉ chấp nhận request từ loopback (`127.0.0.1` / `::1`) và kiểm tra header `X-Tuvi-Nonce` bằng `crypto.timingSafeEqual` với registry nonce 256-bit lưu trong RAM; tự động thu hồi nonce khi phiên đóng.
5. **Quản lý vòng đời tiến trình (`lib/local-agent/session-manager.ts`):**
   - Giữ registry trên `globalThis` để không rò tiến trình khi Next.js hot-reload ở chế độ dev.
   - Tối đa 2–3 phiên `agy` sống đồng thời (thu hồi LRU phiên cũ nhất), idle timeout 20 phút, dọn dẹp child process ở `SIGTERM`/`SIGINT`, hỗ trợ `session/cancel` với timeout 12 giây (quá hạn sẽ kill tiến trình khôi phục an toàn như `acp.rs`).

### 4.3. Hợp đồng sự kiện SSE (`API -> UI`)

Ánh xạ thống nhất từ ACP `session/update` và tiến độ dataset về giao diện (tương thích mô hình sự kiện của `alo247`):

| Loại sự kiện | Payload chính | Ý nghĩa hiển thị trên UI |
|---|---|---|
| `session_started` | `{ sessionId, model?, agentVersion? }` | Xác nhận phiên `agy` đã sẵn sàng |
| `status` | `{ stage, message }` | Tiến độ tải/quét dataset hoặc tổng hợp (`"Đang quét lá số..."`, `"Đang dịch..."`) |
| `tool_call` | `{ toolCallId, tool, titleVi, status, input? }` | Hiện thẻ công cụ gọn (ví dụ: *«Tra luận giải 518.400 lá số»*) |
| `tool_call_update` | `{ toolCallId, status, outputPreview? }` | Cập nhật trạng thái hoàn thành / thất bại |
| `agent_thought` | `{ text }` | Suy luận nội bộ (mặc định thu gọn) |
| `agent_text` | `{ text }` | Nội dung Markdown tiếng Việt stream theo thời gian thực |
| `raw_source` | `{ sourceLabel, textZh }` | Nguyên văn tiếng Trung đối chiếu (để UI đưa vào mục thu gọn) |
| `usage` | `{ inputTokens, outputTokens, totalTokens? }` | Thống kê token (nếu ACP trả về) |
| `turn_ended` | `{ stopReason: "end_turn" \| "cancelled" \| "error" }` | Kết thúc lượt, mở khóa input & lưu cache đĩa |
| `notice` / `error` | `{ level, message }` | Thông báo lỗi (chưa `agy login`, timeout, lỗi tra cứu) |

---

## 5. Danh mục 7 công cụ MCP chỉ đọc (`ServerName: "tuvi"`)

1. **`tuvi_get_chart_structure`**
   - **Tham số:** `{ chartKey }` (lấy từ phiên ngữ cảnh đã gửi lên bridge).
   - **Nguồn:** Đối tượng `ZiweiChart` + `detectPatterns(chart)` và `getMingGongSummary(chart)` trong `lib/ziwei/patterns.ts` + Tứ Hóa / Đại hạn / Lưu niên.
   - **Kết quả:** Bản tóm tắt cấu trúc lá số đầy đủ (12 cung, chính/phụ tinh, độ sáng, Tứ Hóa bản mệnh/tự hóa, các cách cục đã nhận diện kèm điều kiện thành/phá và cổ thư xuất xứ).

2. **`tuvi_get_dataset_reading`**
   - **Tham số:** `{ chartKey, topic, scope?: "natal" | "daxian" | "liunian" | "all", age?: number, year?: number }`.
   - **Nguồn:** `lib/local-dataset/calendar.ts` + `lib/local-dataset/store.ts` (tra theo Cách A từ `../tuvi-dataset`).
   - **Kết quả:** Nguyên văn tiếng Trung chính xác trong bộ 518.400 lá số theo đúng chủ đề (`overview`, `personality`, `love`, `career`, `wealth`, `health`, `family`, `children`, `move`, `friends`, `home`, `spirit`, `parents`) và phạm vi thời gian (Bản mệnh / Đại hạn hiện tại / Lưu niên theo tuổi mụ hoặc năm).

3. **`tuvi_search_nishi_notes`**
   - **Tham số:** `{ query, keywords?: string[], limit?: number }`.
   - **Nguồn:** Bộ JSON ghi chép bài giảng *Thiên Kỷ* đã kiểm duyệt trong `research/nishi-video-reading-final/数据/P01.json`..`P48.json` (trích `集`, `起始时间`, `结束时间`, `最终写法`, `定档`) kết hợp `lib/nihai/tianji.ts` (`TIANJI_QUOTES`, `TIANJI_EPISODES`, `TIANJI_MODULES`).
   - **Kết quả:** Các đoạn giảng của Nghê Hải Hạ liên quan tới sao/cung/cách cục kèm số tập và mốc thời gian để agent đối chiếu, trích dẫn.

4. **`tuvi_search_classics`**
   - **Tham số:** `{ query, limit?: number }`.
   - **Nguồn:** `searchClassics(query, limit)` trong `lib/classics/index.ts` (*Cốt Tủy Phú*, *Tử Vi Đẩu Số Toàn Tập*, *Tử Vi Đẩu Số Toàn Thư*).
   - **Kết quả:** Nguyên văn cổ thư kèm tên sách và tên chương.

5. **`tuvi_get_heming_knowledge`**
   - **Tham số:** `{ majorStars: string[], topic?: string }`.
   - **Nguồn:** `lib/ziwei/heming-knowledge.ts` (`STAR_IN_FUQI_GU` và các bảng hợp lá số).
   - **Kết quả:** Luận đoán chuyên sâu cung Phu Thê & tương tác hợp lá số.

6. **`tuvi_get_vi_glossary`**
   - **Tham số:** `{ terms?: string[] }` (hoặc lấy toàn bộ bảng rút gọn).
   - **Nguồn:** `i18n-vi/thuat-ngu.tsv` (451 dòng chuẩn hóa Hán–Việt).
   - **Kết quả:** Bảng đối chiếu thuật ngữ bắt buộc (`陷 -> Hãm`, `子女 -> Tử Tức`, `交友/仆役 -> Nô Bộc`, `童限 -> Đồng Hạn`, `禄权科忌 -> Lộc Quyền Khoa Kỵ`, dấu kiểu cũ `Hóa, Hỏa, Thủy, Hỷ, Kỵ, Quý`).

7. **`tuvi_get_cached_readings`** *(dùng chủ yếu cho phiên Chat hỏi thêm)*
   - **Tham số:** `{ chartKey, topic?: string }`.
   - **Nguồn:** Cache đĩa `local-data/vi-cache/<chartKey>.json`.
   - **Kết quả:** Toàn bộ hoặc từng phần nội dung tiếng Việt đã hiển thị ở các Tab luận giải, giúp người dùng hỏi nối tiếp (ví dụ *"Ý đoạn sự nghiệp vừa nãy ở đại hạn sau thì sao?"*) mà không cần agent phải dịch lại toàn bộ từ đầu.

---

## 6. Thiết kế giao diện trên `/chart` & tách phiên Tab / Chat

### 6.1. Thay đổi tối thiểu ở `app/chart/page.tsx` (tệp upstream duy nhất)

- Bổ sung state `selectedSiHua: { starName: string; siHua: string; view: TimeView } | null`.
- Gắn `onSiHuaClick={(starName, siHua, view) => setSelectedSiHua({ starName, siHua, view })}` vào `<ChartBoard />`.
- Thay `<InsightPanel chart={chart} selectedPalace={selectedPalace} />` bằng:
  ```tsx
  <TuviAgentPanel
    chart={chart}
    selectedPalace={selectedPalace}
    selectedSiHua={selectedSiHua}
  />
  ```

### 6.2. Cấu trúc `<TuviAgentPanel />`

Khung bên phải của `/chart` được tổ chức thành 2 chế độ chuyển đổi rõ ràng ở thanh trên cùng:

1. **Chế độ 1 — Các Tab Luận Giải (mặc định khi mở lá số):**
   - **Thanh Tab:**
     - 6 tab cố định: **Mệnh cách** (`overview`), **Tình cảm** (`love`), **Sự nghiệp** (`career`), **Tài lộc** (`wealth`), **Sức khỏe** (`health`), **Tính cách** (`personality`).
     - Tab động thứ 7 (tự hiện khi người dùng bấm vào một cung hoặc Tứ Hóa trên bàn lá số): ví dụ **`Cung: Phu Thê`** hoặc **`Tứ Hóa: Thái Dương Hóa Kỵ (Đại hạn)`**.
   - **Cơ chế vận hành:**
     - Mở lá số lần đầu: tự kiểm tra cache đĩa → nếu chưa có, tự động chạy agent `agy` sinh tab **Mệnh cách** trước (kèm nút **Dừng**).
     - Các tab còn lại: sinh **theo yêu cầu (on-demand)** ngay khi người dùng bấm sang tab đó; kèm 1 nút **"Luận đủ 6 tab"** chạy tuần tự các tab còn thiếu (có thể hủy bất cứ lúc nào).
     - Trong khi `agy` đang làm việc: hiển thị thanh tiến độ ngắn gọn (ví dụ *"Đang tra bộ 518.400 lá số… → Đối chiếu Thiên Kỷ… → Biên tập tiếng Việt"* + thẻ tool thu gọn được).
     - Khi hoàn tất: hiển thị bài luận tiếng Việt theo cấu trúc mục **`【Tiêu đề】`**, đi kèm nút **"Luận lại"** (bypass cache) và mục gập gọn **"Xem nguyên văn tiếng Trung"** để đối chiếu trực tiếp với bản gốc dataset.
   - **Chiến lược Cache đĩa (`local-data/vi-cache/<chartKey>.json`):**
     - Khóa lá số chuẩn hóa từ `birthInfo` (năm-tháng-ngày-giờ-giới tính-cung Mệnh).
     - Lưu riêng từng tab kèm metadata: `topic`, `year` (lưu niên lúc luận), `daxianIndex`, `contentVi`, `rawDatasetZh`, `sources[]`, `updatedAt`.
     - Chuyển qua lại giữa các tab hoặc mở lại lá số ở phiên sau → hiển thị **tức thì (0 ms)**, không gọi lại `agy`.

2. **Chế độ 2 — Cửa sổ Chat Hỏi Thêm:**
   - Mở từ nút **"Hỏi thêm AI"** (tab chuyển đổi hoặc ngăn chat cố định trên khung phải), tách thành **một phiên `agy` ACP riêng** gắn với `chartKey` hiện tại để lịch sử dịch từng tab không làm phình ngữ cảnh hội thoại.
   - Khi người dùng đặt câu hỏi tự do (ví dụ *"Năm 2027 tài vận thế nào?"*, *"Tại sao cung Phu Thê lại nói muộn vợ?"*, *"Nghê Hải Hạ giảng gì về cách cục của tôi?"*):
     - Agent tự gọi `tuvi_get_cached_readings` để nắm nội dung bạn đã đọc ở các tab.
     - Tự gọi thêm `tuvi_get_dataset_reading` (theo đúng năm/tuổi hỏi), `tuvi_search_nishi_notes`, `tuvi_search_classics`, `tuvi_get_vi_glossary`.
     - Trả lời tiếng Việt theo luồng streaming + hiển thị thẻ tool thu gọn giống UX của `alo247`, có nút **Dừng** và nút **Làm mới cuộc trò chuyện**.

3. **Tương thích `i18n-vi/overlay.ts` & các trang khác:**
   - Gắn thuộc tính đánh dấu vùng riêng (hoặc cập nhật `readingContainers` trong `i18n-vi/overlay.ts`) để DOM overlay tiếng Việt không dịch đè lên nội dung Markdown đã được `agy` biên tập (đặc biệt giữ nguyên phần trích dẫn cổ thư/Nghê Hải Hạ khi có chú thích Hán ngữ).
   - Nâng cấp `app/api/interpret/route.ts` dùng chung dịch vụ cache + `agy` (giữ nguyên format SSE `data: {"delta":{"text":"…"}}`) để trang `/chart` nếu dùng lại hoặc công cụ ngoài gọi API vẫn nhận được tiếng Việt chuẩn.
   - Thêm `app/api/heming/route.ts` dùng `agy` + `tuvi_get_heming_knowledge` + `tuvi_get_chart_structure` để tính năng hợp lá số ở `/heming` hoạt động hoàn chỉnh bằng tiếng Việt.

---

## 7. Quy tắc biên dịch & chuẩn thuật ngữ tiếng Việt

System prompt của phiên `agy` (cả chế độ Tab và Chat) bắt buộc tuân thủ:
1. **Trung thành nguồn công cụ:** Chỉ luận giải dựa trên dữ liệu trả về từ 7 công cụ MCP; không bịa sao, không tự chế trích dẫn Nghê Hải Hạ hoặc cổ thư khi tool không trả về.
2. **Chuẩn thuật ngữ `i18n-vi/thuat-ngu.tsv`:**
   - Dùng dấu thanh kiểu cũ thống nhất với giao diện: **Hóa, Hỏa, Thủy, Hỷ, Kỵ, Quý**.
   - Tên cung & trạng thái chuẩn: **Mệnh, Phụ Mẫu, Phúc Đức, Điền Trạch, Quan Lộc, Nô Bộc** (cho cả `交友`/`仆役`), **Thiên Di, Tật Ách, Tài Bạch, Tử Tức** (không dùng "Tử Nữ"), **Phu Thê, Huynh Đệ**; độ sáng **Miếu, Vượng, Đắc, Lợi, Bình, Bất, Hãm** (không dùng "Hạn"); **Đồng Hạn**.
3. **Văn phong thuần Việt, sạch chữ Hán sót:**
   - Dịch tự nhiên, mạch lạc theo cấu trúc mục **`**【Tên mục】**`**.
   - Không để sót chữ Hán xen kẽ (kiểu *"Mệnh宫 có Hóa 忌"*). Nếu có trích dẫn câu phú cổ thư hoặc nguyên văn Nghê Hải Hạ thì đặt câu chữ Hán trong ngoặc đơn/ngoặc kép kèm dịch nghĩa tiếng Việt rõ ràng ngay sau đó.
   - Cuối phần luận mỗi tab hoặc câu trả lời chuyên sâu ghi gọn nguồn đã tra (ví dụ: *Nguồn đối chiếu: Bộ 518.400 lá số (`01-05-17-10-male`), Thiên Kỷ P07, Cốt Tủy Phú*).

---

## 8. Cây tệp dự kiến, lộ trình triển khai & Checklist nghiệm thu

### 8.1. Tổng hợp tệp tạo mới / sửa đổi

| Nhóm | Đường dẫn dự kiến | Trạng thái | Ghi chú |
|---|---|---|---|
| Upstream UI | `app/chart/page.tsx` | **Sửa tối thiểu** | File upstream duy nhất thay đổi (gắn `<TuviAgentPanel />`, `onSiHuaClick`) |
| Dataset (Cách A) | `lib/local-dataset/paths.ts`, `store.ts` | Cập nhật file local | Tự dò `../tuvi-dataset`; quét stream dừng sớm, giữ nguyên shard `.jsonl.zst` |
| Script tải 38,58 GB | `local-agent/scripts/download-full-dataset.mjs` | Tạo mới | Tải 60 tệp + lịch, verify SHA-256, hỗ trợ resume |
| Lớp Agent Core | `lib/local-agent/acp-client.ts`, `isolation.ts`, `policy.ts`, `session-manager.ts`, `cache.ts`, `types.ts`, `prompts.ts` | Tạo mới | Điều khiển `agy.exe acp`, cô lập `--gemini-dir`, fail-closed policy, cache đĩa |
| MCP Server & Tools | `lib/local-agent/mcp-server.mjs`, `mcp-tools.ts`, `nishi-search.ts` | Tạo mới | 7 công cụ MCP chỉ đọc + tìm kiếm JSON *Thiên Kỷ* |
| Bridge & API Routes | `app/api/internal/mcp-bridge/route.ts`, `app/api/agent/tab/route.ts`, `app/api/agent/chat/route.ts`, `app/api/agent/cancel/route.ts`, `app/api/interpret/route.ts`, `app/api/heming/route.ts` | Tạo mới / Cập nhật local | Nonce 256-bit, stream SSE tiến độ + câu trả lời tiếng Việt |
| Giao diện Panel | `components/local-agent/TuviAgentPanel.tsx`, `ReadingTabs.tsx`, `FollowUpChat.tsx`, `ToolCallBadge.tsx` | Tạo mới | 6+1 Tab luận giải cache + Cửa sổ chat hỏi thêm |
| DOM Overlay | `i18n-vi/overlay.ts` | Cập nhật nhỏ | Loại trừ vùng `<TuviAgentPanel />` khỏi trình tự dịch DOM tự động |

### 8.2. Lộ trình 4 lát cắt thực hiện

- **Lát 0 — Nhánh & Kho 38,58 GB (Cách A):**
  - Mở nhánh `feat/agy-agent` từ `twan`.
  - Cập nhật `lib/local-dataset/paths.ts` (tự nhận `../tuvi-dataset`) và `store.ts` (Cách A giữ nguyên shard, dừng stream ngay khi khớp).
  - Viết `local-agent/scripts/download-full-dataset.mjs` và kiểm thử tra 1 lá số mẫu từ shard thực tế.
- **Lát 1 — Nền tảng `agy` ACP + 7 công cụ MCP:**
  - Cài `lib/local-agent/*` (cô lập `local-data/agy-profile`, `settings.json` chặn ghi/lệnh/mạng, policy fail-closed, localhost bridge kèm nonce 256-bit).
  - Viết smoke test chạy thật với `agy.exe 1.5.32` xác nhận agent gọi đủ công cụ `tuvi_*`, bị chặn nếu gọi tool ngoài, và trả về tiếng Việt đúng thuật ngữ `thuat-ngu.tsv`.
- **Lát 2 — API Routes & Disk Cache:**
  - Dựng `app/api/agent/tab`, `chat`, `cancel` + cache `local-data/vi-cache/`.
  - Cập nhật `app/api/interpret/route.ts` và thêm `app/api/heming/route.ts`.
- **Lát 3 — Giao diện trên `/chart` & Nghiệm thu tổng thể:**
  - Dựng `components/local-agent/*`, gắn vào `app/chart/page.tsx`, cập nhật `i18n-vi/overlay.ts`.
  - Nghiệm thu theo checklist bên dưới.

### 8.3. Checklist nghiệm thu khi triển khai xong

- [ ] `git diff --name-only main` chỉ chạm đúng 1 tệp upstream (`app/chart/page.tsx`), các phần còn lại nằm hoàn toàn trong thư mục/route riêng; `main` và `twan` không bị sửa nhầm.
- [ ] `npm run typecheck`, `npm test`, `npm run build` đều đạt 0 lỗi.
- [ ] `local-data/agy-profile/antigravity-cli/settings.json` cô lập đúng, `agy` trong phiên không thấy MCP ngoài (`alo247`, `mcp-qlda`, `auto-xalo`) và không thể ghi/chạy lệnh ngoài.
- [ ] Mở `/chart` (trình duyệt & Edge app cổng `3939`): lập lá số mẫu → tự sinh tab **Mệnh cách** bằng tiếng Việt sạch chữ Hán → bấm các tab khác / bấm cung / bấm Tứ Hóa hoạt động mượt → chuyển lại tab cũ hiện tức thì từ cache đĩa → hỏi thêm đa lượt trong cửa sổ chat giữ đúng ngữ cảnh lá số → bấm **Dừng** hủy được lượt `agy` đang chạy.
- [ ] Kiểm tra `lib/local-dataset/store.ts` sau khi tra lá số: shard `.jsonl.zst` gốc vẫn được giữ nguyên trong `tuvi-dataset/`, chỉ tạo thêm đúng tệp cache lẻ `.json.zst` cho lá số vừa tra.
