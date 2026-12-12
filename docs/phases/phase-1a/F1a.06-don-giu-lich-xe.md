# F1a.06 Đơn giữ và lịch xe

**Trạng thái:** Xong

Khách hỏi xe qua tin nhắn, nhân viên giữ xe cho khách: chọn khách (hay thêm khách mới ngay trong form), chọn xe, giờ nhận và giờ trả. Mọi giờ đều là giờ Đà Nẵng, máy đặt múi giờ nào cũng vậy. Trước khi lưu, A2 hỏi api xem xe có bận không: trùng đơn khác hay xe đang bảo dưỡng thì hiện cảnh báo, nhân viên chọn "Vẫn giữ xe" hay "Sửa lại". Giao tận nơi thì A2 tính quãng đường từ cơ sở của xe tới địa chỉ khách qua Google Routes (đường ô tô). Chưa có khóa hoặc dịch vụ lỗi thì nhân viên tự nhập số km. Giá xem trước là giá niêm yết cộng phí giao; số tiền thật ghi khi lập hợp đồng. Đơn quá giờ nhận được đánh dấu. Lịch xe cho xem từng tuần, mỗi xe một làn; chạm chỗ trống để giữ xe ngày đó.

## Màn hình

| Mã           | Màn hình                                                       |
| ------------ | -------------------------------------------------------------- |
| `ADM-HOLD01` | Đơn giữ: tab Đang giữ và Đã hủy, lọc theo khách                |
| `ADM-HOLD02` | Giữ xe và sửa đơn: khách, xe, giờ, giao xe, giá xem trước, hủy |
| `ADM-CAL01`  | Lịch xe theo tuần                                              |

Chủ tiệm và nhân viên đều mở được. Trên điện thoại, thanh dưới có Hôm nay, Lịch xe, Đơn giữ, Khách; các mục khác nằm trong "Thêm".

## Checklist

- [x] contracts: schema đơn giữ, kiểm tra trùng lịch, lịch xe, ước tính quãng đường; hàm trùng khoảng giờ và quá giờ nhận
- [x] api: `/holds` (danh sách, xem, kiểm tra, tạo, sửa, hủy), `GET /calendar`, `POST /delivery/estimate` (giới hạn 10 lần một phút); khóa bản ghi của xe trong lúc lưu, để hai người không cùng giữ một khoảng giờ mà không thấy cảnh báo; khóa Google Routes không bắt buộc (`docs/runbook/vps-setup.md` §12)
- [x] admin: ô ngày giờ theo giờ tiệm, chọn khách, giao xe, giá xem trước, cảnh báo trùng, hộp thoại hủy, lịch xe, mục "Thêm" trên điện thoại
- [x] test: unit, e2e của api, component test của admin chạy ở múi giờ New York, Playwright trên stack Docker (gồm máy đặt giờ London và nhân viên ở khổ 375 px)
