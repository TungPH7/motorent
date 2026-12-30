# Cài Motorent lên VPS

Làm một lần, trước lần triển khai đầu. Sau đó mỗi lần merge vào `main`, GitHub Actions tự triển khai (xem mục 9).

Cách triển khai chạy:

1. CI xanh trên `main`, workflow `Deploy` build ba image và đẩy lên GHCR: `motorent-api`, `motorent-api-migrate`, `motorent-admin`, gắn tag là sha của commit.
2. Job `deploy` SSH vào VPS bằng user `motorent`. Key của job chỉ chạy được một lệnh, `remote-entry.sh`.
3. `remote-entry.sh` giải nén `infra/` của commit đó vào `/opt/motorent/releases/<sha>/`, đăng nhập GHCR bằng token của job (chỉ có quyền đọc, hết hạn khi job xong), rồi chạy `deploy.sh`.
4. `deploy.sh` làm theo thứ tự của spec §6.2: kéo image, sao lưu database, chạy migration, khởi động bản mới, smoke test. Bản mới lỗi thì chạy lại image cũ.

## Việc cần có trước

- [ ] **Đăng nhập root trên VPS bằng key** trong lúc cài. Xong thì khoá lại.
- [ ] **DNS:** bản ghi A của `motorent-admin.t2g.io.vn`, `motorent-api.t2g.io.vn` và `motorent.t2g.io.vn` (A1) trỏ về VPS. Không cần nếu `t2g.io.vn` đã có bản ghi `*`.
- [ ] **AWS** (vùng `ap-southeast-1`):
  - một bucket S3 riêng tư, bật Block Public Access, mã hóa mặc định SSE-S3;
  - quy tắc lifecycle: xóa object dưới prefix `db/` sau 30 ngày;
  - một IAM user chỉ có quyền sau (thay `<BUCKET>`), và một access key của user đó:

    ```json
    {
      "Version": "2012-10-17",
      "Statement": [
        { "Effect": "Allow", "Action": "s3:ListBucket", "Resource": "arn:aws:s3:::<BUCKET>" },
        {
          "Effect": "Allow",
          "Action": ["s3:PutObject", "s3:GetObject"],
          "Resource": "arn:aws:s3:::<BUCKET>/db/*"
        }
      ]
    }
    ```

## 1. Tạo user `motorent`

Chạy bằng quyền root trên VPS:

```bash
useradd --create-home --shell /bin/bash --groups docker motorent
passwd --lock motorent                       # no password: key login only
install -d -o motorent -g motorent -m 750 /opt/motorent /opt/motorent/bin /opt/motorent/releases
install -d -o motorent -g motorent -m 700 /home/motorent/.ssh
```

Ở máy của bạn, tạo key riêng cho GitHub Actions:

```bash
ssh-keygen -t ed25519 -N '' -C motorent-deploy -f motorent-deploy
```

Trên VPS, ghi public key vào `/home/motorent/.ssh/authorized_keys` (owner `motorent`, chmod 600), trên **một dòng**:

```text
command="/opt/motorent/bin/remote-entry.sh",no-port-forwarding,no-agent-forwarding,no-pty,no-X11-forwarding ssh-ed25519 AAAA... motorent-deploy
```

Key này chỉ gọi được `remote-entry.sh`, và script đó chỉ nhận lệnh `deploy <sha> <actor>`. Nhưng nó **không giới hạn được người đang giữ key**: script chạy `deploy.sh` và `compose.yaml` gửi kèm trong lệnh, bằng user `motorent` thuộc nhóm `docker`, tức là có quyền ngang root trên VPS (kể cả phần của private-car-v1). Hãy coi private key này như mật khẩu root: chỉ để trong GitHub Secrets, không chép sang máy khác, và tạo key mới ngay khi nghi bị lộ.

## 2. Chép `remote-entry.sh` lần đầu

Từ một bản checkout của repo, trên VPS:

```bash
install -o motorent -g motorent -m 755 infra/scripts/remote-entry.sh /opt/motorent/bin/remote-entry.sh
```

Từ lần triển khai thứ hai trở đi, `deploy.sh` tự cập nhật file này.

