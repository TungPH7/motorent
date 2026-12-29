# Các trang còn lại của web: thiết kế

Ngày 29/12/2026. Tài liệu này thay phần tương ứng của `2026-12-11-motorent-design.md`: §6.3.1 (dữ liệu của xe), §6.4 (trạng thái xe trên web), §6.5 (cẩm nang), §6.6.1 (các trang) và §6.6.6 (JSON-LD). Các mục khác vẫn giữ.

**Ai đã quyết gì.** Chủ dự án chọn và duyệt các bản vẽ ngày 29/12/2026. Claude viết tài liệu này và duyệt phần kỹ thuật theo ủy quyền ngày 24/12. Bản vẽ là nguồn: canvas "Motorent" trên Claude Design. Web phải giống bản vẽ, so từng khung.

| Trang       | Bản vẽ đã duyệt                      | Trang của canvas                    |
| ----------- | ------------------------------------ | ----------------------------------- |
| Bikes       | Áp phích có miếng sơn cho từng chiếc | Danh sách xe · nhiều chiếc một dòng |
| Chi tiết xe | Bảng màu sơn của hãng (hướng A)      | Chi tiết xe · đã chọn A             |
| Prices      | Cột giá cây xăng (hướng A)           | Prices · đã chọn A                  |
| Guides      | Tờ báo của tiệm                      | Guides · tờ báo của tiệm            |
| FAQ         | Hộp thư bạn đọc                      | FAQ · hộp thư bạn đọc               |

## 1. Mục đích

- Trang không còn đơn điệu và không giống các web khác.
- Web nói đúng nghiệp vụ: một dòng xe có nhiều chiếc, mỗi chiếc có màu, năm sản xuất, biển số và lịch riêng.
- Cẩm nang là blog để kéo khách từ Google: phải đạt các thực hành tốt của trang blog và trang hỏi đáp.

**Thất bại nếu:** khách chọn chiếc đỏ mà web hiện ảnh chiếc trắng, hay báo còn xe trong khi chiếc khách chọn đang cho thuê; bài viết khó đọc vì trang trí; Lighthouse tụt dưới mốc §4.1.

## 2. Dữ liệu từng chiếc xe

| Dữ liệu             | Quy tắc                                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Màu của xe          | Chọn trong danh sách cố định, không gõ tự do nữa. Web dịch tên màu ra 6 thứ tiếng                                                           |
| Danh sách màu       | Đỏ, trắng, đen, xám, bạc, xanh dương, xanh xám, xanh lá, vàng, cam, nâu, hồng, kem                                                          |
| Năm sản xuất        | Từ 1990 tới năm sau của năm hiện tại. Bỏ trống được; trống thì web không ghi năm                                                            |
| Ảnh theo màu        | Mỗi ảnh của dòng xe gắn được với một màu. Ảnh không gắn màu dùng chung cho mọi màu                                                          |
| Biển số trên web    | Hiện đầy đủ (chủ dự án quyết ngày 29/12). Nghị định 356/2025 coi biển số là dữ liệu cá nhân, nên việc này nằm trong danh sách luật sư duyệt |
| Lịch của từng chiếc | Web nói từng chiếc còn hôm nay, có lại ngày nào, hay đang bảo dưỡng, theo cùng quy tắc của §6.4                                             |

API công khai trả thêm `units` cho mỗi dòng xe: màu, năm, biển số, trạng thái. Không trả mã nội bộ, số km, ngày mua. Thứ tự: xe còn hôm nay, rồi xe về sớm nhất, rồi xe quá hẹn trả, rồi xe bảo dưỡng.

Dòng xe chỉ coi là "đang thuê" khi mọi chiếc dùng được đều đang thuê. Danh sách ghi "3 trong 4 xe còn hôm nay".

## 3. Cẩm nang

- **Bốn chủ đề cố định:** Cung đường, Luật và giấy tờ, Kinh nghiệm thuê xe, Ăn chơi Đà Nẵng. Mỗi cẩm nang thuộc một chủ đề; chưa chọn chủ đề thì A2 không cho đăng.
- **Trang chủ đề** có địa chỉ riêng, `/guides/topics/road-trips`, có lời giới thiệu riêng. Chủ đề chưa có bài thì không có trang và không hiện trên web.
- **Tác giả là người thật,** nhập trong A2 cho từng bài. Tên không viết trong code vì repo công khai.
- **Trang đọc:** dòng 50–75 ký tự, mục lục theo tiêu đề cấp 2, tên tác giả, ngày cập nhật, số phút đọc, bài cùng chủ đề, đường dẫn Home / Travel guides / chủ đề.
- **Phân trang bằng địa chỉ thật** (`/guides/page/2`), không cuộn vô tận. Mỗi trang có canonical của chính nó.
- **JSON-LD `BlogPosting`:** tiêu đề, mô tả, ảnh, tác giả, `datePublished`, `dateModified`, nhà xuất bản. Hai ngày phải khớp với ngày hiện trên trang.
- **Ai đổi chủ đề và tác giả:** người có quyền đăng bài, vì thay đổi hiện lên web ngay.

## 4. Hỏi đáp

- Câu hỏi chia nhóm: trước khi thuê, nhận xe, trên đường, trả xe. Trong CMS, tiêu đề cấp 2 có tiêu đề cấp 3 bên trong là một nhóm, mỗi tiêu đề cấp 3 là một câu hỏi. Tiêu đề cấp 2 không có cấp 3 vẫn là một câu hỏi, như bài đang chạy.
- Tới 10 câu thì mở sẵn hết. Nhiều hơn thì mỗi câu là một phong bì đóng, câu đầu mở sẵn.
- Giữ JSON-LD `FAQPage`. Google đã bỏ kết quả FAQ mở rộng từ 07/05/2026, nhưng đánh dấu vẫn hợp lệ và máy khác vẫn đọc.
- Cuối trang có tờ giấy để khách viết câu hỏi và gửi qua WhatsApp. Web không lưu câu hỏi.

## 5. Quy tắc chung

- Giữ mọi mốc Lighthouse của §4.1. Trang chạy được khi không có JavaScript, trừ phần chọn.
- Chữ đạt tương phản 4,5:1 ở cả hai chế độ. Vùng bấm từ 44 px. Tôn trọng giảm chuyển động.
- Token của mỗi trang nằm trong CSS Module của trang đó, không vào `tokens.css`.
- Không bịa số liệu. Ô nào trống trong A2 thì web bỏ dòng đó.
- Trên canvas có dữ liệu ví dụ (bốn chiếc Evo, 13 câu hỏi); web chỉ hiện dữ liệu thật trong A2.

## 6. Chia kế hoạch

| Kế hoạch | Nội dung                                                             |
| -------- | -------------------------------------------------------------------- |
| 8        | Dữ liệu: màu, năm, ảnh theo màu, `units`, chủ đề và tác giả cẩm nang |
| 9        | Bikes có miếng sơn, trang chi tiết xe                                |
| 10       | Prices                                                               |
| 11       | Guides và FAQ                                                        |

Kế hoạch 8 làm trước. Kế hoạch 9, 10, 11 không phụ thuộc nhau nên làm song song được, mỗi kế hoạch một worktree.
