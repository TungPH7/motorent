# Phase 1a: A2 và A3 dùng thật

**Mục tiêu.** Chủ tiệm bỏ được sổ tay: mọi hợp đồng, ảnh giấy tờ, tiền cọc và doanh thu đều nằm trong A2. A1 vẫn đóng, có mật khẩu và `noindex` (§6.10 của tài liệu thiết kế).

## Kế hoạch

Mỗi kế hoạch cho ra phần mềm chạy được. Kế hoạch sau chỉ viết khi kế hoạch trước đã xong.

| #   | Kế hoạch                                                                                           | Kết quả dùng được                                                                                                | Trạng thái |
| --- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | [Nền móng](../../superpowers/plans/2026-12-12-phase-1a-01-nen-mong.md)                             | Đăng nhập, tài khoản, nhật ký thao tác (phần ghi), triển khai, sao lưu                                           | Đang làm   |
| 2   | [Xe, giá và cài đặt](../../superpowers/plans/2026-12-12-phase-1a-02-xe-gia-cai-dat.md)             | Cơ sở, dòng xe, xe, 4 mức giá và hàm tính giá, bảng phí, phí giao, cài đặt tiệm                                  | Xong       |
| 3   | [Khách, đơn giữ, lịch xe](../../superpowers/plans/2026-12-12-phase-1a-03-khach-don-giu-lich-xe.md) | Khách, người lái, đơn giữ (cảnh báo trùng lịch, đánh dấu quá giờ), lịch xe                                       | Xong       |
| 4   | [Hợp đồng và ảnh](../../superpowers/plans/2026-12-12-phase-1a-04-hop-dong-anh.md)                  | Nhập hợp đồng từ giấy, ảnh bắt buộc (S3 riêng tư, hàng chờ khi mạng yếu), tiền cọc, khoản thu, giảm giá, phụ thu | Xong       |
| 5   | [Gia hạn, đổi xe, trả xe](../../superpowers/plans/2026-12-12-phase-1a-05-gia-han-doi-xe-tra-xe.md) | Các phụ lục, biên bản trả xe, khấu trừ cọc, hoàn tiền                                                            | Xong       |
| 6   | [Kiểm soát cho chủ tiệm](../../superpowers/plans/2026-12-13-phase-1a-06-kiem-soat.md)              | Hôm nay, cảnh báo, tiền cuối ngày, doanh thu và CSV, tra cứu, phạt nguội, xem nhật ký, cuốn hợp đồng             | Xong       |
| 7   | [Hoàn thiện trước khi dùng thật](../../superpowers/plans/2026-12-13-phase-1a-07-hoan-thien.md)     | Hiệu ứng Vitrea, tải lại app khi có bản mới, các việc về độ bền, sổ tay trước khi dùng thật                      | Xong       |

## Tính năng

| Mã                                      | Tính năng                        | Trạng thái |
| --------------------------------------- | -------------------------------- | ---------- |
| [F1a.01](F1a.01-dang-nhap-tai-khoan.md) | Đăng nhập và tài khoản           | Xong       |
| [F1a.02](F1a.02-ha-tang.md)             | Hạ tầng: CI, triển khai, sao lưu | Đang làm   |
| [F1a.03](F1a.03-xe-va-gia.md)           | Xe và giá                        | Xong       |
| [F1a.04](F1a.04-cai-dat-tiem.md)        | Cài đặt tiệm                     | Xong       |
| [F1a.05](F1a.05-khach-hang.md)          | Khách hàng                       | Xong       |
| [F1a.06](F1a.06-don-giu-lich-xe.md)     | Đơn giữ và lịch xe               | Xong       |
| [F1a.07](F1a.07-hop-dong.md)            | Hợp đồng                         | Xong       |
| [F1a.08](F1a.08-anh.md)                 | Ảnh                              | Xong       |
| [F1a.09](F1a.09-phu-luc.md)             | Phụ lục: gia hạn và đổi xe       | Xong       |
| [F1a.10](F1a.10-tra-xe.md)              | Trả xe                           | Xong       |
| [F1a.11](F1a.11-hom-nay-canh-bao.md)    | Hôm nay và cảnh báo              | Xong       |
| [F1a.12](F1a.12-tien-cuoi-ngay.md)      | Tiền cuối ngày và cuốn hợp đồng  | Xong       |
| [F1a.13](F1a.13-doanh-thu.md)           | Doanh thu                        | Xong       |
| [F1a.14](F1a.14-tra-cuu-nhat-ky.md)     | Tra phạt nguội và nhật ký        | Xong       |
| [F1a.15](F1a.15-hoan-thien.md)          | Hoàn thiện trước khi dùng thật   | Xong       |

## Ngoài code

| Việc                                                         | Trạng thái            |
| ------------------------------------------------------------ | --------------------- |
| [Mẫu hợp đồng giấy](../../hop-dong/mau-hop-dong.md) song ngữ | Bản nháp, chờ luật sư |

## Điều kiện dùng thật

Đã chốt ở §6.10 của tài liệu thiết kế. Các bước làm theo thứ tự ở [sổ tay trước khi dùng thật](../../runbook/truoc-khi-dung-that.md).

- [ ] Đã có license Vitrea.
- [ ] Đã xác minh các quy định về lưu ảnh giấy tờ: sự đồng ý của khách, việc ảnh nằm ở S3 Singapore, thời hạn lưu (§9).
- [ ] Sao lưu và khôi phục đã chạy thử.

Từ ngày đầu có ảnh giấy tờ thật, Production không còn là chỗ thử (§6.2).