`remote-entry.sh` dùng một thư mục Docker config tạm cho mỗi lần triển khai. Kiểm tra `docker compose` vẫn chạy được trong điều kiện đó (plugin compose phải được cài cho cả máy, không chỉ trong `~/.docker`):

```bash
sudo -u motorent bash -c 'DOCKER_CONFIG="$(mktemp -d)" docker compose version'   # mktemp as motorent, not root
```

## 3. Mạng `edge`

```bash
docker network create motorent-edge
docker network connect motorent-edge caddy
```

## 4. Registry

Không cần PAT. Mỗi lần triển khai, job gửi `GITHUB_TOKEN` của nó (chỉ đọc package) qua stdin của SSH.

## 5. File cấu hình trên VPS

Hai file, owner `motorent`, chmod 600. Không bao giờ commit.

`/opt/motorent/.env.production`, tạo từ `infra/env.production.example`. Container postgres, api và migrate nhận cả file. Container web (A1) chỉ nhận vài biến được liệt kê trong `compose.yaml`, vì file này có mật khẩu database.

- mật khẩu Postgres, lặp lại trong `DATABASE_URL`;
- `JWT_ACCESS_SECRET`: `openssl rand -base64 48`;
- `COOKIE_SECURE=true`;
- `IMAGE_REGISTRY=ghcr.io/<tài khoản GitHub, chữ thường>`;
- `GOOGLE_ROUTES_API_KEY`: để trống được, xem mục 12;
- các biến `S3_*` và khóa AWS của user ảnh (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`): bắt buộc, xem mục 13. Đây là khóa riêng cho ảnh, không phải khóa sao lưu.
- A1 (web công khai):
  - `SITE_URL=https://motorent.t2g.io.vn`: địa chỉ công khai của web, dùng cho link tuyệt đối. Thiếu hoặc sai thì container web dừng ngay khi khởi động, healthcheck hỏng, deploy quay về bản cũ;
  - `SITE_INDEXING=false`: chỉ đổi thành `true` khi ra mắt (§6.10). Trước đó mọi trang có `noindex` và `robots.txt` chặn hết;
  - `INDEXNOW_KEY`: để trống tới khi ra mắt. Khi ra mắt, điền một khóa tự đặt (ví dụ `openssl rand -hex 16`); web trả khóa này ở `/<khóa>.txt` để Bing và các công cụ dùng IndexNow nhận trang mới (xem `apps/web/scripts/indexnow.mjs`);
  - `API_URL` không cần điền: `compose.yaml` đặt sẵn `http://motorent-api:3000`;
  - `S3_PUBLIC_BASE_URL` dùng chung với api (mục 13): A1 tự phục vụ ảnh qua `/photos`, nên trình duyệt không tải ảnh từ bucket.

`/opt/motorent/.env.backup`, tạo từ `infra/env.backup.example`. Chỉ script sao lưu đọc file này. Khóa AWS nằm riêng để container api không nhận được nó.

- `BACKUP_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION=ap-southeast-1`.

```bash
install -o motorent -g motorent -m 600 /dev/null /opt/motorent/.env.production
install -o motorent -g motorent -m 600 /dev/null /opt/motorent/.env.backup
# then fill both files with an editor
```

## 6. Caddy

VPS có một container `caddy` chung, giữ cổng 80 và 443. Deployer của ai-orchestrator (private-car-v1) quản lý nó: sau mỗi lượt, deployer ghi đè toàn bộ `/etc/ao/caddy/Caddyfile` rồi chạy `docker exec caddy caddy reload --config /etc/caddy/Caddyfile`. Motorent không sửa kit và không ghi vào file của kit:

- `/etc/caddy-shared/Caddyfile` là Caddyfile gốc ([`infra/caddy/vps-root.Caddyfile`](../../infra/caddy/vps-root.Caddyfile)), gắn vào container ở `/etc/caddy/Caddyfile`. File này chỉ có hai dòng `import`: file của kit, rồi các file trong `/etc/caddy-shared/sites.d/`;
- `/etc/caddy-shared/sites.d/motorent.caddy` chứa ba site của Motorent.

Khi deployer ghi file của nó và reload, Caddy đọc lại cả hai phần. Chỉ cần đổi cách chạy container `caddy` một lần; tên container và lệnh reload vẫn như kit dùng.

**Lưu ý:** mục 8 trong `docs/vps-setup.md` của kit chạy `caddy` với một mount duy nhất. Ai tạo lại container theo đúng mục đó thì sẽ làm mất site của Motorent. Muốn tạo lại container, dùng lệnh ở bước 3 bên dưới.

1. Tạo file:

   ```bash
   install -d -m 755 /etc/caddy-shared /etc/caddy-shared/sites.d
   install -m 644 infra/caddy/vps-root.Caddyfile /etc/caddy-shared/Caddyfile
   install -m 640 infra/caddy/motorent.caddy.example /etc/caddy-shared/sites.d/motorent.caddy
   docker exec -it caddy caddy hash-password       # type the basic auth password
   # replace <USER> and <BCRYPT_HASH> in /etc/caddy-shared/sites.d/motorent.caddy
   ```

2. Kiểm tra cấu hình mới bằng một container tạm, trước khi đụng vào `caddy` đang chạy:

   ```bash
   IMAGE="$(docker inspect caddy --format '{{.Config.Image}}')"
   docker run --rm -v /etc/caddy-shared/Caddyfile:/etc/caddy/Caddyfile:ro \
     -v /etc/ao/caddy/Caddyfile:/etc/ao/caddy/Caddyfile:ro -v /etc/caddy-shared/sites.d:/etc/caddy-shared/sites.d:ro \
     "$IMAGE" caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
   ```

3. Tạo lại container `caddy` (chỉ làm một lần). Các site trên VPS không mở được trong vài giây, lúc đổi container:

   ```bash
   systemctl stop ao-deploy.timer
   until [ "$(systemctl is-active ao-deploy.service)" != "activating" ]; do sleep 5; done
   NETWORKS="$(docker inspect caddy --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}')"
   docker create --name caddy-new -p 80:80 -p 443:443 --restart unless-stopped \
     -v /etc/caddy-shared/Caddyfile:/etc/caddy/Caddyfile:ro \
     -v /etc/ao/caddy/Caddyfile:/etc/ao/caddy/Caddyfile:ro \
     -v /etc/caddy-shared/sites.d:/etc/caddy-shared/sites.d:ro \
     -v caddy_data:/data -v caddy_config:/config "$IMAGE"
   for n in $NETWORKS; do [ "$n" = bridge ] || docker network connect "$n" caddy-new; done
   docker stop caddy && docker start caddy-new
   docker rename caddy caddy-old && docker rename caddy-new caddy
   systemctl start ao-deploy.timer
   ```

   - Kiểm tra: các site của private-car-v1 vẫn mở được, `docker logs caddy` không có lỗi. Sau đó `docker rm caddy-old`.
   - Container mới không lên: `docker stop caddy-new && docker start caddy` (container cũ), rồi `systemctl start ao-deploy.timer`.
   - Chứng chỉ nằm trong volume `caddy_data`, nên không phải xin lại.

4. Từ đó, mỗi lần sửa `motorent.caddy` thì nạp lại Caddy:

   ```bash
   docker exec caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
   ```

File mẫu có ba site: A2 (`motorent-admin`), api (`motorent-api`) và A1 (`motorent`). Cả ba đều nằm sau basic auth và có `X-Robots-Tag: noindex` (riêng A2 tự gửi header này).

Basic auth đã bỏ trên VPS, theo yêu cầu của chủ tiệm: A2 và api ngày 29/12/2026 (spec §6.2), A1 ngày 30/12/2026. File mẫu vẫn có, cho lần dựng VPS mới. A1 vẫn giữ `noindex` đến khi đủ điều kiện ra mắt (§6.10); ngày đó bỏ dòng `X-Robots-Tag` của site `motorent.t2g.io.vn`, rồi đặt `SITE_INDEXING=true`.

## 7. Sao lưu hằng đêm

Một systemd timer chạy sao lưu lúc 03:00 giờ Việt Nam, bằng user `motorent`. Timer ghi rõ múi giờ `Asia/Ho_Chi_Minh`, nên đồng hồ của VPS đặt múi giờ nào cũng được. VPS tắt đúng lúc 03:00 thì bản sao lưu chạy bù khi VPS bật lại (`Persistent=true`).

```bash
install -m 644 infra/systemd/motorent-backup.service infra/systemd/motorent-backup.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now motorent-backup.timer
```

Kiểm tra:

- `systemctl list-timers motorent-backup.timer` có cột `NEXT` là 03:00 giờ Việt Nam (20:00 UTC);
- `systemctl start motorent-backup.service` chạy thử một lần, rồi `journalctl -u motorent-backup -n 20` có dòng `backup: s3://…-nightly.dump`.

Service gọi `/opt/motorent/current/...`. Đường dẫn này chỉ có sau lần triển khai đầu thành công.

Máy đã cài cron cũ (`/etc/cron.d/motorent-backup`) thì xóa file đó, để không sao lưu hai lần.

## 8. Secret và biến của GitHub

Trong Settings → Secrets and variables → Actions của repo:

| Loại   | Tên               | Giá trị                                       |
| ------ | ----------------- | --------------------------------------------- |
| Secret | `VPS_HOST`        | tên hoặc IP của VPS                           |
| Secret | `VPS_PORT`        | cổng SSH                                      |
| Secret | `VPS_USER`        | `motorent`                                    |
| Secret | `VPS_SSH_KEY`     | nội dung file `motorent-deploy` (private key) |
| Secret | `VPS_KNOWN_HOSTS` | kết quả của `ssh-keyscan -p <cổng> <host>`    |

Chép xong thì xóa file private key ở máy của bạn. Chỉ người có quyền ghi vào repo mới đọc được các secret này qua workflow; đừng cấp quyền ghi cho ai khác.

Biến `DEPLOY_ENABLED` để sau cùng (mục 10). Khi chưa có biến này, push lên `main` chỉ chạy CI.

## 9. Đo RAM trước lần triển khai đầu (spec §6.2)

```bash
free -m
docker stats --no-stream
```

Ghi kết quả vào bảng. Giới hạn bộ nhớ của Motorent cộng lại là 1600 MiB: postgres 512m, api 384m, migrate 384m (chỉ chạy lúc triển khai), admin 64m, web 256m. Trên máy dev, web dùng khoảng 70 MiB lúc rảnh.

| Ngày       | `free -m` (total / used / available) | Ghi chú                                                                                                                                   |
| ---------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 14/12/2026 | 3915 / 1628 / 2287 MiB               | Trước Motorent. Swap 4 GiB (dùng 227 MiB). Đang chạy private-car-v1 (Development) và shop (Production, Development); 2 vCPU, ổ còn 14 GB. |

## 10. Lần triển khai đầu

1. Đặt biến `DEPLOY_ENABLED=true`, rồi đẩy một commit lên `main`. Kết quả đúng: `CI` xanh, rồi `Deploy` xanh.
2. Tạo tài khoản chủ tiệm, một lần:

   ```bash
   cd /opt/motorent/current/infra
   export ENV_FILE=/opt/motorent/.env.production IMAGE_TAG="$(cat /opt/motorent/current-tag)"
   set -a; source "$ENV_FILE"; set +a
   read -rs OWNER_PASSWORD && export OWNER_PASSWORD     # typed, so it stays out of the shell history
   docker compose -p motorent -f compose.yaml run --rm \
     -e OWNER_USERNAME=... -e OWNER_DISPLAY_NAME=... -e OWNER_PASSWORD migrate pnpm user:create-owner
   unset OWNER_PASSWORD
   ```

3. Từ máy của bạn:
   - `curl -I https://motorent-admin.t2g.io.vn/` trả 401 (basic auth);
   - qua được basic auth thì mở được A2, đăng nhập bằng tài khoản chủ tiệm;
   - `curl -I https://motorent.t2g.io.vn/` trả 401; qua basic auth thì `/` chuyển sang `/en` và trang có tên tiệm trong A2;
   - `curl -s https://<user>:<mật khẩu>@motorent.t2g.io.vn/robots.txt` trả `Disallow: /`.
4. Kiểm tra api thấy đúng IP của từng người (giới hạn đăng nhập tính theo IP; nếu api chỉ thấy IP của Caddy hay của Docker thì cả tiệm dùng chung một giới hạn):
   - trên điện thoại dùng 4G, đăng nhập sai mật khẩu 6 lần liền: lần thứ 6 báo thử quá nhiều lần;
   - ngay sau đó, trên máy tính dùng wifi khác, đăng nhập đúng: phải vào được.
   - Nếu máy tính cũng bị chặn: xem `TRUST_PROXY` của api và `trusted_proxies` trong Caddy của VPS, đừng mở A2 cho tiệm dùng.
5. Thử quay về bản cũ:
   - trong một commit thử, đổi một đường dẫn trong `infra/scripts/smoke.sh` để nó thất bại, rồi đẩy lên;
   - kết quả đúng: `Deploy` đỏ, log có `rolled back to <sha cũ>`, A2 vẫn chạy bản cũ;
   - revert commit đó.
6. Thử sao lưu và khôi phục theo [backup-restore.md](backup-restore.md), rồi ghi kết quả vào đó.
7. Sáng hôm sau: S3 có bản `-nightly.dump`.

## 11. Khi quên mật khẩu

Nhân viên quên mật khẩu thì chủ tiệm đặt lại trong A2. Chủ tiệm quên mật khẩu thì không ai trong A2 làm được, nên đặt lại trên VPS:

```bash
cd /opt/motorent/current/infra
export ENV_FILE=/opt/motorent/.env.production IMAGE_TAG="$(cat /opt/motorent/current-tag)"
set -a; source "$ENV_FILE"; set +a
read -rs RESET_PASSWORD && export RESET_PASSWORD     # typed, so it stays out of the shell history
docker compose -p motorent -f compose.yaml run --rm \
  -e RESET_USERNAME=... -e RESET_PASSWORD migrate pnpm user:reset-password
unset RESET_PASSWORD
```

Kết quả đúng: `Password of "<tên>" reset; every session signed out`. Mọi thiết bị đang đăng nhập bằng tài khoản đó phải đăng nhập lại, và nhật ký thao tác có một dòng `USER_PASSWORD_RESET`.

## 12. Khóa Google Routes (không bắt buộc)

A2 dùng Google Routes API để tính quãng đường giao xe theo đường thật (spec §6.3.2). Chưa có khóa thì A2 báo "chưa tính được quãng đường", nhân viên nhập km bằng tay, đơn giữ vẫn lưu được.

Chi phí: A2 gọi SKU Compute Routes Essentials, có 10.000 lượt miễn phí mỗi tháng; tiệm chỉ dùng vài chục lượt. api chỉ gửi hai địa chỉ (cơ sở và nơi giao), và mỗi IP gọi tối đa 10 lượt mỗi phút.

1. Tạo một project trên Google Cloud Console, rồi gắn một tài khoản thanh toán (Google bắt buộc, dù dùng trong hạn mức miễn phí).
2. Billing → Budgets & alerts: đặt ngân sách 1 USD mỗi tháng, gửi cảnh báo qua email ở 50% và 100%.
3. APIs & Services → Library: bật **Routes API**.
4. APIs & Services → Credentials → Create credentials → API key, rồi sửa khóa đó:
   - Application restrictions: **IP addresses**, chỉ IP của VPS;
   - API restrictions: chỉ **Routes API**.
5. Ghi khóa vào `GOOGLE_ROUTES_API_KEY` trong `/opt/motorent/.env.production`, rồi khởi động lại api:

   ```bash
   cd /opt/motorent/current/infra
   export ENV_FILE=/opt/motorent/.env.production IMAGE_TAG="$(cat /opt/motorent/current-tag)"
   set -a; source "$ENV_FILE"; set +a
   docker compose -p motorent -f compose.yaml up -d --wait api
   ```

Kết quả đúng: trong A2, form đơn giữ → bật "Giao tận nơi" → gõ một địa chỉ ở Đà Nẵng → "Tính quãng đường" điền số km.

## 13. Hai bucket S3 cho ảnh

Ảnh nằm ở hai bucket tại Singapore (`ap-southeast-1`), spec §6.8:

- **bucket riêng tư:** ảnh giấy tờ, hợp đồng và tình trạng xe; ảnh bằng lái;
- **bucket công khai:** ảnh dòng xe và ảnh cẩm nang cho trang web (A1).

Api nhận ảnh qua chính nó rồi ghi lên S3. Ảnh riêng tư chỉ mở được qua link ký có hạn 5 phút, sau khi api đã kiểm quyền và ghi nhật ký người xem. Không bucket nào cần CORS.

1. **Bucket riêng tư**, ví dụ `motorent-photos-private-<hậu tố>`:
   - Block Public Access: bật cả 4 ô;
   - Default encryption: SSE-S3;
   - không bật CORS, không có bucket policy cho công khai.
2. **Bucket công khai**, ví dụ `motorent-photos-public-<hậu tố>`:
   - Block Public Access: tắt hai ô về bucket policy (giữ hai ô về ACL);
   - Default encryption: SSE-S3;
   - bucket policy cho mọi người đọc prefix `bike-models/` (ảnh dòng xe), `shop/` (mã QR WeChat của tiệm) và `articles/` (ảnh trong bài cẩm nang; thiếu dòng này thì mọi ảnh bìa trả 403):

     ```json
     {
       "Version": "2012-10-17",
       "Statement": [
         {
           "Effect": "Allow",
           "Principal": "*",
           "Action": "s3:GetObject",
           "Resource": [
             "arn:aws:s3:::<bucket công khai>/bike-models/*",
             "arn:aws:s3:::<bucket công khai>/shop/*",
             "arn:aws:s3:::<bucket công khai>/articles/*"
           ]
         }
       ]
     }
     ```

3. **IAM user** `motorent-api-photos`, chỉ có access key, với policy:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": ["s3:PutObject", "s3:GetObject"],
         "Resource": ["arn:aws:s3:::<bucket riêng tư>/*", "arn:aws:s3:::<bucket công khai>/*"]
       }
     ]
   }
   ```

4. Điền vào `/opt/motorent/.env.production`:
   - `S3_PRIVATE_BUCKET`, `S3_PUBLIC_BUCKET`;
   - `S3_PUBLIC_BASE_URL=https://<bucket công khai>.s3.ap-southeast-1.amazonaws.com`;
   - `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` của user trên;
   - để trống `S3_ENDPOINT` và `S3_BROWSER_ENDPOINT`;
   - `PHOTO_ORIGINS` (CSP của A2, được thêm cùng màn hình hợp đồng): origin của hai bucket, cách nhau bằng dấu cách. Giữ ngoặc kép bao quanh giá trị như file mẫu: `deploy.sh` đọc file này bằng bash, thiếu ngoặc thì bash chạy origin thứ hai như một lệnh và deploy dừng.
