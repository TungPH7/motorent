# 01. Đăng nhập và tài khoản

- **Vai:** chủ tiệm (máy tính), rồi nhân viên (điện thoại).
- **Tính năng:** [F1a.01 Đăng nhập và tài khoản](../phases/phase-1a/F1a.01-dang-nhap-tai-khoan.md).
- **Cần có trước:** không.

**Mục đích.** Chủ tiệm đăng nhập, tạo tài khoản cho nhân viên Lan. Lan đăng nhập trên điện thoại và chỉ thấy phần việc của nhân viên.

## Các bước

### 1. Chủ tiệm đăng nhập

1. Mở https://motorent-admin.t2g.io.vn và qua hộp đăng nhập của trình duyệt bằng tên `motorent` (xem [README](README.md#địa-chỉ-và-tài-khoản)).
2. Ở trang **Đăng nhập** của A2, gõ tên `chu` và mật khẩu chủ tiệm, bấm **Đăng nhập**.

![Trang đăng nhập A2, đã điền tên và mật khẩu](anh/01-01-dang-nhap.webp)

A2 mở trang **Hôm nay**. Tiệm chưa có gì nên trang gần như trống.

![Trang Hôm nay khi tiệm chưa có dữ liệu](anh/01-02-hom-nay-trong.webp)

> [!NOTE]
> Ảnh chụp trên máy thử nên có dòng "Chưa có bản sao lưu nào". Trên Production đã có bản sao lưu mỗi đêm, nên dòng này không hiện.

### 2. Tạo tài khoản cho Lan

1. Ở thanh bên trái, bấm **Người dùng** (biểu tượng hai người, thứ hai từ dưới lên), rồi **Thêm tài khoản**.

   ![Danh sách người dùng, nút Thêm tài khoản](anh/01-03-nguoi-dung.webp)

2. Điền:
   - Tên đăng nhập: `lan`
   - Tên hiển thị: `Lan`
   - Mật khẩu: tự đặt, ít nhất 12 ký tự. Ghi lại để lát đăng nhập.
   - Vai trò: **Nhân viên**
3. Bấm **Lưu**.

   ![Form thêm tài khoản cho Lan](anh/01-04-them-tai-khoan.webp)

A2 quay về danh sách, có thêm dòng "Lan @lan".

![Danh sách có tài khoản Lan](anh/01-05-da-them-lan.webp)

### 3. Lan đăng nhập trên điện thoại

1. Trên điện thoại, mở https://motorent-admin.t2g.io.vn, qua hộp của trình duyệt như ở bước 1.
2. Đăng nhập bằng `lan` và mật khẩu vừa đặt.

<img src="anh/01-06-nhan-vien-dang-nhap.webp" width="300" alt="Trang đăng nhập trên điện thoại">

Trên điện thoại, thanh dưới cùng có **Hôm nay, Lịch xe, Đơn giữ, Khách** và **Thêm**.

<img src="anh/01-07-nhan-vien-hom-nay.webp" width="300" alt="Trang Hôm nay của nhân viên, thanh dưới cùng được tô viền">

3. Bấm **Thêm**: hiện các mục còn lại mà nhân viên được dùng.

<img src="anh/01-08-nhan-vien-muc-them.webp" width="300" alt="Các mục trong Thêm của nhân viên">

### 4. Nhân viên không mở được trang của chủ tiệm

Trên điện thoại của Lan, sửa địa chỉ thành https://motorent-admin.t2g.io.vn/settings rồi mở.

<img src="anh/01-09-nhan-vien-khong-co-quyen.webp" width="300" alt="Thông báo Bạn không có quyền mở trang này">

## Kết quả mong đợi

- [ ] Chủ tiệm đăng nhập được và thấy trang **Hôm nay**, lời chào "Chào Chủ tiệm."
- [ ] Sau khi lưu, danh sách **Người dùng** có "Lan @lan", vai trò Nhân viên.
- [ ] Gõ sai mật khẩu thì A2 báo lỗi và không cho vào. Gõ sai quá 5 lần trong một phút thì A2 bắt chờ.
- [ ] Lan đăng nhập được trên điện thoại; thanh dưới có Hôm nay, Lịch xe, Đơn giữ, Khách, Thêm.
- [ ] Trong **Thêm** của Lan không có Doanh thu, Nhật ký, Người dùng, Cài đặt.
- [ ] Lan mở `/settings` thì thấy "Bạn không có quyền mở trang này."
- [ ] Bấm biểu tượng mũi tên ra (góc trên bên phải) thì đăng xuất, quay về trang đăng nhập.

## Thử thêm (không bắt buộc)

- **Đổi mật khẩu chủ tiệm:** vào **Người dùng**, bấm dòng "Chủ tiệm", điền **Mật khẩu mới**, bấm **Đặt lại mật khẩu**. Mọi thiết bị đang đăng nhập bằng `chu` bị đăng xuất. Nên làm việc này, vì mật khẩu chủ tiệm hiện tại đã lộ trong một phiên làm việc trước. Nhớ cập nhật file `.superpowers/secrets/owner-password`.
- **Khóa tài khoản:** tắt **Đang hoạt động** ở trang của Lan, bấm **Lưu**. Lan không đăng nhập được nữa. Bật lại để làm tiếp các kịch bản sau.
