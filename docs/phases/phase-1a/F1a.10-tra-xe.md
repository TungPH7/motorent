# F1a.10 Trả xe

**Trạng thái:** Xong

Biên bản trả xe ghi theo đúng thứ tự Phần 3 của [mẫu hợp đồng giấy](../../hop-dong/mau-hop-dong.md):

1. Giờ trả: từ lúc giao chiếc xe đang thuê tới bây giờ.
2. Km (không nhỏ hơn lúc giao) và mức xăng.
3. Đồ trả lại. Thiếu so với lúc giao thì A2 nhắc, nhưng không tự tính tiền.
4. Tình trạng xe và ảnh trả xe.
5. Tới lấy xe: địa chỉ, quãng đường, phí theo cùng quy tắc phí giao.
6. Phí trả trễ: trễ dưới 1 giờ không tính; trễ hơn tính theo giá giờ của dòng xe đầu tiên, mỗi ngày không quá giá 1 ngày.
7. Các mục bảng phí (giá × số lượng) và hư hỏng khác.
8. Hoàn tiền thuê, chỉ khi có lý do.
9. Tổng kết.
10. Hoàn cọc và hình thức: tiền mặt ở quầy, hoặc chủ tiệm chuyển khoản.

Phí trên giấy khác niêm yết thì phải ghi lý do.

**Trừ cọc.** Mọi khoản trừ vào cọc trước, theo thứ tự:

1. tiền thuê còn thiếu của các kỳ đã bắt đầu;
2. phí trễ;
3. phí lấy xe;
4. các mục bảng phí;
5. hư hỏng khác.

Cọc không đủ thì khách trả phần còn lại, bằng tiền mặt, chuyển khoản hoặc ngoại tệ. Cọc còn thừa thì hoàn cho khách.

Mỗi khoản trừ vào cọc là một khoản thu có hình thức "Trừ vào cọc". Tiền thuê hoàn lại là một khoản thu âm, kèm lý do. Tiền cọc tách khỏi doanh thu, với 3 loại ghi nhận: nhận, trừ, hoàn.

Lưu xong thì:

- hợp đồng sang trạng thái "Đã trả";
- km của xe bằng km lúc trả;
- xe rảnh từ giờ trả thật;
- trên lịch, hợp đồng vẫn hiện tới giờ trả thật, màu nhạt.

Gửi lại cùng `requestId` thì api trả hợp đồng đã trả.

## Màn hình

| Mã           | Màn hình | Đường dẫn               |
| ------------ | -------- | ----------------------- |
| `ADM-RENT06` | Trả xe   | `/contracts/:id/return` |

Trang hợp đồng có thẻ "Biên bản trả xe" và thẻ "Tiền":

- thẻ "Tiền": đã thu, đến hạn chưa thu, các khoản thu (số âm đọc là "Trả lại"), tiền cọc đang giữ;
- danh sách hợp đồng có tab "Đã trả".

Hộp thoại thu tiền chọn được loại khoản thu, và có công tắc "Trả tiền cho khách hoặc hủy khoản ghi nhầm": khi bật, A2 lưu khoản đó thành số âm (trừ khỏi tiền đã thu) và ghi chú là lý do bắt buộc. Khoản thu đã lưu không sửa hay xóa được, nên hoàn tiền hay hủy khoản ghi nhầm đều là thêm một khoản âm. Form sửa (chỉ khi đang thuê) sửa được tiền thuê và phí giao trên giấy, lý do, tiền cọc và hình thức.

## Checklist

- [x] contracts: `settleReturn`, schema request trả xe, khoản thu âm cần lý do.
- [x] api:
  - bảng `contract_returns`, trạng thái `RETURNED`, khoản thu `LATE_FEE`, `PICKUP`, `DAMAGE`, hình thức `DEPOSIT`, cọc `DEDUCTED`, `REFUNDED`;
  - `POST /contracts/:id/return`, nhật ký `CONTRACT_RETURNED`;
  - `PATCH /contracts/:id` sửa tiền trên giấy và tiền cọc; danh sách `?status=RETURNED`.
- [x] admin: trang trả xe kèm tổng kết, thẻ tiền, thẻ biên bản trả xe, tab "Đã trả", hộp thoại thu tiền âm.
- [x] test: e2e của api (trễ 59 và 61 phút, trừ cọc, khách trả thêm, hoàn tiền thuê, kỳ 30 ngày chưa thu, sau khi đổi xe); test MSW của trang trả xe; Playwright: chủ tiệm ở khổ 1440 px trả xe trễ 3 giờ kèm mất mũ.
