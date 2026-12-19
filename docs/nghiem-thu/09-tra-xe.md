# 09. Trả xe

- **Vai:** chủ tiệm (máy tính); nhân viên làm được y hệt.
- **Tính năng:** [F1a.10 Trả xe](../phases/phase-1a/F1a.10-tra-xe.md), [F1b.02 Xin đánh giá](../phases/phase-1b/F1b.02-kenh-chat-danh-gia.md).
- **Cần có trước:** [06](06-hop-dong-anh.md), phần C (hợp đồng T004 của David, giờ trả dự kiến là H hôm nay).

**Mục đích.** David trả xe trễ 3 giờ và làm mất 1 mũ bảo hiểm. A2 tính phí trễ, trừ các khoản vào tiền cọc, rồi hoàn phần cọc còn lại. Sau đó tiệm nhờ David đánh giá trên Google qua WhatsApp.

## Quy tắc cần nhớ

- **Phí trả trễ:** trễ dưới 1 giờ không tính. Trễ hơn thì mỗi giờ bắt đầu tính một giá giờ (Lead: 30.000 đ), mỗi ngày trễ không quá giá 1 ngày. Trễ 3 giờ 5 phút tính 4 giờ.
- **Trừ cọc** theo thứ tự:
  1. tiền thuê còn thiếu;
  2. phí trễ;
  3. phí tới lấy xe;
  4. các mục bảng phí;
  5. hư hỏng khác.
- Cọc không đủ thì khách trả thêm phần còn lại. Cọc còn thừa thì hoàn cho khách.

## Các bước

1. Ở **Hôm nay**, mục **Trả trễ**, bấm **Trả xe** ở dòng David Brown. Hoặc mở hợp đồng T004 rồi bấm **Trả xe**.
2. **Giờ trả**: hôm nay lúc **H + 3 giờ** (ví dụ H = 13:00 thì gõ 16:00). Ghi đúng giờ trên tờ biên bản, không nhất thiết là giờ bấm.
3. **Số km lúc trả**: `8400`. Mức xăng để đầy.
4. **Đồ trả lại**: **Số mũ bảo hiểm** `0`. A2 nhắc "Thiếu 1 mũ. Thêm khoản ở bảng phí nếu tính tiền."
5. **Tình trạng xe**: chụp 4 góc xe và đồng hồ km.
6. **Phí trả trễ**: A2 tính sẵn "Phí trả trễ niêm yết: 90.000 đ", "Trễ 3 giờ".

![Trang trả xe: giờ trả, km, đồ trả lại thiếu 1 mũ, ảnh, phí trễ 90.000 đ](anh/09-01-tra-xe-tre.webp)

7. **Bảng phí và hư hỏng**: bấm **Thêm mục bảng phí**, chọn **Mất mũ bảo hiểm**, số lượng 1.
8. Xem **Tổng kết**. **Hình thức hoàn cọc**: Tiền mặt ở quầy.
9. Bấm **Lưu biên bản trả xe**.

![Bảng phí có mất mũ; Tổng kết: trừ vào cọc 190.000 đ, hoàn cọc 1.810.000 đ](anh/09-02-tra-xe-tong-ket.webp)

10. A2 mở lại trang hợp đồng, ghi "Đã trả". Phần **Biên bản trả xe** có nút **Xin đánh giá qua WhatsApp**. Bấm thử: WhatsApp mở chat với số của David, tin nhắn soạn sẵn bằng tiếng của khách, kèm link đánh giá Google của tiệm. Đừng bấm gửi, vì số này là giả.

![Hợp đồng đã trả: biên bản trả xe, hoàn cọc và nút xin đánh giá](anh/09-03-da-tra-xe.webp)

## Kết quả mong đợi

- [ ] Phí trả trễ niêm yết **90.000 đ**, "Trễ 3 giờ" (3 × 30.000 đ).
- [ ] Sửa giờ trả thành H + 0:59 thì phí trễ về 0 đ (dưới 1 giờ không tính). Sửa lại H + 3:00 trước khi lưu.
- [ ] Gõ km lúc trả nhỏ hơn lúc giao (8.100) thì A2 báo lỗi.
- [ ] **Tổng kết**: Tổng phải thu 190.000 đ; Trừ vào cọc 190.000 đ; Hoàn cọc 1.810.000 đ; Tổng khách nhận lại 1.810.000 đ.
- [ ] Sau khi lưu, phần **Tiền** của hợp đồng có:
  - Phí trả trễ · Trừ vào cọc: 90.000 đ;
  - Hư hỏng, mất mát · Trừ vào cọc: 100.000 đ;
  - Tiền cọc: Nhận cọc 2.000.000 đ, Trừ vào cọc 190.000 đ, Hoàn cọc 1.810.000 đ.
- [ ] Biên bản trả xe ghi "Hoàn cọc 1.810.000 đ · Tiền mặt ở quầy".
- [ ] Có nút **Xin đánh giá qua WhatsApp** (vì đã có link đánh giá ở [kịch bản 02](02-cai-dat-tiem.md)).
- [ ] **Hợp đồng**, tab **Đã trả**: có David Brown.
- [ ] **Lịch xe**: thanh của David vẫn hiện tới giờ trả thật, màu nhạt.
- [ ] **Xe**: 43B1-555.66 ghi 8.400 km.
- [ ] Hôm nay không còn David trong mục **Trả trễ**.

## Thử thêm (không bắt buộc)

Ba việc dưới đây làm chung trong **một lần trả xe của Chloe** (hợp đồng T002), vì mỗi hợp đồng chỉ trả xe được một lần. Làm **sau khi xong cả 11 kịch bản**: trả xe Chloe sớm thì số liệu ở [kịch bản 10](10-doanh-thu-tra-cuu-nhat-ky.md) và [kịch bản 11](11-trang-web-a1.md) sẽ khác tài liệu.

Mở hợp đồng T002, bấm **Trả xe**, để nguyên **Giờ trả** là bây giờ. Sau đó thử lần lượt:

1. **Khách không đặt cọc mà bị tính phí.** Ở thẻ **Bảng phí và hư hỏng**, bấm **Thêm mục bảng phí**, chọn **Mất áo mưa** (50.000 đ).
   - [ ] Thẻ **Tổng kết** hiện "Khách trả thêm: 50.000 đ". Chloe không đặt cọc nên không có gì để trừ: khách trả tiền này ngay.
   - [ ] Ngay dưới đó có ô **Hình thức** để chọn khách trả bằng tiền mặt, chuyển khoản hay ngoại tệ.
2. **Trả lại khách một phần tiền thuê.** Dùng khi khách trả xe sớm và chủ tiệm đồng ý trả lại tiền. Bật **Hoàn tiền thuê cho khách**, gõ **Số tiền hoàn** là 50.000.
   - [ ] Để trống **Lý do hoàn** thì A2 không cho lưu. Gõ lý do, ví dụ "Khách trả xe sớm".
   - [ ] Thẻ **Tổng kết** hiện "Tổng khách nhận lại: 50.000 đ".
3. **Nhân viên tới chỗ khách lấy xe.** Bật **Tới lấy xe**, gõ **Địa chỉ lấy xe**, rồi gõ **Quãng đường** là 5 km.
   - [ ] A2 hiện "Phí lấy xe niêm yết: 45.000 đ". Cách tính giống phí giao xe: 2 km đầu miễn phí, mỗi km sau 15.000 đ, nên 3 km × 15.000 đ.
   - [ ] "Khách trả thêm" tăng thành 95.000 đ (50.000 đ mất áo mưa + 45.000 đ phí lấy xe).

Bấm **Lưu biên bản trả xe**.
