# Trước khi dùng thật

Làm một lần, theo thứ tự, ngay trước ngày tiệm bắt đầu nhập hợp đồng thật vào A2. Từ lúc đó Production có dữ liệu và ảnh giấy tờ thật, nên không còn là chỗ thử (spec §6.2).

Cần làm xong trước: [Cài Motorent lên VPS](vps-setup.md), đủ các mục, kể cả lần triển khai đầu.

## 1. Điều kiện dùng thật

Đã chốt ở spec §6.10. Thiếu điều kiện nào thì chưa dùng thật.

- [ ] Đã có license Vitrea.
- [ ] Đã xác minh các quy định về lưu ảnh giấy tờ (spec §9): cách xin sự đồng ý của khách, việc ảnh nằm ở S3 Singapore, thời hạn lưu.
- [ ] Sao lưu và khôi phục đã chạy thử trên VPS, theo mục "Thử khôi phục" của [backup-restore.md](backup-restore.md), và kết quả đã ghi vào đó.
- [ ] Timer sao lưu đêm đã chạy ít nhất một lần: S3 có bản `-nightly.dump`, và Hôm nay của chủ tiệm không báo "Sao lưu không chạy".

## 2. Xóa dữ liệu và ảnh thử trên Production

**Chỉ làm bước này khi Production chưa có dữ liệu thật.** Nó xóa mọi hợp đồng, khách, xe, tài khoản và nhật ký.

Bỏ qua bước này nếu Production chưa từng được dùng để thử.

1. Sao lưu, phòng khi xóa nhầm. Chạy bằng user `motorent`:

   ```bash
   /opt/motorent/current/infra/scripts/backup-db.sh manual
   ```

2. Dừng api, rồi làm trống database:

   ```bash
   cd /opt/motorent/current/infra
   export ENV_FILE=/opt/motorent/.env.production IMAGE_TAG="$(cat /opt/motorent/current-tag)"
   set -a; source "$ENV_FILE"; set +a
   docker compose -p motorent -f compose.yaml stop api
   docker compose -p motorent -f compose.yaml exec postgres \
     psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
     --command 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'
   ```

3. Tạo lại các bảng, rồi bật lại api:

   ```bash
   docker compose -p motorent -f compose.yaml run --rm migrate
   docker compose -p motorent -f compose.yaml up -d --wait api
   ```

4. Xóa ảnh thử trong **AWS Console**, vì key của api chỉ được ghi và đọc, không được xóa. Tên hai bucket ảnh nằm trong `/opt/motorent/.env.production`: `S3_PRIVATE_BUCKET` và `S3_PUBLIC_BUCKET`.
   - mở bucket `S3_PRIVATE_BUCKET`, bấm **Empty**;
   - mở bucket `S3_PUBLIC_BUCKET`, xóa thư mục `bike-models/`.

   **Không bao giờ bấm Empty trên bucket sao lưu** (`BACKUP_BUCKET` trong `/opt/motorent/.env.backup`). Nếu bucket ảnh riêng tư cũng là bucket sao lưu, thì không bấm Empty: chỉ xóa các thư mục ảnh, chừa thư mục `db/` (bản sao lưu vừa tạo ở bước 1 nằm ở đó).

5. Kiểm tra: mở A2 thì thấy trang đăng nhập. Tài khoản cũ không còn đăng nhập được.

## 3. Tạo tài khoản

1. Tạo tài khoản chủ tiệm bằng lệnh ở mục 10 của [vps-setup.md](vps-setup.md) (`pnpm user:create-owner`). Mật khẩu gõ tay, không ghi vào file hay lịch sử lệnh.
2. Chủ tiệm đăng nhập A2, vào **Người dùng**, tạo tài khoản cho từng nhân viên.
3. Mỗi nhân viên đăng nhập một lần trên chính điện thoại của mình.

## 4. Nhập dữ liệu thật của tiệm

Chủ tiệm nhập trong A2 (spec §9, "dữ liệu thật của tiệm"):

- [ ] **Cài đặt:** tên tiệm, địa chỉ, giờ mở cửa từng ngày, mức cọc, phí giao theo km.
- [ ] **Cơ sở và điểm giao nhận.**
- [ ] **Dòng xe:** 4 mức giá (ngày, tuần, tháng, giờ), hạng bằng cần có, ảnh dòng xe.
- [ ] **Xe:** biển số, số km hiện tại (đọc trên đồng hồ), xe mua mới hay cũ.
- [ ] **Bảng phí:** mất mũ, mất áo mưa, hư hỏng thường gặp.
- [ ] **Cuốn hợp đồng:** nhập ngay khi tiệm có cuốn in số sẵn, để A2 báo số bị bỏ qua.

## 5. Bỏ basic auth của A2 và A3

A2 và A3 đã có đăng nhập riêng (spec §6.2). Web (A1) cũng đã bỏ basic auth ngày 30/12/2026 theo yêu cầu của chủ tiệm, và vẫn giữ `noindex` tới khi ra mắt: người có link xem được, Google thì không.

**Đã làm ngày 29/12/2026.** Bản cũ của file nằm ở `/root/motorent.caddy.bak-20261229` trên VPS; chép lại rồi nạp Caddy là có lại cổng. Bản trước khi bỏ cổng của web là `/root/motorent.caddy.bak-20261230`.

1. Trong `/etc/caddy-shared/sites.d/motorent.caddy`, xóa khối `basic_auth { … }` của `motorent-admin.t2g.io.vn` và `motorent-api.t2g.io.vn`.
2. Nạp lại Caddy:

   ```bash
   docker exec caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
   ```

3. Kiểm tra từ máy của bạn: `curl -I https://motorent-admin.t2g.io.vn/` trả `200`, không còn `401`.

## 6. Thử trên điện thoại thật

Thử trên một iPhone (Safari) và một máy Android (Chrome), bằng tài khoản nhân viên. Dùng một khách tên "THỬ" và một xe thật.

- [ ] Đăng nhập; trang Hôm nay hiện ra.
- [ ] Lập một hợp đồng, chụp đủ ảnh bắt buộc.
- [ ] Tắt mạng, chụp thêm một ảnh: ảnh nằm chờ. Bật mạng: ảnh tự gửi.
- [ ] Thu thêm một khoản, rồi trả xe.
- [ ] Mở **Tiền cuối ngày**, đếm và chốt két.
- [ ] Chủ tiệm xác nhận lần chốt.
- [ ] Ghi chú vào hợp đồng thử "Hợp đồng thử trước khi dùng thật". Nhật ký vẫn giữ mọi lần thử, đúng như thiết kế.

Muốn Production không còn dấu vết của lần thử này thì làm bước 6 trước bước 2.

## 7. Theo dõi tuần đầu

- **Mỗi sáng**, chủ tiệm mở Hôm nay:
  - không có "Sao lưu không chạy";
  - các lần chốt tiền đã được xác nhận.
- **Sao lưu đêm:** `journalctl -u motorent-backup -n 20` trên VPS.
- **Lỗi của api:** `docker compose -p motorent -f compose.yaml logs --since 24h api | grep -i error`.
- **Dung lượng VPS:** `df -h` và `docker system df`, mỗi tuần một lần.

Gặp lỗi khi đang dùng: ghi lại giờ, màn hình, việc đang làm, rồi báo người làm. Đừng xóa dữ liệu để "thử lại".
