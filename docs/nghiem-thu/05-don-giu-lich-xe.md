# 05. Đơn giữ và lịch xe

- **Vai:** chủ tiệm (máy tính); nhân viên làm được y hệt.
- **Tính năng:** [F1a.06 Đơn giữ và lịch xe](../phases/phase-1a/F1a.06-don-giu-lich-xe.md).
- **Cần có trước:** [03](03-xe-va-gia.md), [04](04-khach-hang.md).

**Mục đích.** Khách hỏi xe qua tin nhắn, tiệm giữ xe cho khách. Kiểm tra:

- giá xem trước;
- phí giao xe;
- cảnh báo khi hai khách trùng một xe;
- lịch xe theo tuần;
- hủy đơn giữ kèm lý do.

Web không nhận đặt xe. Đơn giữ do tiệm tạo trong A2.

## Các bước

### 1. Giữ xe cho Anna, giao tới khách sạn

1. Bấm **Đơn giữ** ở thanh bên trái (biểu tượng sổ có cây bút), rồi **Giữ xe**.

   ![Trang Đơn giữ khi chưa có đơn nào](anh/05-01-don-giu-trong.webp)

2. Ở ô **Tìm khách**, gõ `Anna`, bấm dòng **Anna Weber** hiện ra.

   ![Tìm thấy Anna Weber](anh/05-02-tim-khach.webp)

3. **Xe**: chọn `43B1-123.45 · Honda Lead 125`.
4. **Giờ nhận**: ngày mai 09:00. **Giờ trả**: 4 ngày nữa 09:00 (tức 3 ngày thuê).
5. Bật **Giao tận nơi**, điền **Địa chỉ giao** `Khách sạn Biển Xanh, Sơn Trà, Đà Nẵng`, bấm **Tính quãng đường**.
   - Production chưa có khóa Google Routes, nên A2 báo "Chưa tính được quãng đường. Hãy nhập số km." Đây là hành vi đúng.
   - Gõ **Quãng đường** `3,4` (km).
6. Xem **Giá xem trước**, rồi bấm **Giữ xe**.

![Form giữ xe cho Anna: xe, giờ, giao tận nơi 3,4 km, giá xem trước](anh/05-03-giu-xe-anna.webp)

![Danh sách Đơn giữ có Anna](anh/05-04-da-giu-anna.webp)

### 2. Ben hỏi cùng chiếc xe: cảnh báo trùng lịch

1. Bấm **Giữ xe** lần nữa. Lần này khách chưa có trong A2: bấm **Khách mới**, gõ họ tên `Ben Carter`, số `+44 7700 900102`, bấm **Lưu khách**.
2. **Xe**: chọn lại `43B1-123.45`. **Giờ nhận**: 2 ngày nữa 10:00. **Giờ trả**: 3 ngày nữa 10:00.
3. Bấm **Giữ xe**. A2 báo xe đã bận, kèm đơn của Anna.

   ![Cảnh báo Xe đã bận trong khoảng giờ này, kèm đơn của Anna](anh/05-05-canh-bao-trung.webp)

4. Bấm **Sửa lại**, đổi **Xe** sang `43B1-678.90`, bấm **Giữ xe**.

![Danh sách có hai đơn giữ](anh/05-06-hai-don-giu.webp)

Nút **Vẫn giữ xe** dùng khi tiệm biết rõ mình làm gì, ví dụ sẽ đổi xe khác cho một trong hai khách sau.

### 3. Lịch xe

Bấm **Lịch xe** (biểu tượng lịch). Mỗi xe một làn, mỗi đơn giữ là một thanh có viền.

![Lịch xe tuần này: thanh Anna trên 43B1-123.45, thanh Ben trên 43B1-678.90](anh/05-07-lich-xe.webp)

Bấm vào ô trống của một xe là mở form giữ xe với xe và ngày đó.

### 4. Hủy đơn của Ben

1. Trên lịch, bấm thanh **Ben Carter**.
2. Bấm **Hủy đơn**, gõ **Lý do hủy** `Khách đổi lịch`, bấm **Hủy đơn này**.

   ![Hộp thoại hủy đơn giữ, có lý do](anh/05-08-huy-don.webp)

3. Ở trang **Đơn giữ**, mở tab **Đã hủy**.

![Tab Đã hủy có đơn của Ben kèm lý do](anh/05-09-don-da-huy.webp)

## Kết quả mong đợi

- [ ] Form giữ xe mặc định giờ nhận ngày mai lúc tiệm mở cửa, giờ trả sau đó 1 ngày.
- [ ] Giá xem trước của Anna: **Giá thuê 450.000 đ**, **Phí giao 15.000 đ**, **Tổng 465.000 đ**.
  - 3 ngày × 150.000 đ = 450.000 đ.
  - 3,4 km trừ 2 km miễn phí còn 1,4 km, làm tròn thành 1 km: 15.000 đ.
- [ ] Sửa quãng đường thành `3,6` thì phí giao thành 30.000 đ (1,6 km làm tròn thành 2 km). Sửa lại `3,4` trước khi lưu.
- [ ] Danh sách đơn giữ ghi giờ nhận 09:00 và nhãn giao xe cho Anna.
- [ ] Giữ trùng xe thì A2 hiện "Xe đã bận trong khoảng giờ này", nêu tên Anna và khoảng giờ của Anna.
- [ ] Lịch xe: thanh Anna nằm trên làn 43B1-123.45 từ ngày mai tới 4 ngày nữa; thanh Ben trên làn 43B1-678.90.
- [ ] Sau khi hủy, Ben không còn ở tab **Đang giữ**; tab **Đã hủy** có Ben kèm "Khách đổi lịch".
- [ ] Mọi giờ là giờ Đà Nẵng, kể cả khi máy tính của bạn đặt múi giờ khác.

## Thử thêm (không bắt buộc)

- **Đơn quá giờ nhận:** giữ một xe với giờ nhận đã qua (ví dụ hôm nay, 1 giờ trước). Danh sách gắn nhãn "Quá giờ nhận" cho đơn đó, nhưng không tự hủy.
- **Nút Tuần sau, Tuần trước, Hôm nay** trên lịch chuyển tuần.
