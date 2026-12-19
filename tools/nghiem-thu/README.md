# Chụp lại ảnh cho bộ nghiệm thu

Script này chụp lại toàn bộ ảnh của [bộ kịch bản nghiệm thu](../../docs/nghiem-thu/README.md). Dùng khi giao diện A1 hoặc A2 đổi và ảnh trong bộ đã cũ.

Script không chạm vào Production hay Postgres dev. Nó dựng một bản chạy thử riêng trên máy, tên `motorent-guide`, rồi:

1. xoá sạch dữ liệu cũ của bản chạy thử;
2. sinh mật khẩu ngẫu nhiên mới cho Postgres, cho khoá ký phiên đăng nhập và cho hai tài khoản `chu`, `lan`;
3. tạo tài khoản chủ tiệm `chu`;
4. vẽ ảnh xe và giấy tờ giả để tải lên;
5. đóng vai chủ tiệm, nhân viên và khách, nhập đúng [dữ liệu mẫu](../../docs/nghiem-thu/du-lieu-mau.md) và chụp ảnh ở từng bước.

Mật khẩu chỉ dùng cho bản chạy thử, nằm trong `tools/nghiem-thu/.out/secrets/`. Git bỏ qua thư mục `.out/`, nên mật khẩu không bao giờ vào repo.

## Cần có

- Docker đang chạy.
- Đã chạy `pnpm install` ở gốc repo.
- Trình duyệt của Playwright. Nếu chưa có, cài bằng `pnpm --filter @motorent/nghiem-thu exec playwright install chromium`.
- Cổng `127.0.0.1:8080`, `3000` và `9090` đang trống. Nếu bản chạy ở máy `motorent-local` đang bật thì dừng trước: `docker compose -p motorent-local stop`.

## Chạy

Chạy từ gốc repo, trong Git Bash trên Windows hoặc terminal trên macOS, Linux.

1. Lần đầu, hoặc khi code đã đổi từ lần build trước, build 4 image `local/motorent-*:guide` từ code hiện tại rồi chụp:

   ```bash
   bash tools/nghiem-thu/run.sh --build
   ```

   Các lần sau, nếu code không đổi thì bỏ `--build`.

2. Xem ảnh thô trong `tools/nghiem-thu/.out/raw/`.
3. Chuyển sang WebP và ghi đè ảnh trong `docs/nghiem-thu/anh/`:

   ```bash
   node tools/nghiem-thu/to-webp.mjs
   ```

   Muốn ghi ra chỗ khác để so sánh trước thì thêm thư mục đích, ví dụ `node tools/nghiem-thu/to-webp.mjs tools/nghiem-thu/.out/webp`.

4. Xong việc thì dừng bản chạy thử bằng `bash tools/nghiem-thu/run.sh stop`. Muốn xoá luôn dữ liệu thử thì dùng `down` thay cho `stop`.

Sau khi chụp, bản chạy thử vẫn bật để bạn tự xem: A2 ở <http://127.0.0.1:8080> (tài khoản `chu`, mật khẩu trong `.out/secrets/owner-password`), A1 ở <http://127.0.0.1:3000>.

## Thời gian

Cả lần chạy, gồm dựng lại dữ liệu trống và chụp 85 ảnh, mất khoảng 4 phút. Con số này đo trên một máy Windows 10 khi đã có sẵn image. Trong đó có tới 1 phút chờ trước bước đổi xe, để tiền gia hạn được thu ở phút trước lần đổi xe (xem ghi chú "Theo xe" ở [kịch bản 10](../../docs/nghiem-thu/10-doanh-thu-tra-cuu-nhat-ky.md)).

Có `--build` thì cộng thêm thời gian build image. Lần đầu build có thể mất vài phút đến hơn chục phút.

## Các phần

Các phần chạy theo thứ tự, vì phần sau dùng dữ liệu phần trước tạo ra. Không chạy lẻ một phần trên dữ liệu trống được.

| File                       | Kịch bản   | Nội dung                                                    |
| -------------------------- | ---------- | ----------------------------------------------------------- |
| `part1-setup.mjs`          | 01, 02, 03 | Chủ tiệm đăng nhập, thêm nhân viên, cài đặt tiệm, xe và giá |
| `part2-holds.mjs`          | 01, 04, 05 | Nhân viên trên điện thoại, khách hàng, đơn giữ, lịch xe     |
| `part3-contracts.mjs`      | 06         | Hợp đồng từ đơn giữ, khách vãng lai, hợp đồng đã quá hạn    |
| `part4-today-cash.mjs`     | 07         | Trang Hôm nay, nhân viên chốt két thiếu, chủ tiệm xác nhận  |
| `part5-addenda-return.mjs` | 08, 09     | Gia hạn, đổi xe, trả xe trễ 3 giờ và mất mũ                 |
| `part6-reports.mjs`        | 10         | Doanh thu và file CSV, tra cứu phạt nguội, nhật ký          |
| `part7-a1.mjs`             | 11         | Trang web A1 trên máy tính và điện thoại                    |

Các file dùng chung:

- `lib.mjs`: đăng nhập, mở trình duyệt, chụp và tô viền chỗ cần chú ý;
- `paths.mjs`: các thư mục trong `.out/`;
- `make-photos.mjs`: vẽ ảnh giả;
- `to-webp.mjs`: chuyển ảnh sang WebP.

## Khi script dừng giữa chừng

Script tự kiểm tra kết quả ở nhiều bước, ví dụ tổng doanh thu phải ra 1.550.000 đ. Nếu dừng ở một bước kiểm tra, thường là vì giao diện đổi chữ hay đổi vị trí, hoặc quy tắc tính tiền đã đổi. Khi đó sửa script, và nếu số tiền đổi thì sửa cả [dữ liệu mẫu](../../docs/nghiem-thu/du-lieu-mau.md) cùng các kịch bản liên quan.

Ngày giờ trong ảnh là ngày chạy script. Chụp lại vào hôm khác thì ảnh khác ảnh cũ, dù giao diện không đổi. Vì vậy chỉ thay ảnh trong repo khi giao diện thật sự đổi: mỗi lần thay là thêm khoảng 3 MB vào lịch sử git.
