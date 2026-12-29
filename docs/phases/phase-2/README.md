# Phase 2: Trang web đầy đủ và CMS

**Mục tiêu.** Chủ tiệm và người viết tự soạn nội dung cho web ở 6 thứ tiếng, không nhờ người làm phần mềm; web có cẩm nang, các trang nội dung, theme dịp lễ, trang chủ sống và đo lường (§6.10 của tài liệu thiết kế).

## Kế hoạch

Mỗi kế hoạch cho ra phần mềm chạy được. Kế hoạch sau chỉ viết khi kế hoạch trước đã xong. Thứ tự đã chốt với chủ dự án ngày 21/12/2026.

| #   | Kế hoạch                                                                                                    | Kết quả dùng được                                                                          | Trạng thái |
| --- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------- |
| 1   | [CMS lõi và cẩm nang trên A1](../../superpowers/plans/2026-12-21-phase-2-01-cms-loi.md)                     | Soạn, xem thử, đăng, phiên bản, nhãn bản dịch cũ; vai trò Người viết; cẩm nang trên A1     | Xong       |
| 2a  | [Các trang nội dung](../../superpowers/plans/2026-12-22-phase-2-02a-trang-noi-dung.md)                      | 5 trang cố định và mô tả dòng xe từ CMS; app chat thứ hai theo ngôn ngữ                    | Xong       |
| 2b  | [Video, bản đồ và đánh giá Google](../../superpowers/plans/2026-12-23-phase-2-02b-video-ban-do-danh-gia.md) | Khối video, bản đồ, nút chat trong bài; bản đồ vùng 2 km ở trang giá; điểm đánh giá Google | Xong       |
| 3   | [Agent viết bài](../../superpowers/plans/2026-12-24-phase-2-03-agent-viet-bai.md)                           | Token riêng thu hồi được cho tài khoản Người viết; subagent viết 6 thứ tiếng               | Xong       |
| 4   | [Theme dịp lễ](../../superpowers/plans/2026-12-24-phase-2-04-theme-dip-le.md)                               | 4 theme tự bật/tắt theo ngày, cài trong A2, áp cho A1 và A2                                | Xong       |
| 5a  | [Ảnh sống](../../superpowers/plans/2026-12-26-phase-2-05a-anh-song.md)                                      | Bản đồ sống làm trong A2; ảnh sống ở trang chủ và trang dòng xe; chế độ tối cắt nền        | Xong       |
| 5b  | [Hero và section đảo](../../superpowers/plans/2026-12-27-phase-2-05b-hero-dao.md)                           | Ảnh người lái ở hero, nút chat tròn; mỗi xe đứng trên một đảo mây, cắt nền, là ảnh sống    | Xong       |
| 5c  | [Khung 4–9 của trang chủ](../../superpowers/plans/2026-12-27-phase-2-05c-khung-4-9.md)                      | Khung 4–9, hiệu ứng cuộn và rê chuột, thanh tiến độ                                        | Xong       |
| 5d  | Evo 3D xoay 360°                                                                                            | Chỉ làm khi bản thử dựng 3D miễn phí đạt                                                   | Chưa làm   |
| 6   | [Đo lường và Naver](../../superpowers/plans/2026-12-24-phase-2-06-do-luong-naver.md)                        | GA4, Google Ads, banner cookie, Naver Search Advisor; làm gần ngày ra mắt                  | Xong       |

## Tính năng

