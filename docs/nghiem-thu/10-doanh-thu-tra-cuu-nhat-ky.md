# 10. Doanh thu, tra phạt nguội, nhật ký

- **Vai:** chủ tiệm (máy tính); kiểm tra thêm nhân viên (điện thoại).
- **Tính năng:** [F1a.13 Doanh thu](../phases/phase-1a/F1a.13-doanh-thu.md), [F1a.14 Tra phạt nguội và nhật ký](../phases/phase-1a/F1a.14-tra-cuu-nhat-ky.md).
- **Cần có trước:** [06](06-hop-dong-anh.md) tới [09](09-tra-xe.md).

**Mục đích.** Chủ tiệm xem doanh thu trong ngày, xuất CSV và xem các lần giảm giá. Sau đó tra một giấy phạt nguội ra đúng khách, và xem ai đã làm gì trong nhật ký.

## Các bước

### 1. Doanh thu

1. Bấm **Doanh thu** ở thanh bên trái (biểu tượng biểu đồ cột).
2. **Xem theo**: Ngày; **Tháng**: tháng này. Con số "Tổng doanh thu" chạy dần lên rồi dừng ở số cuối.

![Doanh thu tháng này, theo ngày, theo xe, theo người thu](anh/10-01-doanh-thu.webp)

Số mong đợi nếu bạn làm các kịch bản 06–09 trong cùng một ngày:

| Chỗ xem           | Mong đợi                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------- |
| Tổng doanh thu    | **1.550.000 đ**                                                                          |
| Dòng của hôm nay  | Tổng 1.550.000 đ · Tiền mặt 1.060.000 đ · Chuyển khoản 300.000 đ · Trừ vào cọc 190.000 đ |
| Tiền cọc trong kỳ | nhận 4.000.000 đ, trừ 190.000 đ, hoàn 1.810.000 đ                                        |
| Theo xe           | 43B1-123.45: 715.000 đ · 43B1-555.66: 640.000 đ · 43C1-246.80: 195.000 đ                 |
| Theo người thu    | Chủ tiệm 1.135.000 đ · Lan 415.000 đ                                                     |

Cộng tay từ các khoản đã thu:

| Khoản                                 | Số tiền          |
| ------------------------------------- | ---------------- |
| Anna: tiền thuê + phí giao (Lan thu)  | 400.000 + 15.000 |
| Chloe: tiền thuê                      | 195.000          |
| David: tiền thuê                      | 450.000          |
| Anna: gia hạn (chuyển khoản)          | 300.000          |
| David: phí trễ + mất mũ (trừ vào cọc) | 90.000 + 100.000 |
| **Tổng**                              | **1.550.000**    |

Tiền cọc không phải doanh thu. Chỉ phần cọc bị trừ (190.000 đ) mới tính vào doanh thu.

**Theo xe** tính mỗi khoản cho chiếc xe khách đang giữ lúc thu tiền. Anna trả tiền gia hạn trước khi đổi xe, nên cả 715.000 đ (415.000 + 300.000) thuộc 43B1-123.45. Xe 43B1-678.90 chưa thu khoản nào nên không có trong danh sách.

Có một lỗi nhỏ đã biết: ô **Giờ đổi** ở trang Đổi xe mặc định là giờ hiện tại nhưng làm tròn xuống phút. Nếu bạn mở trang Đổi xe trong cùng phút vừa lưu gia hạn, 300.000 đ sẽ bị tính cho 43B1-678.90. Gặp trường hợp này thì ghi **Không đạt** kèm ghi chú "đổi xe cùng phút với gia hạn".

### 2. Xuất CSV

Bấm **Xuất CSV khoản thu**. Mở file bằng Excel hay Google Sheets: mỗi khoản thu một dòng, có giờ, số hợp đồng, khách, biển số, khoản, hình thức, số tiền, người làm, ghi chú.

Nút **Xuất CSV giảm giá, phụ thu, trả lại** xuất danh sách ở bước 3.

### 3. Giảm giá, phụ thu, trả lại

Kéo xuống cuối trang **Doanh thu**. Danh sách có lần giảm 50.000 đ của Lan cho Anna, lý do "Khách quen". Lọc được theo **Nhân viên**.

![Danh sách giảm giá, phụ thu, trả lại](anh/10-02-giam-gia.webp)

### 4. Tra phạt nguội

Giả sử tiệm nhận giấy phạt nguội: xe 43B1-555.66 vượt đèn đỏ lúc này hôm qua.

1. Bấm **Tra phạt nguội** (biểu tượng kính lúp trong khung).
2. **Biển số**: `43b1-555.66` (gõ kiểu nào cũng được). **Thời điểm vi phạm**: hôm qua, giờ bây giờ.
3. Bấm **Tra**.

![Tra phạt nguội ra hợp đồng T004 của David Brown](anh/10-03-tra-phat-nguoi.webp)

### 5. Nhật ký

1. Mở hợp đồng T001 của Anna, bấm **Lịch sử sửa**: A2 mở **Nhật ký** đã lọc theo hợp đồng này.

   ![Lịch sử của hợp đồng T001](anh/10-04-lich-su-hop-dong.webp)

2. Bấm **Nhật ký** ở thanh bên trái (biểu tượng đồng hồ có mũi tên) để xem mọi việc của mọi người. Lọc được theo người làm, loại bản ghi, việc làm, khoảng ngày. Bấm **Xem thay đổi** để thấy giá trị cũ và mới.

   ![Nhật ký toàn tiệm](anh/10-05-nhat-ky.webp)

### 6. Nhân viên không xem được doanh thu

Trên điện thoại của Lan, mở https://motorent-admin.t2g.io.vn/revenue.

<img src="anh/10-06-nhan-vien-khong-xem-doanh-thu.webp" width="300" alt="Nhân viên mở Doanh thu: Không có quyền">

## Kết quả mong đợi

- [ ] Tổng doanh thu **1.550.000 đ**; dòng hôm nay khớp bảng ở bước 1.
- [ ] Tiền cọc trong kỳ: nhận 4.000.000 đ, trừ 190.000 đ, hoàn 1.810.000 đ.
- [ ] Theo xe và theo người thu khớp bảng ở bước 1.
- [ ] Đổi **Xem theo** sang Tháng hay Năm: dòng của tháng này vẫn là 1.550.000 đ.
- [ ] File CSV có 7 dòng khoản thu. Dòng mất mũ có ghi chú "Mất mũ bảo hiểm × 1". Tiếng Việt hiện đúng dấu khi mở bằng Excel.
- [ ] Danh sách giảm giá có dòng "Giảm giá · Tiền thuê · 50.000 đ", lý do Khách quen, người làm Lan, kèm link tới T001.
- [ ] Tra phạt nguội ra **Hợp đồng T004 · 43B1-555.66**, khách David Brown, số hộ chiếu, điện thoại, người lái, thời gian thuê.
- [ ] Tra 43B1-555.66 vào một lúc không ai thuê (ví dụ 10 ngày trước) thì không ra hợp đồng nào.
- [ ] Lịch sử T001 có dòng "Lập hợp đồng" của Lan.
- [ ] Nhật ký toàn tiệm có các việc của các kịch bản trước: tạo tài khoản, sửa cài đặt, thêm xe, lập hợp đồng, chốt tiền…
- [ ] Lan mở `/revenue` thì thấy "Không có quyền"; Lan cũng không mở được **Nhật ký**.
