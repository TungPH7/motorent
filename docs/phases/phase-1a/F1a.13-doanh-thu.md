# F1a.13 Doanh thu

**Trạng thái:** Xong

Doanh thu là tiền thực thu, tính theo ngày thu: tiền mặt, chuyển khoản và phần cọc bị trừ, trừ đi các khoản trả lại. Tiền cọc nhận và hoàn không tính vào doanh thu; trang ghi chúng riêng (nhận, trừ, hoàn).

Chủ tiệm xem theo:

- các ngày của một tháng;
- các tháng của một năm;
- các năm.

Mỗi kỳ có tổng, rồi tách theo tiền mặt, chuyển khoản, trừ vào cọc. Trang cũng chia doanh thu theo xe (chiếc xe khách đang đi lúc thu) và theo người thu. Kỳ đang xem nằm trên thanh địa chỉ.

**Xuất CSV** (theo tháng hoặc năm, tối đa 366 ngày):

- các khoản thu: giờ, số hợp đồng, khách, biển số, khoản, hình thức, số tiền, ngoại tệ, người thu, ghi chú;
- giảm giá, phụ thu và trả lại: giờ, số hợp đồng, khách, loại, khoản, số tiền, lý do, người làm.

File CSV theo RFC 4180, có BOM để Excel đọc đúng tiếng Việt. Ô bắt đầu bằng `=`, `+`, `-`, `@` được thêm dấu `'` để Excel không chạy như công thức. Giờ ghi theo giờ Đà Nẵng.

Danh sách "Giảm giá, phụ thu, trả lại" của kỳ lọc được theo nhân viên.

## Màn hình

| Mã          | Màn hình             | Đường dẫn  |
| ----------- | -------------------- | ---------- |
| `ADM-REV01` | Doanh thu (chủ tiệm) | `/revenue` |

## Checklist

- [x] contracts: `bucketOf`, `periodRange`, `periodBuckets`, `summarizeRevenue`, schema doanh thu, khoản thu, giảm giá và phụ thu.
- [x] api: `GET /revenue`, `GET /revenue/payments`, `GET /revenue/adjustments`, chỉ chủ tiệm.
- [x] admin: trang Doanh thu, `lib/csv` (`toCsv`, `downloadCsv`), mục "Doanh thu" trên menu của chủ tiệm.
- [x] test: test của contracts cho nhóm ngày, tháng, năm; e2e của api (khoản âm, trừ cọc, theo xe sau khi đổi xe, quyền); test của CSV (dấu phẩy, ngoặc kép, xuống dòng, công thức); test MSW của trang; Playwright: chủ tiệm xuất CSV khoản thu và thấy hợp đồng vừa lập, nhân viên không vào được.
