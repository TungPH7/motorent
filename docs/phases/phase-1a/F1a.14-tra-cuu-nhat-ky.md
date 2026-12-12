# F1a.14 Tra phạt nguội và nhật ký

**Trạng thái:** Xong

## Tra phạt nguội

Giấy phạt nguội ghi biển số và thời điểm. Nhân viên hay chủ tiệm nhập hai thông tin đó; biển số viết hoa hay thường, có dấu cách hay gạch đều được.

A2 tìm mọi xe từng mang biển số đó, kể cả xe đã ngừng dùng, rồi tìm hợp đồng đang cho thuê xe đó lúc ấy. Đổi xe giữa chừng cũng được tính: xe nào khách đang đi lúc ấy thì hợp đồng đó hiện ra.

Kết quả cho thấy:

- số hợp đồng và biển số;
- khách, giấy tờ, điện thoại;
- người lái;
- thời gian thuê và người lập.

Không tìm thấy thì A2 nói rõ: không có xe mang biển số này, hoặc lúc đó xe không cho thuê.

Biển số chỉ phải duy nhất giữa các xe đang dùng. Xe đã ngừng dùng nhường biển số cho xe mới.

## Nhật ký

Chủ tiệm xem ai làm gì, lúc nào, giá trị cũ và mới. Lọc được theo người làm, loại bản ghi, việc làm, khoảng ngày. Mỗi lần tải 50 dòng, bấm "Xem thêm" để tải tiếp.

Mỗi dòng có tên dễ đọc của bản ghi: số hợp đồng, tên khách, biển số, tên người lái... Bản ghi có trang riêng thì có liên kết. "Xem thay đổi" liệt kê các trường đã đổi, cũ → mới. Phần hiện ra theo cách của tiệm:

- bỏ các trường kỹ thuật (`id`, giờ tạo, giờ sửa, `requestId`);
- giờ theo giờ Đà Nẵng;
- có hay không thay cho true, false.

Trang hợp đồng có nút "Lịch sử sửa" (chỉ chủ tiệm), mở nhật ký của riêng hợp đồng đó.

## Màn hình

| Mã            | Màn hình           | Đường dẫn      |
| ------------- | ------------------ | -------------- |
| `ADM-LOOK01`  | Tra phạt nguội     | `/lookup/fine` |
| `ADM-AUDIT01` | Nhật ký (chủ tiệm) | `/audit`       |

## Checklist

- [x] contracts: `fineLookupQuerySchema`, `fineLookupResponseSchema`, `auditLogQuerySchema`, `auditLogPageSchema`.
- [x] api: `GET /lookup/fine`; cột `active_plate_key` (biển số duy nhất giữa xe đang dùng); `GET /audit-logs` có con trỏ trang và tên dễ đọc của bản ghi.
- [x] admin: trang Tra phạt nguội, trang Nhật ký, nút "Lịch sử sửa" trên trang hợp đồng, mục menu.
- [x] test: e2e của api (biển số cũ của xe đã ngừng dùng, sau khi đổi xe, lúc xe không cho thuê, lọc và trang của nhật ký, tên bản ghi); test MSW của cả hai trang và nút lịch sử; Playwright: chủ tiệm tra phạt nguội và mở lịch sử sửa của hợp đồng.