5. Khởi động lại api như ở mục 12.

Kết quả đúng: trong A2, mở một hợp đồng, chụp ảnh đồng hồ km. Ảnh lên server và mở được. Mở link đó sau 5 phút thì S3 trả `AccessDenied`.

Ước tính khoảng 1 GB ảnh mỗi năm (§6.8). Thời hạn lưu và cách xóa ảnh giấy tờ còn chờ luật sư (§9).

## 14. Ngày ra mắt A1

Chỉ làm khi đã đủ các điều kiện ra mắt ở §6.10 (xem [README của Phase 1b](../phases/phase-1b/README.md)).

1. Trong `/opt/motorent/.env.production`:
   - đặt `SITE_INDEXING=true`;
   - điền `INDEXNOW_KEY` bằng một khóa tự đặt (`openssl rand -hex 16`).

   Rồi khởi động lại web để nó đọc hai biến mới:

   ```bash
   cd /opt/motorent/current/infra
   export ENV_FILE=/opt/motorent/.env.production IMAGE_TAG="$(cat /opt/motorent/current-tag)"
   set -a; source "$ENV_FILE"; set +a
   docker compose -p motorent -f compose.yaml up -d --wait web
   ```

2. Trong site `motorent.t2g.io.vn` của Caddy, bỏ dòng `X-Robots-Tag` (và khối `basic_auth` nếu còn; trên VPS hiện tại đã bỏ ngày 30/12/2026), rồi reload Caddy như mục 6.
3. Kiểm tra:
   - `https://motorent.t2g.io.vn/robots.txt` có `Allow: /` và dòng `Sitemap:`;
   - `/sitemap.xml` liệt kê các trang ở 6 thứ tiếng;
   - `/<khóa>.txt` trả đúng khóa.
