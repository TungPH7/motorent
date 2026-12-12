# F1a.12 Tiền cuối ngày và cuốn hợp đồng

**Trạng thái:** Xong

## Tiền cuối ngày

Mỗi người giữ một két riêng. Két tính từ lần chốt gần nhất của người đó tới bây giờ:

- tiền mặt người đó đã thu (kể cả khoản âm khi trả lại);
- cọc nhận bằng tiền mặt;
- trừ cọc hoàn bằng tiền mặt.

Ngoại tệ đếm riêng theo từng loại tiền, kèm số VND đã tính.

Người đó đếm két, nhập số đếm được rồi bấm "Chốt tiền". Số đếm khác số dự kiến thì phải ghi lý do. A2 gửi kèm số dự kiến đang thấy. Nếu két đã đổi trong lúc đếm, api từ chối (`CASH_CHANGED`), A2 tải lại số mới và giữ số đã đếm.

Chủ tiệm bấm "Đã nhận tiền" để xác nhận từng lần chốt. Bấm lần hai không đổi gì. Lần chốt của chính chủ tiệm được xác nhận ngay. Trang cũng cho thấy tổng cọc tiệm đang giữ, tách tiền mặt và chuyển khoản.

## Cuốn hợp đồng

Chủ tiệm khai mỗi cuốn hợp đồng in sẵn số: chữ đầu (có thể bỏ trống), số đầu, số cuối. Tối đa 10.000 tờ một cuốn. Hai cuốn cùng chữ đầu không được trùng khoảng số.

Tờ viết hỏng thì hủy số, kèm lý do. Số đã hủy không dùng được cho hợp đồng nữa. A2 báo các số bị bỏ qua (xem [F1a.11](F1a.11-hom-nay-canh-bao.md)).

## Màn hình

| Mã           | Màn hình                 | Đường dẫn         |
| ------------ | ------------------------ | ----------------- |
| `ADM-CASH01` | Tiền cuối ngày           | `/cash`           |
| `ADM-SET04`  | Cuốn hợp đồng (chủ tiệm) | `/settings/books` |

## Checklist

- [x] contracts: `cashExpectation`, `closingNeedsNote`, schema lần chốt; `parsePaperNumber`, `missingPaperNumbers`, schema cuốn hợp đồng; mã lỗi `CASH_CHANGED`, `CASH_NOTE_REQUIRED`, `CONTRACT_BOOK_OVERLAP`, `PAPER_NUMBER_USED`, `PAPER_NUMBER_OUTSIDE_BOOK`, `PAPER_NUMBER_VOIDED`.
- [x] api: bảng `cash_closings`, `contract_books`, `voided_paper_numbers`; `GET /cash-closings/current`, `/deposits-held`, `GET` và `POST /cash-closings`, `POST /cash-closings/:id/confirm`; `GET` và `POST /contract-books`, `POST /contract-books/:id/voids`; nhật ký `CASH_CLOSING_SUBMITTED`, `CASH_CLOSING_CONFIRMED`, `CONTRACT_BOOK_CREATED`, `PAPER_NUMBER_VOIDED`.
- [x] admin: trang Tiền cuối ngày (két, form chốt, danh sách lần chốt), trang Cuốn hợp đồng, mục "Tiền cuối ngày" trên menu, liên kết trong Cài đặt.
- [x] test: e2e của api (két theo người, ngoại tệ, gửi lại cùng `requestId`, két đổi khi đang đếm, trùng khoảng số, số đã hủy); test MSW cả hai trang; Playwright: nhân viên chốt thiếu 10.000 đ trên điện thoại, chủ tiệm thấy trên Hôm nay rồi xác nhận.
