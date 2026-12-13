# F1b.03 Nền móng A1

**Trạng thái:** Xong

Web công khai `apps/web` (Next.js 16) chạy được trong stack Docker và trên CI. Trang chủ mới là trang tạm; các trang thật làm ở kế hoạch 3. Trước khi ra mắt, web nằm sau basic auth và có `noindex`.

## Ngôn ngữ và đường dẫn (§6.6.2)

- 6 thứ tiếng, mỗi thứ có tiền tố riêng: `/en`, `/ko`, `/fr`, `/zh`, `/ja`, `/vi`. Web không đoán ngôn ngữ của khách.
- `/` chuyển hẳn (308) sang `/en` và giữ nguyên query (`utm_source`, `gclid`).
- Tiền tố lạ (`/de`, `/EN`) và đường dẫn không có trang đều trả 404 thật, bằng tiếng Anh.
- `<html lang>` theo ngôn ngữ; tiếng Trung là `zh-Hans`.
- Bộ chọn ngôn ngữ ở thanh đầu và ở chân trang dùng link thường: bấm vào là tải lại đúng trang đó ở ngôn ngữ mới.

## Dữ liệu từ A3

- Tên tiệm, liên hệ, giờ mở cửa và kênh chat lấy từ API công khai (F1b.01). Web không viết cứng tên tiệm.
- Web giữ câu trả lời 45 giây. Một thay đổi lưu ở A2 lên web trong khoảng một phút.
- A3 chậm quá 2 giây, lỗi, trả 429 hoặc trả sai dạng: trang vẫn mở, dùng bản tốt gần nhất. Chưa có bản nào thì trang không có tên tiệm và không có nút chat, nhưng không bao giờ lỗi 500.
- Thiếu hoặc sai `API_URL`, `SITE_URL`: server dừng ngay khi khởi động và nêu tên biến sai.

## Giao diện (§6.6.5)

- Màu, cỡ, thời lượng đều là token trong `tokens.css`. Test kiểm tra tương phản chữ đạt 4.5:1 ở cả hai chế độ.
- Font Google Sans Flex tự host từ `packages/brand`:
  - phần Latin tải trước;
  - phần chữ có dấu tiếng Việt chỉ tải khi trang có chữ đó (khoảng 10 KB).
- Trang tiếng Hàn, Nhật, Trung dùng font của máy cho chữ của ngôn ngữ đó.
- Sáng/tối theo máy của khách cho tới khi khách tự chọn. Lựa chọn được nhớ. Khung hình đầu đã đúng màu, kể cả trang 404 và sau khi đổi ngôn ngữ.

## Nút chat nổi (§6.6.4)

- Góc phải dưới có 2 nút: WhatsApp và app theo ngôn ngữ của trang. App nào đang tắt thì app bật kế tiếp thế chỗ.
- Nút "+" mở các app còn lại và nút Gọi điện. Esc đóng danh sách và trả focus về "+".
- Link chat có sẵn lời nhắn theo ngôn ngữ của trang. WeChat mở bảng có ID, và mã QR nếu tiệm đã tải lên.
- Cuộn xuống thì nút ẩn, cuộn lên hoặc về đầu trang thì hiện lại. Khi khách bật giảm chuyển động thì nút chỉ mờ dần.
- Không bật app nào và không có số điện thoại: không hiện nút nào.

## Bảo mật và hạ tầng

- Mỗi trang gửi CSP, `nosniff`, `Referrer-Policy` và `Permissions-Policy`.
- HSTS và `upgrade-insecure-requests` chỉ bật khi `SITE_URL` là https.
- Image `motorent-web`:
  - chạy cạnh api và admin, giới hạn 256 MB;
  - không nhận mật khẩu database.
- Deploy kéo và chạy web cùng api, admin. Smoke test kiểm tra `/en`. Lỗi thì quay về cả stack của bản trước.
- Caddy của VPS: site `motorent.t2g.io.vn` có basic auth và `noindex`, xem [vps-setup.md](../../runbook/vps-setup.md) mục 5 và 6.

## Checklist

- [x] contracts: link LINE kèm lời nhắn (`oaMessage`); bỏ schema zod không dùng để trình duyệt không phải tải zod
- [x] web: định tuyến 6 thứ tiếng, 404 thật, dữ liệu A3 có cache và dự phòng, kiểm tra biến môi trường lúc khởi động
- [x] web: token, font, sáng/tối không chớp, thanh đầu, chân trang, trang tạm, robots `noindex`
- [x] web: nút chat nổi, bảng WeChat, ẩn khi cuộn
- [x] hạ tầng: Dockerfile, compose, Caddy, deploy, smoke test, CI và deploy workflow
- [x] test: unit và component (vitest), Playwright trên stack ở Chromium, WebKit, Firefox kèm axe WCAG 2.2 AA, thử tay bằng Chrome DevTools
