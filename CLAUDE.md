# Motorent: cho thuê xe máy ở Đà Nẵng

Hệ thống cho một tiệm cho thuê xe máy ở Đà Nẵng, gồm ba phần:

- **A1** `apps/web`: trang web cho khách nước ngoài.
- **A2** `apps/admin`: phần mềm vận hành tiệm, kiêm nơi quản lý nội dung.
- **A3** `apps/api`: api.

Hai package dùng chung:

- `packages/contracts`: schema zod và quy tắc tính tiền dùng chung (giá thuê, phí trả trễ, phí giao).
- `packages/brand`: font và logo.

- **Thiết kế (đã duyệt):** `docs/superpowers/specs/2026-12-11-motorent-design.md`
- **Kế hoạch:** `docs/superpowers/plans/`
- **Tiến độ:** `docs/phases/`

## Giao tiếp

- Trả lời chat và viết tài liệu bằng tiếng Việt có dấu.
- Viết toàn bộ code và comment trong code bằng tiếng Anh.

## Quy tắc code

- Đa ngôn ngữ từ ngày đầu, ở cả frontend lẫn backend:
  - không viết cứng chuỗi hiển thị, định dạng ngày, giờ, số, tiền, hay logic phụ thuộc ngôn ngữ;
  - api trả mã lỗi ổn định (`code`), giao diện dịch mã đó.
- TypeScript strict:
  - không dùng `any`;
  - không dùng comment `eslint-disable`;
  - không có lỗi hay cảnh báo của TypeScript.
- Không dùng barrel file (`index.ts`) ở bất kỳ cấp nào; import thẳng từ file nguồn.
- Tách JSX, logic và style thành file riêng: `thing.tsx`, `use-thing.ts`, `thing.module.css`.
- Style là CSS thuần với token và CSS Modules, không dùng Tailwind. Mọi màu, cỡ, thời lượng đều là token.
- Không viết cứng giá trị: dùng hằng số, enum, hoặc cài đặt trong A2.
- Logic dùng chung đặt ở `common`, `lib` hay `packages/*`, không đặt trong thư mục của một feature.
- Luôn viết test khi code thay đổi. Một task chỉ xong khi qua lint, typecheck, test và build.
- Commit theo Conventional Commits.
- Repo này công khai:
  - không commit secret, file `.env` hay dữ liệu cá nhân thật;
  - không chép nguyên CSS hay asset của template thương mại (Vitrea): chỉ lấy giá trị, rồi viết lại bằng code riêng.

## Quy trình

- Build bằng plugin superpowers. Thứ tự: thiết kế → kế hoạch (`superpowers:writing-plans`) → TDD → review.
- Không dùng bộ công cụ ai-orchestrator, Jira hay các lệnh `/ao-*`.
- Theo dõi tiến độ trong `docs/phases/`. Trạng thái chỉ có 4 mức: Chưa làm, Đang làm, Xong, Đã phát hành.

## Môi trường

- Windows 10, Git Bash.
- Node 24.17.0, pnpm 11.12.0 (qua Corepack), Docker.
- Chạy ở máy: `docker compose up -d` để có Postgres, rồi `pnpm install`, rồi `pnpm --filter @motorent/api start:dev` và `pnpm --filter @motorent/admin dev`.
