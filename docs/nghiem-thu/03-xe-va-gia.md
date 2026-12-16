# 03. Dòng xe, giá và xe

- **Vai:** chủ tiệm (máy tính).
- **Tính năng:** [F1a.03 Xe và giá](../phases/phase-1a/F1a.03-xe-va-gia.md), [F1a.08 Ảnh](../phases/phase-1a/F1a.08-anh.md).
- **Cần có trước:** [02](02-cai-dat-tiem.md) (phải có cơ sở thì mới thêm được xe).

**Mục đích.** Thêm hai dòng xe với 4 mức giá, kiểm tra cách A2 tính giá theo số ngày, rồi thêm 4 chiếc xe và ảnh dòng xe cho trang web.

Dữ liệu: bảng "Dòng xe" và "Xe" trong [du-lieu-mau.md](du-lieu-mau.md).

## Quy tắc giá cần nhớ

Mỗi dòng xe có 4 giá: ngày, tuần, tháng, giờ. A2 chọn **giá mỗi ngày theo tổng số ngày thuê**, rồi áp cho mọi ngày:

| Tổng số ngày | Giá mỗi ngày   | Với Honda Lead 125 (150k / 900k / 2,5tr) |
| ------------ | -------------- | ---------------------------------------- |
| 1–6          | giá ngày       | 150.000 đ                                |
| 7–29         | giá tuần ÷ 7   | ≈ 128.571 đ                              |
| từ 30        | giá tháng ÷ 30 | ≈ 83.333 đ                               |

- Tổng tiền làm tròn tới 1.000 đ.
- **Trần giá:** tổng không vượt giá của mốc kế tiếp. Thuê 20 ngày tính ra ≈ 2.571.000 đ, đắt hơn 30 ngày (2.500.000 đ), nên A2 chỉ thu 2.500.000 đ.
- **Giờ lẻ:** sau các ngày tròn, mỗi giờ bắt đầu tính một giá giờ, nhưng không quá giá 1 ngày.

## Các bước

### 1. Thêm dòng xe Honda Lead 125

1. Bấm **Xe** (biểu tượng xe máy) ở thanh bên trái, rồi **Thêm dòng xe**.

   ![Trang Xe khi chưa có dòng xe nào](anh/03-01-xe-trong.webp)

2. Phần **Thông tin**: **Tên dòng xe** `Honda Lead 125`. Ô **Đường dẫn trên web** tự điền `honda-lead-125`, để nguyên. **Loại xe** Xe tay ga, **Bằng lái** Bằng hạng A1.
3. Phần **Thông số**: **Dung tích** 125, **Tốc độ tối đa** 90, **Cốp** 37. Các ô khác để trống.

   ![Form dòng xe, phần Thông tin và Thông số](anh/03-02-dong-xe-thong-tin.webp)

4. Phần **Giá thuê**: giá ngày 150.000, giá tuần 900.000, giá tháng 2.500.000, giá giờ 30.000, tiền cọc 2.000.000.
5. Xem bảng **Thử tính giá** ngay bên dưới, rồi bấm **Lưu**.

   ![Giá thuê và bảng Thử tính giá; dòng 10 ngày và 20 ngày được tô](anh/03-03-dong-xe-gia.webp)

### 2. Thêm dòng xe Honda Vision 110

Làm như bước 1 với: dung tích 110, tốc độ 85, cốp 16; giá ngày 120.000, tuần 700.000, tháng 2.000.000, giờ 25.000, **tiền cọc 0** (dòng xe này không cần cọc).

![Trang Xe có hai dòng xe](anh/03-04-hai-dong-xe.webp)

### 3. Thêm 4 chiếc xe

1. Bấm **Thêm xe**.
2. Điền **Biển số**, chọn **Dòng xe**, điền **Màu**, **Ngày mua**, **Số km hiện tại** (đọc trên đồng hồ). Bấm **Lưu**.
3. Lặp lại cho đủ 4 xe trong [du-lieu-mau.md](du-lieu-mau.md#xe).

![Form thêm xe 43B1-123.45](anh/03-05-them-xe.webp)

![Trang Xe với 4 chiếc xe dưới hai dòng xe](anh/03-06-danh-sach-xe.webp)

### 4. Ảnh dòng xe cho trang web

1. Ở trang **Xe**, bấm tên **Honda Lead 125**.
2. Kéo xuống phần **Ảnh**, bấm **Thêm ảnh**, chọn một ảnh chiếc xe.
3. Làm tương tự cho **Honda Vision 110**.

![Ảnh đầu tiên của dòng xe là ảnh bìa](anh/03-07-anh-dong-xe.webp)

Ảnh đầu tiên là **Ảnh bìa** trên trang web. Ảnh trong tài liệu này là hình vẽ minh họa.

## Kết quả mong đợi

- [ ] Bảng **Thử tính giá** của Lead ghi đúng:

  | Thời gian | Mức giá        | Tổng tiền                     |
  | --------- | -------------- | ----------------------------- |
  | 1 ngày    | Giá ngày       | 150.000 đ                     |
  | 3 ngày    | Giá ngày       | 450.000 đ                     |
  | 7 ngày    | Giá tuần ÷ 7   | 900.000 đ                     |
  | 10 ngày   | Giá tuần ÷ 7   | 1.286.000 đ                   |
  | 20 ngày   | Giá tuần ÷ 7   | 2.500.000 đ, "đã áp trần giá" |
  | 30 ngày   | Giá tháng ÷ 30 | 2.500.000 đ                   |

- [ ] Sửa giá tuần thành 1.000.000 thì bảng tính lại ngay (10 ngày ra 1.429.000 đ). Sửa lại 900.000 trước khi lưu.
- [ ] Trang **Xe** có hai thẻ dòng xe với đúng 4 giá và tiền cọc; Vision ghi tiền cọc 0 đ.
- [ ] Mỗi xe hiện dưới đúng dòng xe, kèm màu và số km.
- [ ] Gõ biển số chữ thường (`43b1-123.45`) thì A2 lưu thành chữ in hoa.
- [ ] Thêm xe trùng biển số với xe đã có (kể cả gõ khác kiểu, như `43b1 123.45`) thì A2 báo "Biển số này đã có xe khác dùng."
- [ ] Ảnh dòng xe hiện ngay sau khi chọn, có nhãn **Ảnh bìa**.

## Thử thêm (không bắt buộc)

**Xe đang bảo dưỡng.** Bấm một chiếc xe, bật **Đang bảo dưỡng**, về danh sách: xe có nhãn "Đang bảo dưỡng". Xe bảo dưỡng không cho thuê, và trên web dòng xe ghi "đang bảo dưỡng" khi mọi xe của dòng đều đang bảo dưỡng. Nhớ tắt lại trước khi làm kịch bản 05. Nhân viên cũng bật, tắt được công tắc này.
