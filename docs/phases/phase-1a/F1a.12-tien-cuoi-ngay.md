# F1a.12 Tiền cuối ngày và cuốn hợp đồng

**Trạng thái:** Xong

## Tiền cuối ngày

Mỗi người giữ một két riêng. Két tính từ lần chốt gần nhất của người đó tới bây giờ:

- tiền mặt người đó đã thu (kể cả khoản âm khi trả lại);
- cọc nhận bằng tiền mặt;
- trừ cọc hoàn bằng tiền mặt.

Ngoại tệ đếm riêng theo từng loại tiền, kèm số VND đã tính. Khi khách trả bằng ngoại tệ cho nhiều khoản cùng lúc (phí giao và tiền thuê, các khoản lúc trả xe), mỗi dòng thu mang phần ngoại tệ của nó, chia theo số VND tới từng cent. Nhờ vậy két không đòi thêm VND cho các dòng đó.

Tiền chủ tiệm đưa cho người đó trong kỳ (để hoàn cọc hay thối tiền) ghi ở ô "Tiền nhận từ chủ tiệm". Két phải có số dự kiến cộng khoản này. Ví dụ: cọc nhận hôm trước đã nộp ở lần chốt trước, hôm nay hoàn cọc bằng tiền mặt nên số dự kiến âm. Chủ tiệm đưa 2.000.000 đ, nên két phải có số dự kiến cộng 2.000.000 đ.

Người đó đếm két, nhập số đếm được rồi bấm "Chốt tiền". Số đếm khác số két phải có thì phải ghi lý do. A2 gửi kèm số dự kiến đang thấy. Nếu két đã đổi trong lúc đếm, api từ chối (`CASH_CHANGED`), A2 tải lại số mới và giữ số đã đếm.

Chủ tiệm bấm "Đã nhận tiền" để xác nhận từng lần chốt. Mỗi lần chốt cho thấy số dự kiến, tiền nhận từ chủ tiệm, số đếm, số lệch và ngoại tệ phải có trong phong bì. Bấm lần hai không đổi gì. Lần chốt của chính chủ tiệm được xác nhận ngay.

Chủ tiệm mở được két của người khác ("Két của") và chốt hộ, khi người đó không tự chốt được (đã nghỉ, đi vắng). Lần chốt hộ được xác nhận ngay và ghi rõ ai đã đếm. Trang cũng cho thấy tổng cọc tiệm đang giữ, tách tiền mặt và chuyển khoản.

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
- [x] api: bảng `cash_closings` (có tiền nhận từ chủ tiệm và người đếm), `contract_books`, `voided_paper_numbers`; `GET /cash-closings/current`, `/deposits-held`, `GET` và `POST /cash-closings`, `POST /cash-closings/:id/confirm`; `GET` và `POST /contract-books`, `POST /contract-books/:id/voids`; nhật ký `CASH_CLOSING_SUBMITTED`, `CASH_CLOSING_CONFIRMED`, `CONTRACT_BOOK_CREATED`, `PAPER_NUMBER_VOIDED`.
- [x] admin: trang Tiền cuối ngày (két, form chốt, danh sách lần chốt), trang Cuốn hợp đồng, mục "Tiền cuối ngày" trên menu, liên kết trong Cài đặt.
- [x] test: e2e của api (két theo người, ngoại tệ, gửi lại cùng `requestId`, két đổi khi đang đếm, trùng khoảng số, số đã hủy); test MSW cả hai trang; Playwright: nhân viên chốt thiếu 10.000 đ trên điện thoại, chủ tiệm thấy trên Hôm nay rồi xác nhận. Sau review: e2e hoàn cọc bằng tiền chủ tiệm đưa, ngoại tệ trả nhiều khoản lúc trả xe và lúc lập hợp đồng, chủ tiệm chốt hộ.
- [x] kế hoạch 7: mỗi khoản tiền mặt ghi lần chốt đã lấy nó, nên khoản lưu muộn vào lần chốt sau; không chốt được két rỗng (xem [F1a.15](F1a.15-hoan-thien.md)).
