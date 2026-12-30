# F1b.04 Các trang, SEO và Lighthouse

**Trạng thái:** Xong

A1 có đủ các trang của Phase 1b ở 6 thứ tiếng, khai báo đầy đủ cho công cụ tìm kiếm và mạng xã hội. Lighthouse CI chạy trong GitHub Actions và chặn merge khi trượt mốc ở §4.1. Trước khi ra mắt, web vẫn nằm sau basic auth và có `noindex`.

## Các trang (§6.6.1)

- **Trang chủ** `/<lang>`:
  - tiêu đề và câu giới thiệu;
  - ảnh tĩnh của xe điện (thay cho bản 3D về sau);
  - tối đa 6 dòng xe rẻ nhất kèm tình trạng hôm nay;
  - giá thấp nhất một ngày và khoảng cách giao xe miễn phí.
- **Danh sách xe** `/<lang>/bikes`: mọi dòng xe với tình trạng hôm nay ("Còn xe hôm nay", "Có lại vào thứ…", "Đang bảo dưỡng") và giá theo ngày. Giá có thêm số ước tính theo tiền của ngôn ngữ đó (tỷ giá không quá 72 giờ, trang tiếng Việt không có).
- **Chi tiết dòng xe** `/<lang>/bikes/<slug>`:
  - ảnh, tình trạng, câu mô tả từ thông số;
  - giá theo các gói tiệm có, tiền cọc;
  - các thông số chủ tiệm đã nhập.

  Nút chat soạn sẵn lời nhắn có tên xe. Slug lạ trả 404.

- **Bảng giá** `/<lang>/prices`:
  - bảng giá theo giờ, ngày, tuần, tháng và tiền cọc của mọi xe (trên điện thoại, bảng cuộn ngang trong khung riêng);
  - quy tắc phí giao xe và trả xe trễ, theo đúng cách `packages/contracts` tính.
- **Chính sách bảo mật** `/<lang>/privacy`:
  - web không lưu gì về khách;
  - lựa chọn sáng/tối nằm trong trình duyệt;
  - nhật ký kỹ thuật tự xóa;
  - app chat có chính sách riêng;
  - email và số điện thoại của tiệm.

  **Câu chữ cần luật sư xem trước khi ra mắt (§9).**

- Hạng bằng lái chưa hiện trên web, chờ câu chữ pháp lý (§9).
- Ảnh xe đi qua `/photos` của chính web, được Next đổi sang WebP đúng cỡ. Chỉ hai thư mục công khai (`bike-models/`, `shop/`) được phục vụ.
- Dữ liệu của A3 cũ nhất 45 giây. A3 chết thì trang vẫn mở bằng bản tốt gần nhất.

## SEO (§6.6.6)

- Mỗi trang ở mỗi thứ tiếng có:
  - title, meta description;
  - canonical tuyệt đối trỏ chính nó;
  - hreflang cho 6 thứ tiếng (tiếng Trung là `zh-Hans`) và `x-default` trỏ bản `/en`;
  - Open Graph, Twitter card `summary_large_image`.
- **Ảnh chia sẻ:** 1200×630, vẽ trên server bằng `next/og` với font của thương hiệu.
  - Ảnh chung có logo, tên tiệm, tên miền.
  - Trang xe có thêm tên xe và ảnh đầu tiên của xe.
  - Ảnh giống nhau ở mọi ngôn ngữ, vì font chỉ có chữ Latin và tiếng Việt. Tiêu đề và mô tả bên cạnh ảnh thì theo ngôn ngữ của trang.