| Mã                                           | Tính năng                              | Trạng thái |
| -------------------------------------------- | -------------------------------------- | ---------- |
| [F2.01](F2.01-cms.md)                        | CMS và vai trò Người viết              | Xong       |
| [F2.02](F2.02-cam-nang.md)                   | Cẩm nang trên A1                       | Xong       |
| [F2.03](F2.03-trang-noi-dung.md)             | Các trang nội dung                     | Xong       |
| [F2.04](F2.04-app-chat-theo-ngon-ngu.md)     | App chat thứ hai theo ngôn ngữ         | Xong       |
| [F2.05](F2.05-khoi-video-ban-do-chat.md)     | Khối video, bản đồ, nút chat trong bài | Xong       |
| [F2.06](F2.06-ban-do-giao-xe-va-danh-gia.md) | Bản đồ giao xe và điểm đánh giá Google | Xong       |
| [F2.07](F2.07-agent-viet-bai.md)             | Agent viết bài                         | Xong       |
| [F2.08](F2.08-theme-dip-le.md)               | Theme dịp lễ                           | Xong       |
| [F2.09](F2.09-do-luong-naver.md)             | Đo lường và Naver                      | Xong       |
| [F2.10](F2.10-anh-song.md)                   | Ảnh sống                               | Xong       |
| [F2.11](F2.11-hero-va-dao.md)                | Hero và section đảo của trang chủ      | Xong       |
| [F2.12](F2.12-khung-4-9.md)                  | Khung 4–9 của trang chủ                | Xong       |

Kế hoạch 1 xong ngày 22/12/2026: CI của PR #8 qua, Lighthouse đủ 6 trang.

Kế hoạch 2a xong ngày 22/12/2026: CI của PR #9 qua, Lighthouse đủ 7 trang.

Kế hoạch 2b xong ngày 23/12/2026: CI của PR #11 qua, Lighthouse đủ 7 trang.

Kế hoạch 3 xong ngày 24/12/2026: CI của PR #13 qua, gồm Playwright trên stack.

Kế hoạch 4 xong ngày 24/12/2026: CI của PR #14 qua, gồm Playwright trên stack và Lighthouse có theme Giáng sinh.

Kế hoạch 6 xong ngày 24/12/2026: CI của PR #16 qua, gồm e2e đo lường và Lighthouse có mã thử.

Kế hoạch 5c xong ngày 28/12/2026: CI của PR #20 qua, gồm Playwright trên stack và Lighthouse đủ 7 trang, đủ khung 4–9.

Thiết kế của kế hoạch 5: `docs/superpowers/specs/2026-12-26-trang-chu-song-design.md`.

## Ngoài code

| Việc                                                                                                                                                                                                                                                                                                           | Trạng thái |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Người bản ngữ duyệt 4 lời chúc của theme dịp lễ ở ko, zh, ja, fr                                                                                                                                                                                                                                               | Chưa làm   |
| Chủ tiệm nhập ngày Pháo hoa mỗi năm (A2, Cài đặt, Theme dịp lễ)                                                                                                                                                                                                                                                | Chưa làm   |
| Chủ tiệm tạo tài khoản Người viết thật và thử soạn một cẩm nang                                                                                                                                                                                                                                                | Chưa làm   |
| Trước khi ra mắt, thay dữ liệu mẫu trong A2 bằng dữ liệu thật: tọa độ và địa chỉ tiệm, email (tạm: contact@motorent.com, chưa rõ ai giữ tên miền này), điểm và link đánh giá Google (đang là 4,9 và 212 đánh giá mẫu), xe mẫu 43MD1-000.01, thông số VinFast Evo và Yamaha Sirius (lấy từ báo và trang bán xe) | Chưa làm   |
| Nguồn model 3D của VinFast Evo (§9): chốt ngày 26/12, dùng ảnh sống từ ảnh thật; 3D để kế hoạch 5d                                                                                                                                                                                                             | Xong       |
| Chủ tiệm tải ảnh hero ngang và dọc (A2, Cài đặt, Trang chủ), ảnh đảo và địa danh cho từng dòng xe                                                                                                                                                                                                              | Xong       |
| Người bản ngữ đọc chữ của khung 4–9 trang chủ ở ko, zh, ja, fr (đang là bản nháp, xem [F2.12](F2.12-khung-4-9.md))                                                                                                                                                                                             | Chưa làm   |
| Người bản ngữ đọc trang Hỏi đáp, trang Liên hệ và ba cẩm nang ở ko, zh, ja, fr                                                                                                                                                                                                                                 | Chưa làm   |
| Viết và đăng trang Liên hệ ở 6 thứ tiếng (chân trang không còn địa chỉ, email và giờ mở cửa như bản cũ)                                                                                                                                                                                                        | Xong       |
| Người bản ngữ duyệt bảng thuật ngữ và từ khóa SEO (`docs/cms/bang-thuat-ngu.md`)                                                                                                                                                                                                                               | Chưa làm   |
| Bỏ basic auth của api (runbook `truoc-khi-dung-that.md` §5) để agent dùng được với production                                                                                                                                                                                                                  | Xong       |
| Trang chính sách bảo mật nói rõ bản đồ Google Maps nhúng (gửi địa chỉ IP khi tải bản đồ) và video YouTube (khi khách bấm phát)                                                                                                                                                                                 | Chưa làm   |
| Chủ tiệm tạo tài khoản GA4, Google Ads, Naver Search Advisor và nhập mã trong A2 (Cài đặt, Đo lường và tìm kiếm)                                                                                                                                                                                               | Chưa làm   |
| Chủ tiệm gửi sitemap lên Naver Search Advisor                                                                                                                                                                                                                                                                  | Chưa làm   |
| Luật sư và người bản ngữ duyệt câu chữ banner cookie và mục đo lường của trang chính sách (ko, zh, ja, fr là bản nháp)                                                                                                                                                                                         | Chưa làm   |