4. Báo trang mới cho IndexNow (Bing, DuckDuckGo, Yahoo bản Mỹ, Naver…). Chạy từ máy có repo:

   ```bash
   cd apps/web
   SITE_URL=https://motorent.t2g.io.vn INDEXNOW_KEY=<khóa> node scripts/indexnow.mjs --dry-run
   SITE_URL=https://motorent.t2g.io.vn INDEXNOW_KEY=<khóa> node scripts/indexnow.mjs
   ```

   Chạy lại lệnh thứ hai sau mỗi lần thêm dòng xe hay thêm trang.

5. Đăng ký và gửi sitemap (§6.6.6):
   - [Google Search Console](https://search.google.com/search-console): thêm property cho tên miền, xác minh bằng bản ghi DNS, gửi `https://motorent.t2g.io.vn/sitemap.xml`;
   - [Bing Webmaster Tools](https://www.bing.com/webmasters): nhập từ Search Console, hoặc xác minh bằng DNS, rồi gửi sitemap.
6. Đo bằng [PageSpeed Insights](https://pagespeed.web.dev/) các trang `/en`, `/vi`, `/en/bikes`, một dòng xe, `/en/prices`, ở cả mobile và desktop. Ghi số vào F1b.04, nhất là FCP: CI chỉ cảnh báo chỉ số này (§4.1).
7. Thử nút Messenger trên Page thật của tiệm: lời nhắn soạn sẵn (`m.me/<page>?text=`) có hiện không, hiện ở ô soạn tin hay thành tin nhắn của Page. Ghi kết quả vào F1b.04.

## 15. Khi migration dừng giữa lần triển khai

`Deploy` đỏ ở bước `migrating`. Lúc này `deploy.sh` chưa khởi động gì mới: web, A2 và api vẫn chạy bản cũ, và tiệm dùng tiếp được. Nhưng mọi lần triển khai sau cũng dừng, cho tới khi migration hỏng được đánh dấu là đã rollback.

Ví dụ: `20261229100000_bike_colors_and_years` gặp một màu xe nó không biết, và log của `Deploy` ghi `Unknown vehicle colours: '...'`. Migration này kiểm tra trước khi sửa, nên database chưa đổi gì. Với một migration khác, đọc file `migration.sql` để biết nó đã sửa gì trước khi làm tiếp.

1. Sửa các dòng bị báo. Màu nhận được: Đỏ, Trắng, Đen, Xám, Bạc, Xanh dương, Xanh xám, Xanh lá, Vàng, Cam, Nâu, Hồng, Kem. A2 cũ vẫn chạy, nên sửa màu của từng xe trong A2 là đủ. Xe nào không mở được trong A2 thì sửa trong database, bằng user `motorent` trên VPS:

   ```bash
   cd /opt/motorent/current/infra
   export ENV_FILE=/opt/motorent/.env.production IMAGE_TAG="$(cat /opt/motorent/current-tag)"
   set -a; source "$ENV_FILE"; set +a
   docker compose -p motorent -f compose.yaml exec postgres \
     psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
     --command "UPDATE vehicles SET color = 'Đỏ' WHERE color = '<chữ bị báo>';"
   ```

2. Đánh dấu migration là đã rollback. Dùng image và file compose của bản **mới** (sha của lần `Deploy` vừa đỏ), vì bản cũ không có migration này:

   ```bash
   cd /opt/motorent/releases/<sha mới>/infra
   export ENV_FILE=/opt/motorent/.env.production IMAGE_TAG=<sha mới>
   set -a; source "$ENV_FILE"; set +a
   docker compose -p motorent -f compose.yaml run --rm migrate \
     pnpm exec prisma migrate resolve --rolled-back 20261229100000_bike_colors_and_years
   ```

3. Triển khai lại: trên GitHub, mở lần chạy `Deploy` vừa đỏ, bấm **Re-run failed jobs**. Kết quả đúng: `Deploy` xanh.
