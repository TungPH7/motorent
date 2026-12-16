# 04. Khách hàng

- **Vai:** chủ tiệm (máy tính); nhân viên làm được y hệt.
- **Tính năng:** [F1a.05 Khách hàng](../phases/phase-1a/F1a.05-khach-hang.md).
- **Cần có trước:** [01](01-dang-nhap-tai-khoan.md).

**Mục đích.** Thêm khách Anna Weber đủ thông tin, và người lái là chính Anna, có bằng A1.

Người thuê và người lái tách riêng. Ví dụ một cặp đôi thuê chung một xe: một người đứng tên, cả hai đều là người lái. Hợp đồng ghi người lái nào có bằng, người nào không.

## Các bước

### 1. Thêm khách

1. Bấm **Khách** ở thanh bên trái (biểu tượng thẻ có hình người), rồi **Thêm khách**.

   ![Trang Khách khi chưa có ai](anh/04-01-khach-trong.webp)

2. Điền:
   - Họ tên: `Anna Weber`
   - Số điện thoại: `+44 7700 900101` (ghi cả mã nước), bật **Số này có WhatsApp**
   - Quốc tịch: **Đức**
   - Giấy tờ: **Hộ chiếu**, số `C0000001`
   - Khách sạn ở Đà Nẵng: `Khách sạn Biển Xanh, Sơn Trà`
   - Người liên hệ khẩn cấp: `Tom Weber +44 7700 900199`
3. Bấm **Lưu**.

![Form thêm khách Anna Weber](anh/04-02-them-khach.webp)

### 2. Người lái

1. Ở trang của Anna, phần **Người lái**, bấm **Khách tự lái**. A2 điền sẵn tên Anna.
2. **Bằng lái**: chọn **Bằng hạng A1**. Hiện thêm ô **Số bằng** và **Ngày cấp**: điền `DL0000001` và `14/05/2020`.
3. Bấm **Lưu người lái**.

![Form người lái: bằng A1, số bằng và ngày cấp](anh/04-03-nguoi-lai.webp)

![Người lái Anna Weber đã lưu](anh/04-04-da-luu-nguoi-lai.webp)

## Kết quả mong đợi

- [ ] Lưu xong, A2 mở trang của Anna, ghi "Đã thuê chưa lần nào".
- [ ] Phần **Người lái** có Anna Weber, bằng hạng A1.
- [ ] Chọn bằng A1 mà để trống số bằng hay ngày cấp thì A2 báo "Cần số bằng lái." và "Cần ngày cấp bằng lái.", không cho lưu.
- [ ] Ở trang **Khách**, gõ `anna`, `900101` hay `C0000001` vào ô tìm đều ra Anna.
- [ ] Thêm một khách khác cũng hộ chiếu `C0000001` thì A2 báo "Đã có khách khác dùng số giấy tờ này. Hãy tìm khách đó."

## Thử thêm (không bắt buộc)

- **Thêm người lái** cho một người đi cùng không có bằng: chọn **Không có bằng**. Khi lập hợp đồng cho xe cần bằng A1, A2 bắt tích ô "Khách đã ký cam kết tự chịu trách nhiệm" ([kịch bản 06](06-hop-dong-anh.md)).
- Nút **Hợp đồng của khách** và **Đơn giữ của khách** ở đầu trang mở danh sách đã lọc theo Anna.