- **JSON-LD:** `WebSite`, `Organization` và `AutoRental` (có `PostalAddress`, `OpeningHoursSpecification`, `ImageObject`); trang xe thêm `BreadcrumbList`. Công cụ kiểm tra của schema.org: 0 lỗi, 0 cảnh báo.
- `sitemap.xml` có mọi trang và mọi dòng xe ở 6 thứ tiếng, kèm alternate. `robots.txt` trỏ tới sitemap khi `SITE_INDEXING=true`.
- **IndexNow:** khóa đặt ở `INDEXNOW_KEY`, web trả nó ở `/<khóa>.txt`. Script `apps/web/scripts/indexnow.mjs` báo mọi trang của sitemap. Cách chạy ở [vps-setup.md](../../runbook/vps-setup.md) mục 14.
- **Messenger `m.me?text=`:** tài liệu m.me Links của Meta có tham số `text` ("You can add the text parameter to include a customized message as well", [nguồn](https://developers.facebook.com/docs/messenger-platform/discovery/m-me-links)), nên web giữ lời nhắn soạn sẵn. Tài liệu không nói chữ đó nằm trong ô soạn tin của khách hay hiện thành tin nhắn của Page: cần thử trên Page thật của tiệm lúc ra mắt (runbook mục 14).

## Lighthouse CI (§4.1)

`pnpm --filter @motorent/web lhci` đo 5 trang (`/en`, `/vi`, `/en/bikes`, `/en/bikes/e2e-evo`, `/en/prices`), mỗi trang 5 lượt, lấy lượt trung vị (riêng TBT lấy trung vị của 5 số đo, từ ngày 30/12/2026), ở cả mobile và desktop. Trong CI, bước này chạy sau Playwright của A1, trên stack đã có dữ liệu mẫu, với `SITE_INDEXING=true`. Từ ngày 30/12/2026, CI ẩn các dòng xe mà e2e của A2 để lại (khoảng 24 dòng) trước khi đo, nên trang được đo với 3 dòng xe mẫu. Khi trượt, báo cáo được tải lên artifact `lighthouse-report`.

**Ngưỡng:** đúng bảng §4.1. Riêng FCP chỉ cảnh báo, theo quyết định của chủ dự án ngày 13/12/2026:

- đo vào server Node qua HTTP/1.1, riêng vòng tải HTML rồi CSS đã gần hết ngân sách;
- gộp CSS vào HTML thì FCP mobile đạt, nhưng TBT mobile vượt mốc;
- FCP sẽ đo lại bằng PageSpeed Insights trên production (HTTPS, HTTP/2) lúc ra mắt.

**Chặn merge là quy tắc làm việc.** Nhánh `main` trên GitHub không có branch protection, nên bước Lighthouse đỏ không tự khóa nút merge. Chủ dự án quyết định ngày 14/12/2026 giữ cách làm hiện tại: chỉ merge khi mọi job của CI đều xanh.

Đo ở máy ngày 13/12/2026 trên image Docker của web, với 40 dòng xe (cỡ dữ liệu của stack CI), trung vị 5 lượt. Lighthouse 13.8, `@lhci/cli` 0.17.0:

| Trang               | Mobile: điểm          | FCP    | LCP     | TBT   | CLS | SI     | Desktop: điểm         | FCP    | LCP    | TBT | SI     |
| ------------------- | --------------------- | ------ | ------- | ----- | --- | ------ | --------------------- | ------ | ------ | --- | ------ |
| `/en`               | 100 · 100 · 100 · 100 | 916 ms | 916 ms  | 39 ms | 0   | 916 ms | 100 · 100 · 100 · 100 | 258 ms | 258 ms | 0   | 258 ms |
| `/vi`               | 100 · 100 · 100 · 100 | 917 ms | 917 ms  | 52 ms | 0   | 917 ms | 100 · 100 · 100 · 100 | 256 ms | 256 ms | 0   | 256 ms |
| `/en/bikes`         | 100 · 100 · 100 · 100 | 917 ms | 1813 ms | 42 ms | 0   | 917 ms | 100 · 100 · 100 · 100 | 257 ms | 257 ms | 0   | 257 ms |
| `/en/bikes/e2e-evo` | 100 · 100 · 100 · 100 | 915 ms | 915 ms  | 42 ms | 0   | 915 ms | 100 · 100 · 100 · 100 | 255 ms | 255 ms | 0   | 255 ms |
| `/en/prices`        | 100 · 100 · 100 · 100 | 919 ms | 919 ms  | 44 ms | 0   | 919 ms | 100 · 100 · 100 · 100 | 259 ms | 259 ms | 0   | 270 ms |

Điểm theo thứ tự Performance · Accessibility · Best Practices · SEO. CLS desktop đều là 0. Mọi mốc đều đạt, trừ FCP (chỉ cảnh báo).

Ghi chú khi đo:

- **Hiệu chỉnh CPU.** Lighthouse giả lập điện thoại bằng cách nhân thời gian CPU của máy đo lên 4 lần. Tài liệu của Lighthouse hiệu chỉnh hệ số này cho máy có `benchmarkIndex` 1500–2000; máy đo ở trên đạt khoảng 2300–3100. Lúc máy bận (`benchmarkIndex` tụt xuống khoảng 1500), TBT mobile của trang chủ lên 116–145 ms. Số đo trên runner của CI là số quyết định.
- **Danh sách xe dài.** Với 464 dòng xe (DB của stack ở máy, tích lại sau nhiều lượt e2e của A2), `/en/bikes` có TBT mobile 228 ms và `/en/prices` có SI desktop 437 ms. Thẻ xe và chân trang dùng `content-visibility: auto` để danh sách dài đỡ tốn; bảng giá thì không dùng được cách này.

## Độ mượt khi cuộn (§4.1)

Đo ngày 13/12/2026 bằng Chromium (Playwright và CDP). Cử chỉ cuộn là `Input.synthesizeScrollGesture` của CDP, cơ chế mà DevTools cũng dùng. Mỗi lần đo cuộn xuống rồi cuộn lên, ghi khoảng cách giữa các khung hình bằng `requestAnimationFrame`. Kế hoạch ghi đo bằng Chrome DevTools; ngày 14/12/2026 chủ dự án chấp nhận cách đo này thay cho Chrome thật.

| Thiết bị                                                | Trang               | Khung đúng hạn (≤ 20 ms) | Khung chậm nhất | Trên 50 ms | Trên 100 ms |
| ------------------------------------------------------- | ------------------- | ------------------------ | --------------- | ---------- | ----------- |
| Mobile 390×844, CPU chậm 4 lần, mạng 4G, cuộn bằng chạm | `/en`               | 100 %                    | 16,8 ms         | 0          | 0           |
| Mobile, như trên                                        | `/en/bikes/e2e-evo` | 100 %                    | 16,8 ms         | 0          | 0           |
| Desktop 1440×900, cuộn bằng chuột                       | `/en`               | 100 %                    | 16,8 ms         | 0          | 0           |
| Desktop, như trên                                       | `/en/bikes/e2e-evo` | 100 %                    | 16,8 ms         | 0          | 0           |

Thử bằng mắt, không trang nào cuộn ngang:

- `/ko` ở 375 px, chế độ tối;
- `/vi` ở 1440 px, chế độ sáng;
- trang xe `/en` ở 375 px, chế độ sáng.

Ảnh chụp "cả trang" để trống phần nằm ngoài màn hình (`content-visibility`). Khi cuộn tới, phần đó hiện đầy đủ.

## Checklist

- [x] web: dữ liệu A3 cũ nhất 45 giây, ảnh qua `/photos` dạng WebP, cổng dev 3001
- [x] web: thẻ xe, giá kèm số ước tính, tình trạng bằng chữ, câu mô tả từ thông số
- [x] web: trang chủ, danh sách xe, chi tiết dòng xe, thanh điều hướng, nút chat theo từng trang
- [x] web: bảng giá, quy tắc giao xe và trả trễ, chính sách bảo mật
- [x] web: metadata, hreflang, JSON-LD, sitemap, robots, ảnh Open Graph, IndexNow
- [x] web: chỉ gửi chuỗi dịch phía client cần; header bảo mật cho mọi đường dẫn; menu ngôn ngữ đóng bằng Esc
- [x] test: Playwright cho các trang và SEO trên dữ liệu mẫu, ở Chromium, WebKit, Firefox kèm axe
- [x] CI: Lighthouse mobile và desktop chặn merge theo §4.1 (FCP chỉ cảnh báo)
- [ ] Ra mắt: PageSpeed Insights trên production, thử `m.me?text=` trên Page thật, luật sư xem trang bảo mật
