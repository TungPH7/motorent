# Phase 2: Trang web đầy đủ và CMS

**Mục tiêu.** Chủ tiệm và người viết tự soạn nội dung cho web ở 6 thứ tiếng, không nhờ người làm phần mềm; web có cẩm nang, các trang nội dung, theme dịp lễ, trang chủ 3D và đo lường (§6.10 của tài liệu thiết kế).

## Kế hoạch

Mỗi kế hoạch cho ra phần mềm chạy được. Kế hoạch sau chỉ viết khi kế hoạch trước đã xong. Thứ tự đã chốt với chủ dự án ngày 21/12/2026.

| #   | Kế hoạch                                                                                | Kết quả dùng được                                                                            | Trạng thái |
| --- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ---------- |
| 1   | [CMS lõi và cẩm nang trên A1](../../superpowers/plans/2026-12-21-phase-2-01-cms-loi.md) | Soạn, xem thử, đăng, phiên bản, nhãn bản dịch cũ; vai trò Người viết; cẩm nang trên A1       | Đang làm   |
| 2   | Các trang nội dung                                                                      | Hỏi đáp, giới thiệu, liên hệ, điều khoản, mô tả dòng xe từ CMS; khối video, bản đồ, nút chat | Chưa làm   |
| 3   | Agent viết bài                                                                          | Token riêng thu hồi được cho tài khoản Người viết; subagent viết 6 thứ tiếng                 | Chưa làm   |
| 4   | Theme dịp lễ                                                                            | 4 theme tự bật/tắt theo ngày, cài trong A2, áp cho A1 và A2                                  | Chưa làm   |
| 5   | Trang chủ 3D                                                                            | Storyboard 9 khung; chờ chốt nguồn model VinFast Evo (§9)                                    | Chưa làm   |
| 6   | Đo lường và Naver                                                                       | GA4, Google Ads, banner cookie, Naver Search Advisor; làm gần ngày ra mắt                    | Chưa làm   |

## Tính năng

| Mã                         | Tính năng                 | Trạng thái |
| -------------------------- | ------------------------- | ---------- |
| [F2.01](F2.01-cms.md)      | CMS và vai trò Người viết | Xong       |
| [F2.02](F2.02-cam-nang.md) | Cẩm nang trên A1          | Đang làm   |

Kế hoạch 1 chuyển sang "Xong" khi CI của PR qua Lighthouse và mục CI của F2.02 được đánh dấu.

Các tính năng của kế hoạch 2 đến 6 sẽ thêm vào bảng này khi kế hoạch của chúng được viết.

## Ngoài code

| Việc                                                            | Trạng thái |
| --------------------------------------------------------------- | ---------- |
| Chủ tiệm tạo tài khoản Người viết thật và thử soạn một cẩm nang | Chưa làm   |
| Nguồn model 3D của VinFast Evo (§9)                             | Chưa làm   |

## Điều kiện phát hành

Phase 2 phát hành khi cả 6 kế hoạch xong và đạt các mốc ở §4.1 trên mọi loại trang công khai. Mỗi đợt phát hành có một tag: Phase 2 là `v2.0.0`.
