# Phase 1b: A1 công khai, bản gọn

**Mục tiêu.** Khách nước ngoài tìm thấy tiệm trên web, xem xe nào còn hôm nay, giá bao nhiêu, rồi bấm chat với tiệm ở app quen thuộc. Web không nhận đặt xe (§6.10 của tài liệu thiết kế).

## Kế hoạch

Mỗi kế hoạch cho ra phần mềm chạy được. Kế hoạch sau chỉ viết khi kế hoạch trước đã xong.

| #   | Kế hoạch                                                                                                          | Kết quả dùng được                                                                                    | Trạng thái |
| --- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------- |
| 1   | [API công khai, kênh chat, tỷ giá, xin đánh giá](../../superpowers/plans/2026-12-13-phase-1b-01-api-cong-khai.md) | A3 trả dữ liệu cho A1; chủ tiệm cài kênh chat; nhân viên xin khách đánh giá khi trả xe               | Xong       |
| 2   | [Nền móng A1](../../superpowers/plans/2026-12-13-phase-1b-02-nen-mong-a1.md)                                      | Next.js 6 thứ tiếng, sáng/tối không chớp, font, khung trang, nút chat nổi, image Docker              | Xong       |
| 3   | [Các trang, SEO và Lighthouse](../../superpowers/plans/2026-12-13-phase-1b-03-cac-trang-seo.md)                   | Trang chủ ảnh tĩnh, danh sách xe, chi tiết dòng xe, bảng giá, chính sách bảo mật, SEO, Lighthouse CI | Xong       |

## Tính năng

| Mã                                     | Tính năng                      | Trạng thái |
| -------------------------------------- | ------------------------------ | ---------- |
| [F1b.01](F1b.01-api-cong-khai.md)      | API công khai cho A1 và tỷ giá | Xong       |
| [F1b.02](F1b.02-kenh-chat-danh-gia.md) | Kênh chat và xin đánh giá      | Xong       |
| [F1b.03](F1b.03-nen-mong-a1.md)        | Nền móng A1                    | Xong       |
| [F1b.04](F1b.04-trang-seo.md)          | Các trang, SEO và Lighthouse   | Xong       |

## Ngoài code

| Việc                                                 | Trạng thái |
| ---------------------------------------------------- | ---------- |
| In cuốn hợp đồng sau khi luật sư rà mẫu              | Chưa làm   |
| Hồ sơ Google Business Profile của tiệm (khuyến nghị) | Chưa làm   |
| Lấy link đánh giá Google của tiệm và nhập vào A2     | Chưa làm   |
| Luật sư xem câu chữ trang chính sách bảo mật         | Chưa làm   |
| Ngày ra mắt: Search Console, Bing, IndexNow, PSI     | Chưa làm   |

## Điều kiện ra mắt

Đã chốt ở §6.10 của tài liệu thiết kế.

- [ ] Đã chốt tên, logo và tên miền chính thức.
- [ ] Các trang của A1 đạt mốc ở §4.1 (Lighthouse, độ mượt khi cuộn, 10/10 mục SEO).
- [ ] Các điểm pháp lý còn lại ở §9 đã xác minh, nhất là câu chữ về bằng lái trên web.
