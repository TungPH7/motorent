# F1a.05 Khách hàng

**Trạng thái:** Xong

Nhân viên tìm khách cũ theo tên, số điện thoại hay số giấy tờ trước khi thêm khách mới. Số điện thoại và số giấy tờ gõ theo cách nào cũng tìm ra: bỏ khoảng trắng, dấu gạch, số 0 đầu. Một số giấy tờ chỉ thuộc về một khách. Khách mới chỉ cần họ tên và số điện thoại; quốc tịch, giấy tờ, khách sạn và người liên hệ khẩn cấp ghi sau. Mỗi khách có một hay nhiều người lái, kèm hạng bằng (không bằng, A1, A), số bằng và ngày cấp. Nút "Khách tự lái" điền sẵn tên của khách.

## Màn hình

| Mã           | Màn hình                                                  |
| ------------ | --------------------------------------------------------- |
| `ADM-CUST01` | Khách: tìm, danh sách khách mới nhất                      |
| `ADM-CUST02` | Thêm và sửa khách, người lái, liên kết tới đơn giữ của họ |

Chủ tiệm và nhân viên đều mở được.

## Checklist

- [x] contracts: schema khách và người lái, khóa tìm theo số điện thoại và giấy tờ, 249 mã quốc gia
- [x] api: `GET`, `POST /customers`, `GET`, `PUT /customers/:id`, `POST /customers/:id/drivers`, `PUT /drivers/:id`; nhật ký thao tác; nhân viên được tạo và sửa
- [x] admin: ô tìm chờ người dùng ngừng gõ, tên nước theo tiếng Việt, form khách và người lái
- [x] test: unit, e2e của api, component test của admin, Playwright trên stack Docker