## Việc sau

Việc còn lại sau kế hoạch 5b và 5c:

| Việc                                                                                                                                                                                                                                                                                                                                                              | Trạng thái |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Gỡ ảnh hero thì xóa luôn file trong bucket công khai và xóa bộ nhớ đệm ảnh (hôm nay **Gỡ ảnh** chỉ bỏ ảnh khỏi trang web, xem [F2.11](F2.11-hero-va-dao.md))                                                                                                                                                                                                      | Chưa làm   |
| A2 báo ảnh bị từ chối hay kẹt khi tải, ở trang Trang chủ và mục đảo của dòng xe; A2 thu nhỏ ảnh đảo PNG nặng hơn 5 MB                                                                                                                                                                                                                                             | Chưa làm   |
| Mỗi đảo có link tới trang của dòng xe đó                                                                                                                                                                                                                                                                                                                          | Chưa làm   |
| Chữ quanh nút chat tròn ngừng xoay khi rê chuột hay focus (WCAG 2.2.2)                                                                                                                                                                                                                                                                                            | Xong       |
| Lần đầu vào trang, dấu của app chat hiện sau vòng tròn một chút (tải sprite): đo và quyết                                                                                                                                                                                                                                                                         | Chưa làm   |
| Thanh điều hướng ở header xê dịch 6 px khi font của tiệm tải xong, giá trên thẻ của hero thỉnh thoảng xê dịch 2 px cùng lúc (CLS 0,0003, đôi khi làm trượt một phép thử e2e khi máy chạy nặng); bộ đếm CLS của e2e đang bỏ qua xê dịch chỉ nằm trong header (`apps/web/e2e/support/layout-shift.ts`)                                                              | Chưa làm   |
| Ảnh xe bay từ thẻ xe sang trang của xe: đã làm thử rồi bỏ ở kế hoạch 5c ([F2.12](F2.12-khung-4-9.md)). Làm lại thì so speed index của hai bản trên CI                                                                                                                                                                                                             | Chưa làm   |
| `check:stylesheets` chưa tính ảnh hero, ảnh này tải cùng lúc với CSS của trang chủ. CSS dùng chung chỉ còn dư khoảng 46 B trước khi trang chủ hiện chậm thêm khoảng 75 ms mà script không báo. Sửa script rồi mới thêm CSS vào `base.css` hay CSS riêng của trang chủ                                                                                             | Chưa làm   |
| Khung bản đồ trống ở mạng VNPT và Viettel, vì DNS của họ không trả về địa chỉ thật của OpenStreetMap: đổi sang nhúng Google Maps (28/12/2026, xem [F2.05](F2.05-khoi-video-ban-do-chat.md))                                                                                                                                                                       | Xong       |
| Trước khi nhập mã Google Ads thật: kiểm tra CSP của web có cho đủ địa chỉ của Google Ads không (đã kiểm ngày 28/12/2026, xem [F2.09](F2.09-do-luong-naver.md))                                                                                                                                                                                                    | Xong       |
| Khung 9: dấu cộng, trừ biến mất khi máy bật chế độ tương phản cao của Windows                                                                                                                                                                                                                                                                                     | Xong       |
| Khách vuốt thật nhanh hay bấm phím End lúc mới vào trang bị nhảy qua khung 4–9 xuống thẳng chân trang                                                                                                                                                                                                                                                             | Xong       |
| Khung 6: ghi chú trong `map-view.module.css` rằng `price-receipt.module.css` có bản chép các quy tắc của nó (hai việc về ô bản đồ và vòng bút đỏ không còn vì đã bỏ cả hai)                                                                                                                                                                                       | Xong       |
| Khung 7: thẻ `figure` dùng `display: contents`, chưa kiểm trên cây accessibility của WebKit (trình đọc màn hình của Safari)                                                                                                                                                                                                                                       | Chưa làm   |
| Khung 4: trên màn hình rộng, xe ở con đường chạy khuất một nửa ngoài mép; ảnh bìa dọc làm khung xe đỗ rất cao; `fittedSize` chưa có cỡ chữ tối thiểu                                                                                                                                                                                                              | Chưa làm   |
| Khung 5: các số viết thẳng trong SVG của `guide-postcards.tsx` chuyển thành hằng số có tên                                                                                                                                                                                                                                                                        | Chưa làm   |
| api: `guideCovers` gom ảnh hai lần; cảnh báo bài không đọc được chưa ghi ngôn ngữ của bài                                                                                                                                                                                                                                                                         | Chưa làm   |
| Khung 4–9 lặp lại CSS của khối tiêu đề, của link "xem tất cả" và keyframes của con dấu: gom về một chỗ                                                                                                                                                                                                                                                            | Chưa làm   |
| `LATE_FREE_HOURS` của khung 6 chép lại ngưỡng của `lateFee` trong `packages/contracts`: dùng chung một hằng số                                                                                                                                                                                                                                                    | Chưa làm   |
| Khi có hàng trăm cẩm nang: lưu sẵn ảnh bìa lúc đăng bài, vì nay api đọc lại nội dung mọi bài để tìm ảnh bìa                                                                                                                                                                                                                                                       | Chưa làm   |
| Chụp lại hai ảnh trang chủ trong `docs/nghiem-thu/11-trang-web-a1.md` khi đã có ảnh thật của chủ tiệm                                                                                                                                                                                                                                                             | Chưa làm   |
| Phím End trên WebKit của Linux: test "a reader who jumps to the foot with the End key…" hỏng một lần trong năm lần chạy CI (run 52418440192): khách dừng ở khung 6 thay vì khung 4, không rơi xuống chân trang. Thử 80 lần trên Windows không tái hiện; nghi các khung chèn vào lúc trang còn đang trượt, chưa chứng minh. Tìm nguyên nhân trên Linux rồi mới sửa | Chưa làm   |
| Thẻ giá của hero dời 21 px ở `/en` 390 px khi font về rất chậm (2,5 giây)                                                                                                                                                                                                                                                                                         | Chưa làm   |
| Hỏi quyền cảm biến nghiêng: thử trên iPhone thật                                                                                                                                                                                                                                                                                                                  | Chưa làm   |

## Điều kiện phát hành

Phase 2 phát hành khi cả 6 kế hoạch xong và đạt các mốc ở §4.1 trên mọi loại trang công khai. Mỗi đợt phát hành có một tag: Phase 2 là `v2.0.0`.
