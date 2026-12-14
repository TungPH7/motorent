# @motorent/web (A1)

Trang web công khai cho khách nước ngoài: Next.js (App Router), 6 thứ tiếng, sáng/tối, nút chat nổi. Dựng từ template SC1 (`D:\Document\1Khoahoc\4LapTrinh\nextjs\00-tungph7-codebase1-ui-nextjs16`), bỏ phần demo.

- Dữ liệu: đọc API công khai của A3 ở server (`API_URL`); trình duyệt không gọi A3.
- Biến môi trường: xem `.env.example`.
- Chạy ở máy: `pnpm --filter @motorent/web dev`, mở `http://127.0.0.1:3001` (cần A3 chạy ở cổng 3000 và S3Mock của `docker compose up -d` ở gốc repo).
- Kiểm tra: `pnpm --filter @motorent/web lint`, `typecheck`, `test`, `build`.

Tiến độ: `docs/phases/phase-1b/`.
