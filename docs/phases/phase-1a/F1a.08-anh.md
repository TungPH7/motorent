# F1a.08 Ảnh

**Trạng thái:** Xong

Mỗi hợp đồng cần 7 loại ảnh:

- các mặt hợp đồng;
- hộ chiếu hoặc CCCD;
- xe phía trước, phía sau, bên trái, bên phải;
- đồng hồ km.

Đủ 7 loại thì nhãn "Thiếu ảnh" biến mất. Ảnh bằng lái hay IDP gắn với người lái, để lần thuê sau dùng lại.

A2 xử lý ảnh trên máy trước khi gửi:

- nén ảnh còn cạnh dài 1600 px;
- đọc giờ chụp từ EXIF, không có thì lấy giờ trên máy;
- cất ảnh vào hàng chờ trong IndexedDB của trình duyệt.

Mạng yếu thì A2 thử lại sau 5 giây, 15 giây, 1 phút, rồi 5 phút. Tải lại trang vẫn còn hàng chờ. Có mạng lại thì A2 gửi hết ngay. Api trả lỗi không nên thử lại (ảnh không phải JPEG, ảnh quá lớn) thì ảnh hiện lý do và nút "Bỏ ảnh". Mỗi ảnh có mã riêng do máy tạo, nên gửi lại một ảnh cũng không thành hai bản.

Ảnh hợp đồng và giấy tờ nằm ở bucket S3 riêng tư, mã hóa phía máy chủ. Muốn xem thì mở bằng link có chữ ký hết hạn sau 5 phút, và mỗi lần xem đều vào nhật ký. Ảnh dòng xe cho trang web nằm ở bucket công khai. Ảnh đầu tiên đang hiện là ảnh bìa; chủ tiệm có thể ẩn bớt ảnh khỏi trang web. CSP của A2 chỉ cho tải ảnh từ hai bucket (`PHOTO_ORIGINS`).

## Ảnh theo dịp

Mỗi ảnh gửi kèm dịp chụp (`ownerType`); loại ảnh phải thuộc dịp đó.

| Dịp (`ownerType`) | Gắn với         | Ảnh bắt buộc             | Ảnh không bắt buộc |
| ----------------- | --------------- | ------------------------ | ------------------ |
| `CONTRACT`        | hợp đồng        | 7 loại ở trên            |                    |
| `RETURN`          | hợp đồng        | 4 góc xe, đồng hồ km     | hư hỏng            |
| `SWAP_OLD`        | phụ lục đổi xe  | 4 góc xe cũ, đồng hồ km  | hư hỏng            |
| `SWAP_NEW`        | phụ lục đổi xe  | 4 góc xe mới, đồng hồ km |                    |
| `EXTENSION`       | phụ lục gia hạn |                          | tin nhắn với khách |
| `DRIVER`          | người lái       |                          | bằng lái hoặc IDP  |
| `BIKE_MODEL`      | dòng xe         |                          | ảnh dòng xe        |

Hàng chờ trên máy (IndexedDB phiên bản 2) cũng lưu dịp chụp; ảnh còn trong hàng chờ từ phiên bản 1 được gắn dịp theo loại ảnh khi trình duyệt nâng cấp. Lịch đánh dấu "Thiếu ảnh" khi còn thiếu ảnh bắt buộc ở bất kỳ dịp nào của hợp đồng.

## Màn hình

Không có màn hình riêng:

- danh sách ảnh nằm trong trang hợp đồng (`ADM-RENT02`): ảnh giao xe, ảnh trả xe, ảnh của từng phụ lục;
- ảnh trả xe còn có trong trang trả xe (`ADM-RENT06`);
- ảnh dòng xe nằm trong form dòng xe (`ADM-FLEET02`, chỉ chủ tiệm).

## Checklist

- [x] contracts: loại ảnh, 7 loại bắt buộc, giới hạn 5 MB, cạnh dài 1600 px, link xem 5 phút.
- [x] api, `StorageService`:
  - hai bucket, mã hóa AES256;
  - link ký cho trình duyệt.
- [x] api, `/photos`:
  - gửi ảnh (giới hạn 60 lần một phút, cùng mã thì trả lại ảnh cũ), xem danh sách, link xem, ẩn ảnh dòng xe;
  - nhật ký `PHOTO_VIEWED`.
- [x] hạ tầng:
  - S3Mock (`adobe/s3mock:5.2.3`) ở máy và trong stack;
  - IAM và hai bucket ở `docs/runbook/vps-setup.md` §13;
  - `PHOTO_ORIGINS` trong CSP của A2.
- [x] admin:
  - nén ảnh, đọc EXIF, hàng chờ IndexedDB chạy nền trong cả app;
  - nút chụp ảnh, danh sách ảnh bắt buộc, lớp xem ảnh;
  - ảnh dòng xe.
- [x] test:
  - e2e của api trên S3Mock;
  - test hàng chờ với `fake-indexeddb`;
  - Playwright: mất mạng khi gửi, tải lại trang, có mạng lại thì gửi tiếp; mở một ảnh riêng tư; ảnh dòng xe không vi phạm CSP.
- [x] kế hoạch 7: ảnh chỉ gửi dưới tên người chụp; đăng xuất khi còn ảnh chờ thì A2 hỏi trước (xem [F1a.15](F1a.15-hoan-thien.md)).
