# Ứng dụng desktop Tử Vi (Windows)

Gói khởi chạy nhẹ dùng trực tiếp Node.js đã cài và Microsoft Edge ở chế độ cửa sổ riêng (`--app`), không cần mở terminal và tự tắt máy chủ khi đóng cửa sổ.

## Tạo lối tắt (Shortcut)

Chạy một lần trong PowerShell tại thư mục gốc repo:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\local-app\tao-shortcut.ps1
```

Script tạo lối tắt **Tử Vi** tại:
- Màn hình chính (`Desktop\Tử Vi.lnk`)
- Trình đơn Start (`Start Menu\Programs\Tử Vi.lnk`)

*Gợi ý:* Để ghim lên thanh tác vụ (Taskbar), nhấp chuột phải vào lối tắt **Tử Vi** trên Desktop hoặc Start Menu → **Pin to taskbar** (Windows không cho phép script tự ghim).

## Cách sử dụng

- Bấm đúp biểu tượng **Tử Vi**.
- Lần mở đầu tiên (hoặc ngay sau khi mã nguồn thay đổi), cửa sổ **Đang khởi động lá số Tử Vi…** hiện ra trong lúc chạy `next build` (~20–60 giây) rồi tự chuyển sang trang lập lá số (`http://localhost:3939/chart`).
- Những lần mở sau khi mã nguồn chưa đổi sẽ bỏ qua bước build và vào thẳng giao diện trong vài giây.
- Nếu ứng dụng đang mở mà bấm đúp thêm lần nữa, chỉ mở thêm cửa sổ mới dùng chung máy chủ cổng `3939`.
- Khi đóng hết các cửa sổ ứng dụng **Tử Vi**, tiến trình Node chạy `next start` ở cổng `3939` tự động tắt theo.
- Lưu ý: nếu đang chạy `npm run dev` ở cổng `3000` và cần build lại, hãy tắt dev server trước để tránh đụng thư mục `.next`.

## Build lại thủ công

Ứng dụng tự động nhận biết file thay đổi trong `app\`, `components\`, `lib\`, `i18n-vi\`, `instrumentation-client.ts`, `package-lock.json`, `next.config.js`. Nếu muốn ép build lại từ đầu, xóa file `.next\BUILD_ID` rồi mở lại **Tử Vi**.

## Xem nhật ký (Log)

Mọi log sinh ra trong quá trình chạy nằm ngoài thư mục repo tại `%LOCALAPPDATA%\TuViDesktop\app-logs` (trên Windows):
- `%LOCALAPPDATA%\TuViDesktop\app-logs\build.log` — kết quả lần build gần nhất
- `%LOCALAPPDATA%\TuViDesktop\app-logs\server.log` — log của máy chủ Next.js cổng `3939`

## Gỡ cài đặt

1. Đóng cửa sổ **Tử Vi**.
2. Xóa hai lối tắt **Tử Vi** ngoài Desktop và trong Start Menu.
3. Xóa hai thư mục dữ liệu riêng của launcher ngoài thư mục repo (không ảnh hưởng bộ dataset):
   - `%LOCALAPPDATA%\TuViDesktop\edge-profile`
   - `%LOCALAPPDATA%\TuViDesktop\app-logs`
