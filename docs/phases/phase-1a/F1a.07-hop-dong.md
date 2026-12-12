# F1a.07 Hợp đồng

**Trạng thái:** Xong

Khách ký hợp đồng giấy ở tiệm, rồi nhân viên nhập lại vào A2 theo đúng thứ tự trên tờ giấy. Bản nháp tờ giấy ở `docs/hop-dong/mau-hop-dong.md` (chờ luật sư). Hợp đồng lập từ một đơn giữ, hoặc lập thẳng khi khách đến không báo trước.

A2 tự điền:

- giá niêm yết theo số ngày;
- phí giao theo quãng đường;
- tiền cọc của dòng xe;
- số km hiện tại của xe.

Tiền thuê ghi trên giấy khác giá niêm yết thì nhân viên phải ghi lý do, và A2 lưu phần chênh thành dòng giảm giá hay phụ thu. Tiền cọc được giữ riêng, không tính vào doanh thu. Người lái không đủ bằng cho dòng xe thì khách phải ký cam kết, và hợp đồng mang nhãn "Người lái không đủ bằng".

Sau khi giao xe vẫn ghi thêm được khoản thu, chẳng hạn kỳ 30 ngày tiếp theo. Chỗ nhập sai sửa được: số hợp đồng, người lái, đồ giao kèm, km, mức xăng, ghi chú. Mỗi lần sửa đều vào nhật ký. Giờ thuê, xe và tiền thì không sửa ở đây: những thay đổi đó là phụ lục (kế hoạch 5).

Hợp đồng chiếm lịch của xe. Đơn giữ đã thành hợp đồng không còn trong tab "Đang giữ". Trên lịch, hợp đồng là thanh đặc, đơn giữ là thanh viền. Hợp đồng quá giờ trả kéo dài tới hiện tại, có biểu tượng đồng hồ và chữ ẩn cho trình đọc màn hình.

## Màn hình

| Mã           | Màn hình                                                                             |
| ------------ | ------------------------------------------------------------------------------------ |
| `ADM-RENT01` | Hợp đồng đang thuê, lọc theo khách; nhãn thiếu ảnh, quá giờ, người lái không đủ bằng |
| `ADM-RENT02` | Trang hợp đồng: thông tin, ảnh bắt buộc, tiền và khoản thu, biên bản giao xe, sửa    |
| `ADM-RENT03` | Lập hợp đồng theo thứ tự tờ giấy                                                     |

Chủ tiệm và nhân viên đều dùng được. Trên điện thoại, "Hợp đồng" nằm trong "Thêm". Trang khách có số lần thuê và liên kết tới các hợp đồng của khách.

## Checklist

- [x] contracts:
  - schema hợp đồng, khoản thu, cọc, dòng giảm giá và phụ thu;
  - `licenseCovers`, `firstPeriodRentVnd` (kỳ 30 ngày), `priceAdjustments`, `contractIsOverdue`;
  - lịch có mục `CONTRACT`.
- [x] api:
  - `/contracts`: danh sách, xem, tạo, sửa;
  - `POST /contracts/:id/payments`.
- [x] api, khi tạo hợp đồng:
  - khóa bản ghi của xe và đơn giữ;
  - kiểm tra trùng lịch với hợp đồng, đơn giữ và bảo dưỡng;
  - khoản thu không vượt số trên giấy;
  - chuyển đơn giữ thành hợp đồng và cập nhật km của xe;
  - ghi nhật ký.
- [x] admin:
  - form lập hợp đồng (giấy tờ, người lái, lý do, cam kết, thanh trượt xăng);
  - trang hợp đồng, hộp thoại thu tiền, form sửa chỗ nhập sai;
  - hợp đồng trên lịch;
  - số lần thuê trên trang khách.
- [x] test:
  - unit và e2e của api;
  - component test của admin;
  - Playwright trên stack Docker: nhân viên ở khổ 375 px lập hợp đồng từ đơn giữ và thấy thanh hợp đồng trên lịch.
