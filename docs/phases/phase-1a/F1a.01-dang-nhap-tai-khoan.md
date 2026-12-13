# F1a.01 Đăng nhập và tài khoản

**Trạng thái:** Xong

Chủ tiệm và nhân viên đăng nhập A2 trên điện thoại hoặc máy tính. Mỗi thiết bị là một phiên riêng. Chủ tiệm tạo tài khoản nhân viên, khóa tài khoản hay đặt lại mật khẩu. Khóa tài khoản có hiệu lực ngay ở request kế tiếp. Mọi thay đổi tài khoản được ghi vào nhật ký thao tác.

## Màn hình

| Mã           | Màn hình                           |
| ------------ | ---------------------------------- |
| `ADM-AUTH01` | Đăng nhập                          |
| `ADM-USER01` | Danh sách tài khoản (chỉ chủ tiệm) |
| `ADM-USER02` | Tạo, sửa tài khoản (chỉ chủ tiệm)  |

## Checklist

- [x] api: đăng nhập bằng cookie, phiên theo thiết bị, làm mới token có khoảng ân hạn, đăng xuất
- [x] api: tài khoản, CASL, nhật ký thao tác, lệnh tạo chủ tiệm đầu tiên
- [x] admin: khung giao diện theo Vitrea với màu nhấn đỏ, sáng và tối, i18n tiếng Việt
- [x] admin: đăng nhập, tự làm mới phiên, quản lý tài khoản
- [x] test: unit, e2e của api, component test của admin, Playwright trên stack Docker
- [x] kế hoạch 7: mất phản hồi làm mới token thì phiên vẫn còn (xem [F1a.15](F1a.15-hoan-thien.md)).
