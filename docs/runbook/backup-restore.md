# Sao lưu và khôi phục database

## Sao lưu

- **Khi nào:**
  - mỗi đêm lúc 03:00 giờ Việt Nam, qua systemd timer (`infra/systemd/motorent-backup.timer`);
  - trước mỗi lần triển khai, trước migration (`deploy.sh`). Sao lưu lỗi thì không chạy migration.
- **Ở đâu:** `s3://$BACKUP_BUCKET/db/motorent-<UTC yyyymmddTHHMMSSZ>-<nhãn>.dump`. Nhãn là `nightly`, `pre-<sha>` hoặc `manual`.
- **Định dạng:** `pg_dump -Fc`, khôi phục bằng `pg_restore`.
- **Bảo vệ:** bucket riêng tư, mã hóa SSE-S3 (`AES256`); lifecycle xóa sau 30 ngày (spec §6.2).
- **Log:** `journalctl -u motorent-backup`.
- **Theo dõi:** tải lên xong, script ghi một dòng vào bảng `backup_runs`. Quá 26 giờ không có dòng mới thì trang Hôm nay của chủ tiệm báo sao lưu chưa chạy.

Sao lưu tay, bằng user `motorent`:

```bash
/opt/motorent/current/infra/scripts/backup-db.sh manual
```

Script in key vừa tạo, ví dụ `backup: s3://<bucket>/db/motorent-20261213T020000Z-manual.dump (11833 bytes)`.

Xem các bản đang có:

```bash
set -a; source /opt/motorent/.env.backup; set +a
docker run --rm --env AWS_ACCESS_KEY_ID --env AWS_SECRET_ACCESS_KEY --env AWS_REGION \
  amazon/aws-cli:2.43.5 s3 ls "s3://$BACKUP_BUCKET/db/"
```

## Thử khôi phục

`restore-check.sh` tải một bản về, khôi phục vào một Postgres tạm không có mạng, in số dòng của `users`, `sessions`, `audit_logs`, rồi xóa hết. Script không đụng tới stack đang chạy.

```bash
/opt/motorent/current/infra/scripts/restore-check.sh db/motorent-20261213T020000Z-manual.dump
```

Kết quả đúng: in ba dòng số, `users` ≥ 1.

Thử khôi phục một lần là điều kiện để Phase 1a dùng thật (spec §6.10). Ghi lại mỗi lần thử:

| Ngày giờ (giờ VN) | Key                                                                         | Kết quả                                                                                  | Người thử |
| ----------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------- |
| 2026-12-12 02:00  | `db/motorent-20261211T190049Z-manual.dump` (stack ở máy, S3 giả lập S3Mock) | Khôi phục được: users 11, sessions 20, audit_logs 11. Chưa phải lần thử trên Production. | Claude    |
|                   |                                                                             |                                                                                          |           |

## Khôi phục thật (khi mất dữ liệu)

Thay dữ liệu đang có bằng một bản sao lưu. Làm bằng user `motorent` trên VPS.

1. Chọn key, rồi chạy `restore-check.sh <key>` trước để chắc bản đó dùng được.
2. Dừng api và admin, để không ai ghi thêm:

   ```bash
   cd /opt/motorent/current/infra
   export ENV_FILE=/opt/motorent/.env.production IMAGE_TAG="$(cat /opt/motorent/current-tag)"
   set -a; source "$ENV_FILE"; set +a
   docker compose -p motorent -f compose.yaml stop api admin
   ```

3. Sao lưu trạng thái hiện tại, phòng khi cần quay lại: `./scripts/backup-db.sh before-restore`.
4. Tải bản cần khôi phục, tạo lại database trống rồi nạp vào. Phải tạo lại database: `pg_restore --clean` chỉ xóa những bảng có trong bản sao lưu, nên bảng của migration mới hơn sẽ còn lại và lệch với bảng `_prisma_migrations` cũ.

   ```bash
   work="$(mktemp -d)" && chmod 755 "$work"
   set -a; source /opt/motorent/.env.backup; set +a
   docker run --rm --volume "$work:/backup" --env AWS_ACCESS_KEY_ID --env AWS_SECRET_ACCESS_KEY \
     --env AWS_REGION amazon/aws-cli:2.43.5 s3 cp "s3://$BACKUP_BUCKET/<key>" /backup/db.dump
   docker compose -p motorent -f compose.yaml exec -T postgres \
     dropdb --username "$POSTGRES_USER" --force "$POSTGRES_DB"
   docker compose -p motorent -f compose.yaml exec -T postgres \
     createdb --username "$POSTGRES_USER" --owner "$POSTGRES_USER" "$POSTGRES_DB"
   docker compose -p motorent -f compose.yaml exec -T postgres \
     pg_restore --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --no-owner --exit-on-error \
     < "$work/db.dump"
   rm -rf "$work"
   ```

5. Chạy migration (bản sao lưu cũ hơn bản đang chạy thì thiếu migration mới), rồi khởi động lại và kiểm tra:

   ```bash
   docker compose -p motorent -f compose.yaml run --rm migrate
   docker compose -p motorent -f compose.yaml up -d --wait api admin
   ./scripts/smoke.sh
   ```

6. Ghi sự cố, key đã dùng và kết quả vào bảng ở trên.
