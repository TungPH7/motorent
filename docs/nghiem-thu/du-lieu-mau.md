# Dữ liệu mẫu và số tiền mong đợi

Mọi tên, số điện thoại và số giấy tờ ở đây đều là giả:

- số điện thoại `+44 7700 900xxx` thuộc dải Ofcom (Anh) để riêng cho phim ảnh, không ai dùng thật;
- email `example.com` là tên miền để riêng cho ví dụ.

"Hôm nay" là ngày bạn làm nghiệm thu. "H" là một giờ tròn sớm hơn bây giờ ít nhất 3 tiếng: bây giờ 16:20 thì H = 13:00.

## Tiệm

| Mục                  | Giá trị                                                                 |
| -------------------- | ----------------------------------------------------------------------- |
| Tên tiệm             | Tiệm xe máy Red Ride                                                    |
| Tên ngắn             | Red Ride                                                                |
| Số điện thoại        | +84 905 000 111                                                         |
| Email                | hello@example.com                                                       |
| Địa chỉ              | 12 Hồ Nghinh, Sơn Trà, Đà Nẵng                                          |
| Giờ mở cửa           | 08:00–20:00 mọi ngày; Chủ nhật 08:00–12:00                              |
| Phí giao xe          | Miễn phí trong 2 km, 15.000 đ mỗi km thêm (để nguyên mặc định)          |
| Cơ sở                | Cơ sở Sơn Trà, 12 Hồ Nghinh, Sơn Trà, Đà Nẵng                           |
| Cuốn hợp đồng        | Chữ đầu `T`, số 1 tới 50                                                |
| WhatsApp, Zalo       | +84 905 000 111 và 0905 000 111 (hoặc số thật của bạn, để bấm thử được) |
| Link đánh giá Google | https://g.page/r/example-shop/review                                    |

## Bảng phí

| Khoản phí          | Số tiền   |
| ------------------ | --------- |
| Mất mũ bảo hiểm    | 100.000 đ |
| Mất áo mưa         | 50.000 đ  |
| Vỡ gương chiếu hậu | 150.000 đ |

## Dòng xe

| Dòng xe          | Loại   | Bằng lái | Dung tích | Giá ngày  | Giá tuần  | Giá tháng   | Giá giờ  | Tiền cọc    |
| ---------------- | ------ | -------- | --------- | --------- | --------- | ----------- | -------- | ----------- |
| Honda Lead 125   | Tay ga | A1       | 125 cc    | 150.000 đ | 900.000 đ | 2.500.000 đ | 30.000 đ | 2.000.000 đ |
| Honda Vision 110 | Tay ga | A1       | 110 cc    | 120.000 đ | 700.000 đ | 2.000.000 đ | 25.000 đ | 0 đ         |

## Xe

| Biển số     | Dòng xe          | Màu   | Ngày mua   | Số km |
| ----------- | ---------------- | ----- | ---------- | ----- |
| 43B1-123.45 | Honda Lead 125   | Trắng | 02/11/2026 | 1.200 |
| 43B1-678.90 | Honda Lead 125   | Đen   | 15/06/2026 | 3.500 |
| 43B1-555.66 | Honda Lead 125   | Xám   | 20/03/2026 | 8.100 |
| 43C1-246.80 | Honda Vision 110 | Đỏ    | 10/09/2026 | 800   |

## Người dùng

| Tên đăng nhập | Tên hiển thị | Vai trò   | Mật khẩu                       |
| ------------- | ------------ | --------- | ------------------------------ |
| `chu`         | Chủ tiệm     | Chủ tiệm  | đã có, xem [README](README.md) |
| `lan`         | Lan          | Nhân viên | bạn tự đặt, ít nhất 12 ký tự   |

## Khách

