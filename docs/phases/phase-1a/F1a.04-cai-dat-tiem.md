# F1a.04 Cài đặt tiệm

**Trạng thái:** Xong

Chủ tiệm sửa tên tiệm, tên ngắn, số điện thoại, địa chỉ, email và giờ mở cửa từng ngày trong A2; không chỗ nào viết cứng tên tiệm (§6.9). Phí giao xe là cài đặt: miễn phí trong một khoảng cách, xa hơn thì tính theo km, phần lẻ từ 500 m tính tròn 1 km (§6.3.2); màn hình có dòng ví dụ tính sẵn. Chủ tiệm tự đặt bảng phí (mất mũ, mất chìa khóa…) và quản lý các cơ sở. Cơ sở còn xe đang dùng thì không ngừng dùng được.

## Màn hình

| Mã          | Màn hình                                         |
| ----------- | ------------------------------------------------ |
| `ADM-SET01` | Cài đặt: thông tin tiệm, giờ mở cửa, phí giao xe |
| `ADM-SET02` | Bảng phí                                         |
| `ADM-SET03` | Cơ sở                                            |

Cả ba màn hình chỉ chủ tiệm mở được.

## Checklist

- [x] contracts: phí giao xe, schema cài đặt tiệm, giờ mở cửa, bảng phí, cơ sở
- [x] api: `GET`, `PUT /settings`, bảng phí, cơ sở; nhật ký thao tác cho mọi thay đổi; giới hạn đăng nhập đặt được bằng biến môi trường
- [x] admin: ô tiền, ô số, ô ngày dùng chung; ba màn hình Cài đặt; thông báo hết phiên ở trang đăng nhập
- [x] test: unit, e2e của api, component test của admin, Playwright trên stack Docker
