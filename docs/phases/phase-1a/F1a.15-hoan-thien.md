# F1a.15 Hoàn thiện trước khi dùng thật

**Trạng thái:** Xong

Kế hoạch 7 không thêm màn hình mới. Nó sửa những chỗ dễ hỏng khi tiệm dùng thật: mạng yếu trên điện thoại, nhiều người dùng chung một máy, bản mới được triển khai khi trang còn mở, số dán từ chỗ khác. Nó cũng thêm hiệu ứng của Vitrea và sổ tay trước khi dùng thật.

## Tiền và dữ liệu khi mạng yếu

- **Chốt tiền:** mỗi khoản thu và mỗi dòng cọc tiền mặt ghi lại lần chốt đã lấy nó. Một khoản lưu xong chậm hơn lúc chốt (giờ của nó trước lúc chốt) sẽ vào lần chốt sau, không bị sót.
- **Lần chốt rỗng:** không có tiền mặt nào, đếm 0 và không nhận tiền từ chủ tiệm thì không chốt được (`CASH_NOTHING_TO_CLOSE`), và nút "Chốt tiền" bị tắt.
- **Gửi lại khi lần đầu còn đang lưu:** lập hợp đồng, gia hạn, đổi xe, trả xe nhận lại đúng bản đã lưu (`200`), không báo lỗi giả.
- **Khoản thu thêm có `requestId`:** mất phản hồi rồi bấm "Ghi khoản thu" lần nữa thì vẫn chỉ có một khoản thu.
- **Phiên đăng nhập:** mất phản hồi làm mới token thì lần làm mới sau vẫn được, người dùng không bị đăng xuất. Token cũ hơn nữa quay lại thì phiên bị thu hồi như trước.

## Ảnh và đăng xuất

- Mỗi ảnh trong hàng chờ ghi người chụp; hàng chờ chỉ gửi ảnh của người đang đăng nhập.
- Đăng xuất khi còn ảnh chưa gửi: A2 hỏi "Còn N ảnh chưa gửi", với hai nút "Ở lại" và "Vẫn đăng xuất". Ảnh nằm lại trên máy và gửi khi người đó đăng nhập lại.
- Nút chụp ảnh chỉ bật khi đã biết ai đang đăng nhập.

## Bản mới

Mỗi bản build có một số bản, và A2 phát file `/version.json`. Trang đang mở hỏi lại mỗi 5 phút, khi được mở lại trên màn hình, và khi có mạng lại. Gặp số bản khác thì A2 hiện dải "Có bản mới của trang quản lý." với nút "Tải lại". A2 không tự tải lại, vì có thể người dùng đang nhập dở.

## Nhập liệu và màn hình

- **Ô tiền:** dán "150.000,00 đ" hay "150,000.00" ra 150.000 đ. Xóa một chữ số của "150.000" vẫn còn 15.000 đ. Gõ thừa một dấu sau phần thập phân ("3,4,") thì dấu đó bị bỏ.
- **Xe điện:** mọi chỗ ghi "Mức pin" thay cho "Mức xăng".
- **Hôm nay:** cảnh báo không tải được thì báo lỗi và có nút "Thử lại", không ẩn thẻ.
- **Cuốn hợp đồng:** khi chưa có cuốn nào, trang giải thích cuốn dùng để làm gì.
- **Danh sách hợp đồng và nhật ký:**
  - trên điện thoại, bộ lọc gập lại và ghi số bộ lọc đang bật;
  - "Bỏ lọc", đổi tab hay bấm Back thì form tra cứu trống lại;
  - câu báo danh sách bị cắt lấy số từ giới hạn, và chỉ nói "mới nhất" ở tab xếp mới trước.
- **Tra phạt nguội:** có quốc tịch và loại giấy tờ của khách.
- **Nhật ký:**
  - mã (trạng thái, hình thức thu…) hiện bằng chữ;
  - object hiện thành các dòng con;
  - danh sách nối bằng "và";
  - bản ghi không có tên chỉ hiện loại của nó.
- **Tải CSV:** link tải giữ một phút, để Safari kịp đọc file.

## Hiệu ứng (Vitrea)

| Hiệu ứng     | Ở đâu            | Cách chạy                                                         |
| ------------ | ---------------- | ----------------------------------------------------------------- |
| Card hiện ra | mọi card         | nổi lên, lớn dần và mở viền trong 400 ms; card sau chậm hơn 40 ms |
| Dòng hiện ra | dòng danh sách   | nổi lên 6 px trong 400 ms; dòng sau chậm hơn 30 ms                |
| Khung app    | thanh trên, dock | trượt vào một lần khi mở A2 (900 ms)                              |
| Hộp thoại    | mọi hộp thoại    | lớn dần từ 97 % và rõ dần (250 ms)                                |
| Thông báo    | toast            | nổi lên từ dưới (250 ms)                                          |
| Đếm số       | tổng doanh thu   | đếm tới số mới trong 1,1 giây                                     |

Thời lượng ngắn hơn bản demo của Vitrea, vì nhân viên mở các trang này hàng chục lần mỗi ngày. Máy bật "giảm chuyển động" thì không còn chuyển động nào.

## Hạ tầng và sổ tay

- **Sao lưu đêm** chạy bằng systemd timer lúc 03:00 giờ Việt Nam, đồng hồ VPS đặt múi giờ nào cũng được. VPS tắt đúng giờ đó thì bản sao lưu chạy bù khi bật lại. Cách cài: mục 7 của [vps-setup.md](../../runbook/vps-setup.md).
- **[Sổ tay trước khi dùng thật](../../runbook/truoc-khi-dung-that.md):**
  - điều kiện dùng thật;
  - xóa dữ liệu thử;
  - tạo tài khoản;
  - nhập dữ liệu thật của tiệm;
  - bỏ basic auth của A2 và A3;
  - thử trên điện thoại thật;
  - theo dõi tuần đầu.

## Checklist

- [x] api: cột `cash_closing_id` trên khoản thu và dòng cọc, có migration gắn dòng cũ; `CASH_NOTHING_TO_CLOSE`; tìm lại `requestId` sau khi khóa; `payments.request_id`; làm mới lại phiên khi gặp token trước đó; `contract.vehicle.type`, `contract.customer.nationality`.
- [x] admin: hàng chờ ảnh theo người chụp và hộp thoại khi đăng xuất; dải "Có bản mới"; đọc số dán vào; "Mức pin"; các sửa ở Hôm nay, Cuốn hợp đồng, danh sách hợp đồng, nhật ký, tra phạt nguội, CSV; hiệu ứng Vitrea.
- [x] hạ tầng: `infra/systemd/motorent-backup.{service,timer}`, test bằng `systemd-analyze` chạy trong CI; sổ tay trước khi dùng thật.
- [x] test:
  - e2e của api: khoản lưu muộn vào lần chốt sau, lần chốt rỗng, hai bản sao gửi cùng lúc (hợp đồng, khoản thu, gia hạn, đổi xe, trả xe);
  - unit: phiên khi mất phản hồi;
  - test của admin cho từng thay đổi;
  - Playwright: khoản thu gửi lại chỉ ghi một lần, hỏi khi đăng xuất còn ảnh chờ, mời tải lại khi có bản mới.