| Khách        | Điện thoại      | Quốc tịch  | Giấy tờ           | Người lái, bằng lái                         | Dùng ở kịch bản |
| ------------ | --------------- | ---------- | ----------------- | ------------------------------------------- | --------------- |
| Anna Weber   | +44 7700 900101 | Đức        | Hộ chiếu C0000001 | Anna, bằng A1 số DL0000001, cấp 14/05/2020  | 04, 05, 06, 08  |
| Ben Carter   | +44 7700 900102 | (để trống) | (để trống)        | (không cần)                                 | 05              |
| Chloe Martin | +44 7700 900103 | (để trống) | Hộ chiếu F0000003 | Chloe, **không có bằng**                    | 06              |
| David Brown  | +44 7700 900104 | (để trống) | Hộ chiếu B0000004 | David, bằng A1 số DL0000004, cấp 02/08/2019 | 06, 09, 10      |

## Các lần thuê và số tiền mong đợi

| Kịch bản           | Khách | Xe                                   | Giờ                                        | Tiền                                                                                                               |
| ------------------ | ----- | ------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| 05 Đơn giữ         | Anna  | 43B1-123.45                          | Ngày mai 09:00 → 4 ngày nữa 09:00 (3 ngày) | Giá thuê 450.000 đ; giao 3,4 km: phí 15.000 đ; tổng 465.000 đ                                                      |
| 05 Đơn giữ         | Ben   | 43B1-123.45 rồi đổi sang 43B1-678.90 | 2 ngày nữa 10:00 → 3 ngày nữa 10:00        | Trùng lịch với Anna; sau đó hủy                                                                                    |
| 06 Hợp đồng `T001` | Anna  | 43B1-123.45                          | Bây giờ → 3 ngày sau, cùng giờ             | Niêm yết 450.000 đ, trên giấy 400.000 đ (giảm 50.000 đ, "Khách quen"); phí giao 15.000 đ; cọc 2.000.000 đ tiền mặt |
| 06 Hợp đồng `T002` | Chloe | 43C1-246.80                          | Bây giờ → 27 giờ sau                       | 1 ngày + 3 giờ = 120.000 + 3 × 25.000 = 195.000 đ; không cọc; km trên giấy 850                                     |
| 06 Hợp đồng `T004` | David | 43B1-555.66                          | 3 ngày trước lúc H → hôm nay lúc H         | 450.000 đ; cọc 2.000.000 đ                                                                                         |
| 08 Gia hạn `T001`  | Anna  |                                      | Thêm 2 ngày                                | Tổng mới 5 ngày = 750.000 đ; niêm yết thêm 300.000 đ, chuyển khoản                                                 |
| 08 Đổi xe `T001`   | Anna  | 43B1-123.45 → 43B1-678.90            | Bây giờ                                    | Không đổi tiền                                                                                                     |
| 09 Trả xe `T004`   | David | 43B1-555.66                          | Trả lúc H + 3 giờ, mất 1 mũ                | Trễ 3 giờ: 90.000 đ; mất mũ 100.000 đ; trừ cọc 190.000 đ; hoàn cọc 1.810.000 đ                                     |

## Số tiền cuối ngày

Nếu bạn làm hết trong một ngày:

| Chỗ xem                  | Mong đợi                                                                                                        |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Két của Lan, số dự kiến  | 2.415.000 đ (400.000 tiền thuê + 15.000 phí giao + 2.000.000 cọc của Anna)                                      |
| Doanh thu hôm nay        | 1.550.000 đ: tiền mặt 1.060.000 đ, chuyển khoản 300.000 đ, trừ vào cọc 190.000 đ                                |
| Doanh thu theo xe        | 43B1-123.45: 715.000 đ (gồm tiền gia hạn, thu trước khi đổi xe); 43B1-555.66: 640.000 đ; 43C1-246.80: 195.000 đ |
| Doanh thu theo người thu | Chủ tiệm 1.135.000 đ; Lan 415.000 đ                                                                             |
| Tiền cọc trong kỳ        | Nhận 4.000.000 đ, trừ 190.000 đ, hoàn 1.810.000 đ                                                               |

Doanh thu là tiền thực thu trong ngày (tiền mặt, chuyển khoản, phần cọc bị trừ). Tiền cọc không tính vào doanh thu, trừ phần bị trừ.
