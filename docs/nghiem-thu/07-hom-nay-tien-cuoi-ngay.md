# 07. Hôm nay, cảnh báo, tiền cuối ngày

- **Vai:** nhân viên Lan (điện thoại), rồi chủ tiệm (máy tính).
- **Tính năng:** [F1a.11 Hôm nay và cảnh báo](../phases/phase-1a/F1a.11-hom-nay-canh-bao.md), [F1a.12 Tiền cuối ngày và cuốn hợp đồng](../phases/phase-1a/F1a.12-tien-cuoi-ngay.md).
- **Cần có trước:** [06](06-hop-dong-anh.md).

**Mục đích.** Cuối ngày Lan đếm tiền mặt trong két và chốt, thiếu 10.000 đ. Chủ tiệm mở **Hôm nay**, thấy các việc cần xử lý, xem xong từng việc và xác nhận đã nhận tiền của Lan.

## Các bước

### 1. Trang Hôm nay của Lan

Lan mở **Hôm nay** trên điện thoại: thấy xe sắp giao, xe sắp trả và xe trả trễ. Trong các cảnh báo, nhân viên chỉ thấy hai loại: hợp đồng thiếu ảnh, và tiền mặt của chính mình chưa chốt. Lúc này chưa có cảnh báo nào cho Lan.

<img src="anh/07-01-nhan-vien-hom-nay.webp" width="300" alt="Trang Hôm nay của nhân viên">

### 2. Lan đếm và chốt tiền

1. Bấm **Thêm**, rồi **Tiền cuối ngày**.
2. Phần **Két của tôi** cho biết số tiền phải có trong két của Lan:

   | Dòng                     | Số tiền         | Vì sao                                       |
   | ------------------------ | --------------- | -------------------------------------------- |
   | Tiền mặt đã thu          | 415.000 đ       | Tiền thuê 400.000 + phí giao 15.000 của Anna |
   | Cọc nhận bằng tiền mặt   | 2.000.000 đ     | Cọc của Anna                                 |
   | Cọc hoàn bằng tiền mặt   | 0 đ             |                                              |
   | **Số dự kiến trong két** | **2.415.000 đ** |                                              |

3. Giả sử Lan đếm được 2.405.000 đ. Gõ vào **Số tiền mặt đếm được**. A2 báo "Số đếm khác số két phải có: ghi lý do."
4. **Ghi chú**: `Thiếu 10k, đã báo chủ tiệm`. Bấm **Chốt tiền**.

<img src="anh/07-02-dem-tien.webp" width="300" alt="Két của Lan: dự kiến 2.415.000, đếm được 2.405.000, có ghi chú">

<img src="anh/07-03-da-chot-tien.webp" width="300" alt="Đã chốt tiền, lần chốt hiện trong danh sách">

Tiền khách chuyển khoản vào tài khoản chủ tiệm không nằm trong két, nên không tính vào số dự kiến.

### 3. Chủ tiệm mở Hôm nay

Chủ tiệm đăng nhập trên máy tính, trang **Hôm nay** có khung **Cần xử lý**:

![Hôm nay của chủ tiệm: bốn việc cần xử lý, xe trả trễ và xe trả ngày mai](anh/07-04-chu-tiem-hom-nay.webp)

| Việc cần xử lý                                                                            | Vì sao có                                                                |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Lan đã chốt 2.405.000 đ, chờ chủ tiệm xác nhận. Lệch -10.000 đ.                           | Bước 2                                                                   |
| Km không khớp lúc giao, hợp đồng T002 (43C1-246.80): A2 đang ghi 800 km, giấy ghi 850 km. | Hợp đồng của Chloe ([06](06-hop-dong-anh.md), phần B)                    |
| Cuốn T còn thiếu số 3.                                                                    | Đã dùng T004 mà chưa có T003                                             |
| Chưa có bản sao lưu nào.                                                                  | Chỉ có trên máy thử. Production đã sao lưu mỗi đêm nên không có dòng này |

Bên dưới:

- "Đang cho thuê 3 xe, trong đó 1 hợp đồng có người lái không đủ bằng.";
- **Xe sắp trả**: mục **Trả trễ** có David Brown, kèm nút **Trả xe**; mục **Ngày mai** có Chloe Martin.

### 4. Xem xong cảnh báo km

1. Ở dòng "Km không khớp…", bấm **Đã xem**.
2. Gõ **Ghi chú**: `Giấy ghi đúng, A2 ghi thiếu lúc nhập xe`, bấm **Lưu**.

![Hộp thoại Đã xem, có ghi chú](anh/07-05-da-xem-canh-bao.webp)

Dòng cảnh báo biến mất. Ghi chú nằm trong nhật ký.

### 5. Xác nhận đã nhận tiền của Lan

1. Ở dòng "Lan đã chốt…", bấm **Mở**. A2 mở **Tiền cuối ngày**.
2. Ở **Các lần chốt**, dòng của Lan ghi đếm được 2.405.000 đ, dự kiến 2.415.000 đ, lệch -10.000 đ, kèm ghi chú. Bấm **Đã nhận tiền**.

![Lần chốt của Lan, nút Đã nhận tiền](anh/07-06-chu-tiem-xac-nhan.webp)

![Lần chốt đã xác nhận](anh/07-07-da-xac-nhan.webp)

## Kết quả mong đợi

- [ ] Két của Lan: số dự kiến **2.415.000 đ**.
- [ ] Gõ số đếm khác số dự kiến mà để trống ghi chú thì không chốt được.
- [ ] Chốt xong báo "Đã chốt tiền."; lần chốt hiện trong **Các lần chốt**.
- [ ] Hôm nay của chủ tiệm có đủ ba việc: Lan chốt lệch -10.000 đ; km không khớp ở T002; cuốn T thiếu số 3.
- [ ] Mục **Trả trễ** có David Brown; mục **Ngày mai** có Chloe Martin.
- [ ] "Đang cho thuê 3 xe, trong đó 1 hợp đồng có người lái không đủ bằng."
- [ ] Bấm **Đã xem** và lưu ghi chú thì cảnh báo km biến mất.
- [ ] Bấm **Đã nhận tiền** thì lần chốt ghi "Đã xác nhận", và dòng "Lan đã chốt…" biến khỏi **Hôm nay**.
- [ ] Lan không thấy cảnh báo km, thiếu số hợp đồng hay chờ xác nhận, và không thấy dòng "Đang cho thuê … xe".
- [ ] Ở **Tiền cuối ngày**, chủ tiệm chọn **Két của** để xem két của từng người.

## Thử thêm (không bắt buộc)

- **Nhân viên chưa chốt:** nhân viên thu tiền mặt mà qua ngày hôm sau chưa chốt thì Hôm nay của chủ tiệm báo "… chưa chốt tiền mặt từ …".
- **Thiếu ảnh:** một hợp đồng còn thiếu ảnh sau 2 giờ thì Hôm nay báo "Hợp đồng … còn thiếu … ảnh lúc giao xe."
- **Hủy số hợp đồng:** tờ T003 bị viết hỏng thì vào **Cài đặt → Cuốn hợp đồng** hủy số 3, kèm lý do. Cảnh báo thiếu số biến mất, và không lập được hợp đồng số T003 nữa.
- **Chốt hộ:** chủ tiệm chọn **Két của** một nhân viên đang vắng, đếm và chốt hộ. Lần chốt hộ được xác nhận ngay.
