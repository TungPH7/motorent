# Nghiệm thu Phase 1: hướng dẫn dùng A1 và A2 theo kịch bản

Bộ tài liệu này dẫn bạn dùng thử Motorent như người dùng thật, theo ba vai:

- **chủ tiệm:** dùng A2 trên máy tính;
- **nhân viên:** dùng A2 trên điện thoại;
- **khách nước ngoài:** xem A1.

Mỗi kịch bản có:

- các bước bấm, kèm ảnh chụp màn hình;
- dữ liệu mẫu để nhập;
- kết quả mong đợi, có số tiền tính sẵn.

Làm xong một kịch bản, bạn đánh dấu từng ô "Kết quả mong đợi". Ô nào không khớp là một lỗi cần báo.

Ảnh chụp từ bản chạy thử trên máy, dữ liệu trống ban đầu, cùng code với Production (commit `34e7abd`). Ảnh chụp ngày 16/12/2026, nên ngày giờ trong ảnh sẽ khác ngày bạn làm.

## Trước khi bắt đầu

### Địa chỉ và tài khoản

| Phần                     | Địa chỉ                          | Ai dùng               |
| ------------------------ | -------------------------------- | --------------------- |
| A2 (phần mềm của tiệm)   | https://motorent-admin.t2g.io.vn | Chủ tiệm và nhân viên |
| A1 (trang web cho khách) | https://motorent.t2g.io.vn       | Khách                 |

Trước Phase 1 dùng thật, cả hai trang có **hai lớp đăng nhập**:

1. **Hộp đăng nhập của trình duyệt**, hiện ngay khi mở trang (ô "Sign in", "Username", "Password"). Đây là lớp khóa ngoài cùng, giống ổ khóa ở cổng.
   - Tên: `motorent`.
   - Mật khẩu: file `.superpowers/secrets/basic-auth-password` trên máy của bạn.
2. **Trang đăng nhập của A2**, hiện sau khi qua lớp 1. Đây mới là tài khoản trong phần mềm.
   - Chủ tiệm: tên `chu`, mật khẩu ở file `.superpowers/secrets/owner-password`.
   - Nhân viên: tài khoản bạn tự tạo ở [kịch bản 01](01-dang-nhap-tai-khoan.md).

> [!WARNING]
> Gõ tài khoản `chu` vào hộp của trình duyệt (lớp 1) thì không vào được: hộp đó chỉ nhận `motorent`. A1 chỉ có lớp 1, không có lớp 2.

### Thiết bị

- Một máy tính cho vai chủ tiệm (Chrome, Edge hay Safari).
- Một điện thoại cho vai nhân viên. Nếu chỉ có máy tính, mở thêm một cửa sổ ẩn danh và thu nhỏ cửa sổ lại cho hẹp như điện thoại.
- Một điện thoại hay máy tính khác cho vai khách (A1).

### Ảnh để chụp thử

Hợp đồng cần 7 ảnh bắt buộc: các mặt hợp đồng, hộ chiếu, 4 góc xe và đồng hồ km. **Đừng chụp giấy tờ thật của ai.** Hãy chụp một tờ giấy viết chữ "THỬ", hay chụp chiếc xe máy, cái bàn, bất kỳ thứ gì.

### Dữ liệu thử trên Production

Bạn sẽ nhập dữ liệu giả vào Production. Việc này không sao, nhưng cần nhớ:

- hợp đồng, khoản thu, ảnh và nhật ký **không xóa được trong A2** (đúng thiết kế: không ai xóa được dấu vết);
- trước ngày tiệm dùng thật, làm mục 2 "Xóa dữ liệu và ảnh thử trên Production" của [sổ tay trước khi dùng thật](../runbook/truoc-khi-dung-that.md) để xóa sạch.

## Thứ tự làm

Các kịch bản nối tiếp nhau: dữ liệu của kịch bản trước dùng cho kịch bản sau. Hãy làm theo thứ tự, tốt nhất trong cùng một ngày, vì giờ nhận và giờ trả tính từ "bây giờ".

