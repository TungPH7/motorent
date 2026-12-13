# F1a.02 Hạ tầng: CI, triển khai, sao lưu

**Trạng thái:** Đang làm

Mỗi lần merge vào `main` sẽ chạy kiểm tra, rồi sao lưu database, chạy migration, khởi động bản mới và smoke test. Lỗi thì quay về image cũ. Database được sao lưu mỗi đêm lên S3, giữ 30 ngày (§6.2).

## Checklist

- [x] CI trên GitHub: lint, typecheck, test, e2e của api, build image, e2e trên stack Docker
- [x] Image Docker và Compose, có giới hạn bộ nhớ
- [x] Script triển khai, sao lưu, kiểm tra khôi phục, smoke test; `shellcheck` sạch
- [ ] VPS: user triển khai, mạng `motorent-edge`, site Caddy, timer sao lưu (cần DNS, VPS, AWS)
- [ ] Lần triển khai đầu, thử quay về bản cũ, thử khôi phục
- [x] kế hoạch 7: sao lưu đêm bằng systemd timer theo giờ Việt Nam; [sổ tay trước khi dùng thật](../../runbook/truoc-khi-dung-that.md).
