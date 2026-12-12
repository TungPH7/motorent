# F1a.03 Xe và giá

**Trạng thái:** Xong

Chủ tiệm khai báo các dòng xe với 4 mức giá (ngày, tuần, tháng, giờ) và tiền cọc, rồi từng chiếc xe: biển số, dòng xe, cơ sở, màu, ngày mua, hạn bảo hành, số km, trạng thái kỹ thuật. Form dòng xe có phần Thử tính giá: tổng tiền cho 1 đến 30 ngày, tính bằng đúng quy tắc giá dùng chung ở `packages/contracts` (§6.3.2), kể cả trần giá. Biển số gõ theo kiểu nào cũng được nhận ra là một xe. Nhân viên xem được danh sách xe và chỉ đổi được một thứ: xe đang bảo dưỡng hay không. Mọi thay đổi được ghi vào nhật ký thao tác.

## Màn hình

| Mã            | Màn hình                                                            |
| ------------- | ------------------------------------------------------------------- |
| `ADM-FLEET01` | Danh sách xe theo dòng xe (chủ tiệm và nhân viên)                   |
| `ADM-FLEET02` | Thêm, sửa dòng xe, có Thử tính giá (chỉ chủ tiệm)                   |
| `ADM-FLEET03` | Thêm, sửa xe (chủ tiệm); xem xe và bật "Đang bảo dưỡng" (nhân viên) |

## Checklist

- [x] contracts: tính tiền thuê theo mốc ngày, tuần, tháng, có trần giá và giờ lẻ; phí trả trễ; schema dòng xe, xe, biển số
- [x] api: dòng xe, xe, `GET /fleet`; biển số trùng bị chặn dù gõ khác kiểu; không ngừng dùng dòng xe còn xe đang dùng; nhân viên chỉ đổi trạng thái kỹ thuật
- [x] admin: màn hình Xe, form dòng xe đổi thông số theo loại xe, Thử tính giá, form xe ẩn ô cơ sở khi chỉ có một cơ sở
- [x] test: unit, e2e của api, component test của admin, Playwright trên stack Docker
