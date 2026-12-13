# F1b.02 Kênh chat và xin đánh giá

**Trạng thái:** Xong

## Kênh chat (`ADM-SET05`, chỉ chủ tiệm)

Trang "Kênh chat và đánh giá" mở từ Cài đặt. Mỗi app có một công tắc và một ô số hoặc ID, kèm gợi ý định dạng:

| App       | Nhập                                    |
| --------- | --------------------------------------- |
| WhatsApp  | Số quốc tế, A2 chỉ giữ chữ số           |
| Messenger | Tên trang Facebook (phần sau `m.me/`)   |
| KakaoTalk | Link `https://open.kakao.com/…`         |
| LINE      | ID của tài khoản chính thức (`@` tùy ý) |
| WeChat    | WeChat ID, kèm ảnh mã QR                |
| Zalo      | Số điện thoại dùng Zalo                 |

- App đang bật thì phải có số hoặc ID đúng định dạng; app tắt thì để trống được.
- Mã QR WeChat chụp hoặc chọn như mọi ảnh, nằm ở bucket công khai. Mã mới thay mã cũ.
- Web luôn hiện WhatsApp, cộng một app theo ngôn ngữ của trang theo bảng ở §6.6.4. Đổi app theo từng ngôn ngữ là việc của Phase 2.
- Route: `PUT /api/v1/settings/chat`; `GET /api/v1/settings` trả cả kênh chat. `PUT /settings` giữ nguyên.

## Xin đánh giá qua WhatsApp (§6.3.3, mục 7)

- Trên hợp đồng đã trả xe, khi tiệm đã nhập link đánh giá Google, có nút "Xin đánh giá qua WhatsApp".
- Nút mở WhatsApp của khách ở tab mới, với lời nhờ đánh giá soạn sẵn có tên khách, tên tiệm và link.
- Lời nhắn viết theo quốc tịch của khách: Hàn, Nhật, Trung, Pháp, Việt; các nước khác và khách không rõ quốc tịch nhận tiếng Anh.
- Nút không ghi gì vào A3.

## Checklist

- [x] contracts: app chat, app mặc định theo ngôn ngữ, chuẩn hóa số và ID, link mở chat, lời xin đánh giá 6 thứ tiếng
- [x] api: kênh chat và link đánh giá trong cài đặt tiệm; ảnh `SHOP/WECHAT_QR` ở bucket công khai, chỉ chủ tiệm tải lên
- [x] admin: trang Kênh chat và đánh giá; nút xin đánh giá trên hợp đồng đã trả
- [x] test: unit, e2e của api, component test của admin, Playwright trên stack Docker