| #   | Kịch bản                                                              | Vai                 | Khoảng  |
| --- | --------------------------------------------------------------------- | ------------------- | ------- |
| 01  | [Đăng nhập và tài khoản](01-dang-nhap-tai-khoan.md)                   | Chủ tiệm, nhân viên | 10 phút |
| 02  | [Cài đặt tiệm](02-cai-dat-tiem.md)                                    | Chủ tiệm            | 10 phút |
| 03  | [Dòng xe, giá và xe](03-xe-va-gia.md)                                 | Chủ tiệm            | 15 phút |
| 04  | [Khách hàng](04-khach-hang.md)                                        | Chủ tiệm            | 5 phút  |
| 05  | [Đơn giữ và lịch xe](05-don-giu-lich-xe.md)                           | Chủ tiệm            | 15 phút |
| 06  | [Hợp đồng và ảnh](06-hop-dong-anh.md)                                 | Nhân viên, chủ tiệm | 30 phút |
| 07  | [Hôm nay, cảnh báo, tiền cuối ngày](07-hom-nay-tien-cuoi-ngay.md)     | Nhân viên, chủ tiệm | 10 phút |
| 08  | [Gia hạn và đổi xe](08-gia-han-doi-xe.md)                             | Chủ tiệm            | 10 phút |
| 09  | [Trả xe](09-tra-xe.md)                                                | Chủ tiệm            | 10 phút |
| 10  | [Doanh thu, tra phạt nguội, nhật ký](10-doanh-thu-tra-cuu-nhat-ky.md) | Chủ tiệm            | 10 phút |
| 11  | [Trang web cho khách (A1)](11-trang-web-a1.md)                        | Khách               | 15 phút |

Toàn bộ dữ liệu mẫu và các số tiền mong đợi nằm ở [du-lieu-mau.md](du-lieu-mau.md).

## Tìm đường trong A2

Trên máy tính, thanh bên trái chỉ có biểu tượng. Rê chuột lên một biểu tượng để thấy tên. Từ trên xuống:

| #   | Mục            | Chủ tiệm | Nhân viên                  |
| --- | -------------- | -------- | -------------------------- |
| 1   | Hôm nay        | ✓        | ✓                          |
| 2   | Lịch xe        | ✓        | ✓                          |
| 3   | Đơn giữ        | ✓        | ✓                          |
| 4   | Hợp đồng       | ✓        | ✓                          |
| 5   | Khách          | ✓        | ✓                          |
| 6   | Xe             | ✓        | ✓ (chỉ xem, bật bảo dưỡng) |
| 7   | Tiền cuối ngày | ✓        | ✓                          |
| 8   | Tra phạt nguội | ✓        | ✓                          |
| 9   | Doanh thu      | ✓        |                            |
| 10  | Nhật ký        | ✓        |                            |
| 11  | Người dùng     | ✓        |                            |
| 12  | Cài đặt        | ✓        |                            |

Trên điện thoại, thanh dưới cùng có Hôm nay, Lịch xe, Đơn giữ, Khách. Các mục khác nằm trong **Thêm**.

## Ghi kết quả

Gặp chỗ không đúng, ghi lại:

- kịch bản và bước (ví dụ "06, bước 4");
- bạn đã nhập gì, A2 hiện gì, bạn mong thấy gì;
- giờ xảy ra, và ảnh chụp màn hình nếu được.

Rồi gửi cho người làm. Đừng xóa hay sửa dữ liệu để "thử lại" trước khi báo.

| #   | Kịch bản                           | Đạt / Không đạt | Ghi chú |
| --- | ---------------------------------- | --------------- | ------- |
| 01  | Đăng nhập và tài khoản             |                 |         |
| 02  | Cài đặt tiệm                       |                 |         |
| 03  | Dòng xe, giá và xe                 |                 |         |
| 04  | Khách hàng                         |                 |         |
| 05  | Đơn giữ và lịch xe                 |                 |         |
| 06  | Hợp đồng và ảnh                    |                 |         |
| 07  | Hôm nay, cảnh báo, tiền cuối ngày  |                 |         |
| 08  | Gia hạn và đổi xe                  |                 |         |
| 09  | Trả xe                             |                 |         |
| 10  | Doanh thu, tra phạt nguội, nhật ký |                 |         |
| 11  | Trang web cho khách (A1)           |                 |         |

## Ngoài phạm vi Phase 1

Các phần sau chưa có, đừng tìm trong A1 hay A2:

- đặt xe trên web (khách đặt qua chat, nhân viên giữ xe trong A2);
- trang chủ 3D, CMS, bài viết, theme dịp lễ (Phase 2);
- sổ bảo dưỡng xe, lãi từng xe (Phase 3).

Phạm vi đầy đủ ở §6.10 của [tài liệu thiết kế](../superpowers/specs/2026-12-11-motorent-design.md).

## Chụp lại ảnh

Khi giao diện đổi, ảnh trong bộ này sẽ cũ. Script chụp lại cả 85 ảnh nằm ở [tools/nghiem-thu](../../tools/nghiem-thu/README.md).
