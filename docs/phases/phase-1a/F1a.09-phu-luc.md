# F1a.09 Phụ lục: gia hạn và đổi xe

**Trạng thái:** Xong

Hợp đồng đang thuê có thể thêm phụ lục, ghi như Phần 5 của [mẫu hợp đồng giấy](../../hop-dong/mau-hop-dong.md). Hợp đồng đã trả thì không thêm phụ lục được nữa (`409 CONTRACT_NOT_ACTIVE`).

**Gia hạn**

- Giờ trả mới phải sau giờ trả hiện tại.
- Giá niêm yết thêm = giá của cả hợp đồng tính lại tới giờ trả mới, trừ giá niêm yết cũ. Giá lấy theo dòng xe đầu tiên của hợp đồng, kể cả khi đã đổi xe.
- Tiền thêm trên giấy khác niêm yết thì phải ghi lý do. Dòng giảm giá hoặc phụ thu gắn với phụ lục đó.
- "Thu ngay" mặc định là tiền thuê tới hết kỳ 30 ngày đang chạy, trừ số đã thu.
- Trước khi lưu, A2 kiểm lịch xe từ giờ trả cũ tới giờ trả mới. Trùng với đơn giữ hay hợp đồng khác thì hiện cảnh báo, nút "Vẫn gia hạn".
- Ảnh tin nhắn với khách (không bắt buộc) chụp ở thẻ phụ lục.

**Đổi xe**

- Xe mới là một xe đang dùng, khác xe khách đang giữ.
- Giờ đổi: từ lúc giao chiếc xe đang thuê tới bây giờ (sai giờ máy tối đa 5 phút).
- Ghi km và mức xăng của cả hai xe. Km xe cũ không nhỏ hơn lúc giao.
- Lý do bắt buộc. "Đưa xe cũ vào bảo dưỡng" mặc định bật.
- Người lái thiếu bằng cho dòng xe mới thì cần cam kết, như lúc giao xe.
- Tiền không đổi. Xe cũ rảnh từ giờ đổi; xe mới bận từ giờ đổi tới giờ trả.
- Ảnh hai xe: 4 góc và đồng hồ km của mỗi xe là bắt buộc.

Cả hai phụ lục đều có `requestId`: gửi lại sau khi mất mạng thì api trả phụ lục đã lưu, không tạo bản thứ hai.

Lịch xe và kiểm lịch đọc hợp đồng theo từng đoạn: mỗi chiếc xe của hợp đồng là một đoạn, mỗi đoạn một thanh trên lịch.

## Màn hình

| Mã           | Màn hình | Đường dẫn               |
| ------------ | -------- | ----------------------- |
| `ADM-RENT04` | Gia hạn  | `/contracts/:id/extend` |
| `ADM-RENT05` | Đổi xe   | `/contracts/:id/swap`   |

Trang hợp đồng (`ADM-RENT02`) có thẻ "Phụ lục": các phụ lục theo thứ tự lập, kèm ảnh.

## Checklist

- [x] contracts: `extensionQuote`, `rentDueVnd`, `contractSegments`, schema request của gia hạn và đổi xe, mã lỗi mới.
- [x] api:
  - bảng `contract_extensions`, `vehicle_swaps`, cột `priced_model_id` của hợp đồng;
  - `POST /contracts/:id/extensions`, `POST /contracts/:id/swaps`, nhật ký `CONTRACT_EXTENDED`, `VEHICLE_SWAPPED`;
  - kiểm lịch theo đoạn; `/holds/check` nhận `contractId`.
- [x] admin: trang gia hạn, trang đổi xe, thẻ phụ lục, lịch theo đoạn.
- [x] test: e2e của api; test MSW của hai trang; Playwright: nhân viên ở khổ 375 px gia hạn, đổi xe, gửi ảnh hai xe, lịch có hai thanh.
