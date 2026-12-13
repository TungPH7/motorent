# Phase 1a, kế hoạch 7/7: Hoàn thiện trước khi dùng thật — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:**

- **Tiền và dữ liệu không lệch khi mạng yếu:**
  - mỗi khoản tiền mặt vào đúng một lần chốt, kể cả khoản lưu xong muộn (Important 3 của kế hoạch 6);
  - gửi lại một lệnh trong lúc lệnh đầu còn đang lưu thì nhận đúng bản đã lưu, không báo lỗi giả và không tạo bản thứ hai;
  - khoản thu thêm cũng có `requestId`.
- **Không bị đăng xuất oan:** mất một phản hồi làm mới token thì phiên vẫn còn.
- **Ảnh không gửi nhầm tên:** đăng xuất khi còn ảnh chờ thì được hỏi trước, và ảnh chỉ gửi dưới tên người chụp.
- **Có bản mới thì A2 mời tải lại**, thay vì để một tab cũ gửi dữ liệu theo kiểu cũ.
- **Nhập số đúng:** dán "150.000,00 đ" ra 150.000, không phải 15.000.000. Xe điện ghi "Mức pin" ở mọi chỗ.
- **Màn hình của chủ tiệm dễ dùng hơn:** sửa các lỗi nhỏ người dùng gặp ngay trong tuần đầu.
- **Hiệu ứng Vitrea** (§6.7), tôn trọng cài đặt giảm chuyển động của máy.
- **Sao lưu chạy lúc 03:00 giờ Việt Nam**, dù đồng hồ của VPS đặt múi giờ nào. Có **sổ tay "trước khi dùng thật"**.

**Architecture:**

- **A3:**
  - mỗi khoản thu và mỗi dòng cọc tiền mặt mang `cashClosingId` của lần chốt đã lấy nó;
  - các lệnh ghi có `requestId` tìm lại `requestId` sau khi khóa;
  - phiên làm mới lại khi gặp token trước đó, thay vì thu hồi.
- **A2:**
  - hàng chờ ảnh ghi người chụp;
  - một plugin Vite phát `version.json`, và app so số bản của mình với file đó;
  - hiệu ứng viết bằng CSS (keyframes, transition, `@starting-style`) cộng một hook đếm số.
- **Hạ tầng:** cron sao lưu đổi sang systemd timer có múi giờ.

**Tech Stack:** như kế hoạch 6. Không thêm thư viện: không dùng GSAP, hiệu ứng tự viết bằng CSS và `requestAnimationFrame`.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md` (đã duyệt 2026-12-12). Kế hoạch trước: `2026-12-12-phase-1a-0{1,2,3,4,5}-*.md`, `2026-12-13-phase-1a-06-kiem-soat.md`.

## Vị trí trong Phase 1a

| #     | Kế hoạch                                          | Kết quả dùng được                                                                                    |
| ----- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1–5   | Nền móng → Gia hạn, đổi xe, trả xe                | Xong                                                                                                 |
| 6     | Kiểm soát cho chủ tiệm                            | Xong (`da6c51b`)                                                                                     |
| **7** | **Hoàn thiện trước khi dùng thật** (tài liệu này) | Tiền và dữ liệu bền khi mạng yếu, ảnh đúng người, bản mới, hiệu ứng Vitrea, sao lưu đúng giờ, sổ tay |

**Không có trong kế hoạch này:**

- **Phase 1b:** A1 bản gọn; nút WhatsApp xin đánh giá khi trả xe; cài đặt kênh chat.
- **Việc của người làm** (ghi trong sổ tay, Task 9): license Vitrea, pháp lý ảnh giấy tờ, VPS, DNS, AWS, thử khôi phục trên VPS.
- **Hiệu ứng Vitrea không làm:** ripple, glint theo con trỏ, magnetic, chữ tiêu đề bay lên từng ký tự, viên pill co giãn của tab.
  - A2 là công cụ làm việc trên điện thoại: các hiệu ứng này cần JS chạy theo con trỏ, hoặc tách chữ (hỏng dấu tiếng Việt với trình đọc màn hình), mà không giúp gì cho việc.
- **Lỗi nhỏ vẫn để lại.** Các lỗi này hiếm gặp với một tiệm 1 chủ, 1 nhân viên; danh sách ở `.superpowers/phase-1-report-notes.md`:
  - hai cuốn hợp đồng lưu cùng lúc trả 500;
  - hủy số và nhập hợp đồng cùng lúc;
  - "Đã xem" km chỉ khóa theo hợp đồng;
  - ảnh đổi xe gộp loại của hai xe;
  - tiền tố "HĐ";
  - Excel tiếng Việt và dấu `;`;
  - hai biển giống nhau ở bảng theo xe;
  - nhân viên thấy cọc toàn tiệm;
  - cảnh báo quét mọi dòng.
- **WCAG 1.4.1 cho thanh quá giờ trên lịch** đã xong từ kế hoạch 4: thanh có icon đồng hồ, danh sách có nhãn chữ "Quá giờ". Task 10 chỉ kiểm lại bằng mắt.

## Global Constraints

Mọi ràng buộc chung của các kế hoạch trước vẫn giữ nguyên:

- tiếng Việt cho tài liệu, code bằng tiếng Anh; i18n; api trả `code`;
- TypeScript strict; không barrel; tách JSX, logic và style; CSS token (test `css-values.test.ts` chặn px, ms và màu viết cứng);
- test cho mọi thay đổi; Conventional Commits (tiêu đề ≤ 100 ký tự, chữ đầu viết thường);
- giờ lưu UTC, hiển thị theo `Asia/Ho_Chi_Minh`;
- mọi thay đổi dữ liệu ghi nhật ký trong cùng transaction;
- migration mở rộng trước, thu gọn sau (§6.2: quay về image cũ mà không cần khôi phục database);
- dữ liệu trong test và tài liệu là dữ liệu giả.

Thêm cho kế hoạch này, chép từ spec:

- **§6.7:** "Dùng nguyên giao diện Vitrea"; "Ưu tiên điện thoại 375 px, vì nhân viên làm thủ tục bằng điện thoại."
- **§6.2:**
  - "Sao lưu: `pg_dump` mỗi đêm và trước mỗi lần triển khai, đẩy lên S3 (một bucket hoặc prefix riêng, mã hóa). Giữ 30 ngày. Người làm thử khôi phục một lần trước Phase 1a."
  - "Từ Phase 1a: A2 có dữ liệu và ảnh giấy tờ thật, nên Production không còn là chỗ thử."
  - "A2 và A3 bỏ basic auth vì đã có đăng nhập riêng. Web vẫn có mật khẩu và `noindex`."
  - "Trước khi vào 1a, xóa hết dữ liệu và ảnh giả."
- **§6.10, điều kiện dùng thật:** "đã có license Vitrea; đã xác minh các quy định về lưu ảnh giấy tờ…; sao lưu và khôi phục đã chạy thử."
- **§6.3.3:** mạng yếu — ảnh chờ trên điện thoại và gửi khi có mạng.
- **§6.3.4:** tiền cuối ngày: A2 so số đếm với số dự kiến, chủ tiệm xác nhận khi nhận tiền.

## Quyết định của kế hoạch này (đề xuất của Claude, spec không nói)

- **Chốt tiền giữ đúng từng khoản** (sửa Important 3 của kế hoạch 6):
  - `payments` và `deposit_movements` có thêm cột `cash_closing_id` (null khi chưa vào lần chốt nào).
  - Kỳ đang mở của một người gồm mọi dòng tiền mặt của người đó còn `cashClosingId = null` và có giờ ≤ lúc đọc, không còn tính theo khoảng giờ `(lần chốt trước, bây giờ]`.
  - Lúc chốt, A3 gắn `cashClosingId` cho đúng các dòng đã tính, trong cùng transaction.
  - Một khoản lưu xong muộn (giờ của nó trước lúc chốt, nhưng commit sau khi lần chốt đọc) sẽ vào lần chốt sau, không bị sót.
  - Migration gắn các dòng cũ vào lần chốt có khoảng giờ chứa chúng.
  - `from` và `until` của lần chốt giữ để hiển thị.
- **Lần chốt rỗng:** không có dòng tiền mặt nào, không có ngoại tệ, đếm 0 và không nhận tiền từ chủ tiệm thì trả `422 CASH_NOTHING_TO_CLOSE`. A2 tắt nút chốt và ghi "Không có tiền mặt nào để chốt."
- **Gửi lại khi lần đầu còn đang lưu:**
  - lập hợp đồng, gia hạn, đổi xe, trả xe tìm lại `requestId` ngay sau khi khóa;
  - thấy rồi thì trả bản đã lưu như một lần gửi lại (`200`).
  - Lỗi giả trước đây là `CONTRACT_NOT_ACTIVE`, `EXTENSION_NOT_LATER`, `SWAP_SAME_VEHICLE`, `VEHICLE_BUSY`.
- **Khoản thu thêm có `requestId`:**
  - `recordPaymentRequestSchema` thêm `requestId` (uuid, bắt buộc), và `payments.request_id` là unique, cho phép null với các dòng cũ;
  - A2 tạo `requestId` một lần mỗi khi mở hộp thoại thu tiền.
  - Lý do: trước đây mất phản hồi rồi bấm lại thì có hai khoản thu.
- **Giữ phiên khi mất phản hồi làm mới:**
  - token trước đó (`previousRefreshTokenHash`) quay lại sau thời gian ân hạn thì A3 làm mới lần nữa: tạo secret mới, lưu hash vừa nhận làm `previous`, rồi trả token mới;
  - token không phải token hiện tại cũng không phải token trước đó vẫn thu hồi phiên như cũ.
  - **Đánh đổi:** kẻ trộm cầm token trước đó giữ được phiên tới lần làm mới kế tiếp của chủ thật (tối đa một vòng access token, 15 phút); lần đó token của chủ thật không còn khớp nên phiên bị thu hồi. Cookie `httpOnly` và CSP `script-src 'self'` làm việc trộm token khó xảy ra.
- **Ảnh chờ và đăng xuất:**
  - mỗi ảnh trong hàng chờ ghi `takenById`;
  - hàng chờ chỉ gửi ảnh của người đang đăng nhập; ảnh xếp trước thay đổi này (không có `takenById`) ai đăng nhập cũng gửi, như trước;
  - bấm đăng xuất khi người đó còn ảnh chưa gửi (đang chờ hoặc bị từ chối) thì A2 hỏi: "Còn {count} ảnh chưa gửi", với hai nút "Ở lại" và "Vẫn đăng xuất". Ảnh nằm lại trên máy và gửi khi người đó đăng nhập lại.
- **Báo có bản mới:**
  - Plugin Vite `appBuild()`:
    - lấy số bản từ `APP_BUILD_ID` (nếu có), nếu không thì tạo `randomUUID()` lúc build;
    - định nghĩa `__APP_BUILD_ID__` cho code, và phát `/version.json` = `{ "build": "<id>" }`; dev server cũng trả file này.
  - A2 đọc `/version.json` (`cache: 'no-store'`) mỗi `APP_UPDATE_CHECK_MS` = 5 phút, khi tab hiện lại, và khi có mạng lại. Thấy số khác thì hiện dải "Có bản mới của trang quản lý." với nút "Tải lại", rồi thôi kiểm tra.
  - **Không tự tải lại**, vì có thể đang nhập dở. Đọc lỗi hoặc mất mạng thì không báo gì.
  - Caddy đã trả mọi file ngoài `/assets/` với `Cache-Control: no-cache`, nên không phải sửa.
- **Nhập số** (minor kế hoạch 2):
  - Dấu thập phân là dấu `,` hoặc `.` cuối cùng **có chữ số theo sau**. Dấu gõ thừa ở cuối, khi đã có phần thập phân, bị bỏ: "3,4," → 3,4.
  - Với tiền (0 chữ số thập phân), một dấu `,` hoặc `.` cuối theo sau bởi đúng 1–2 chữ số được hiểu là phần lẻ và bị bỏ: "150.000,00 đ" → 150.000. Nhóm 3 chữ số vẫn là phân cách hàng nghìn: "150,000" → 150.000.
- **Mức pin:**
  - `contract.vehicle` thêm `type` (`VehicleType`);
  - mọi nhãn mức nhiên liệu đi qua `energyLabelKey(type)`, gồm trang hợp đồng và form sửa (hai chỗ đang ghi cứng "Mức xăng"), cùng ba chỗ đang tự viết phép chọn.
- **Hiệu ứng Vitrea**, theo `design-extract/vitrea/motion/motion-spec.md`, chỉ bằng CSS và một hook:
  - **Card hiện ra:** `translateY(22px) scale(.975)` và `clip-path: inset(15% round r)` → bình thường, trong 750 ms (`expo.out`). Card thứ 2 tới 6 trong cùng nhóm lệch nhau 60 ms. `animation-fill-mode: backwards`, để sau khi chạy xong không còn `clip-path` cắt bóng.
  - **Dòng danh sách:** hiện lên `translateY(10px)` và mờ → rõ, trong 400 ms. Dòng 2 tới 8 lệch nhau 35 ms.
  - **Thanh trên và dock lúc mở app:** thanh trên `translateY(-70px)` → 0, trong 900 ms (`back.out`). Dock vào từ cạnh của nó (trái trên màn rộng, dưới trên điện thoại), 900 ms (`power3.out`). Chỉ chạy một lần mỗi lần tải trang, vì khung app không dựng lại khi đổi trang.
  - **Nhấn nút:** khi nhấn `scale(1.07, .9)` trong 110 ms; khi thả về 1 trong 700 ms với `--ease-spring` (lò xo).
  - **Hộp thoại:** mở `scale(.86)` → 1 và mờ → rõ trong 400 ms (`back.out`), qua `@starting-style`; đóng `scale(.94)` và mờ dần trong 180 ms (`power2.in`). Nền mờ phía sau mờ dần theo.
  - **Thông báo (toast):** hiện lên `translateY(16px) scale(.94)` → bình thường, trong 400 ms (`back.out`).
  - **Đếm số:** tổng doanh thu, số hợp đồng đang thuê ở Hôm nay. Đếm từ số cũ (lần đầu là 0) tới số mới trong 1.100 ms (`power3.out`). Số tiền ở két và ở form **không** đếm, để không lẫn khi đang đếm tiền thật.
  - **Giảm chuyển động:** `global.css` đã đặt mọi thời lượng về 0. `useCountUp` trả thẳng số cuối khi `prefers-reduced-motion: reduce`.
  - **Token mới:**
    - đường cong: `--ease-expo-out: cubic-bezier(0.16, 1, 0.3, 1)`, `--ease-back-out: cubic-bezier(0.34, 1.36, 0.64, 1)`, `--ease-in: cubic-bezier(0.55, 0.085, 0.68, 0.53)`;
    - `--ease-spring`: mặc định `var(--ease-back-out)`; trong `@supports (transition-timing-function: linear(0, 1))` là `linear(0, 0.45 7%, 0.98 15%, 1.12 21%, 1.08 28%, 0.98 37%, 1.01 48%, 1)`;
    - thời lượng: `--duration-enter: 750ms`, `--duration-pop: 400ms`, `--duration-intro: 900ms`, `--duration-spring: 700ms`;
    - độ lệch: `--stagger-card: 60ms`, `--stagger-item: 35ms`;
    - quãng dịch: `--motion-rise: 22px`, `--motion-rise-small: 10px`, `--motion-drop: 70px`.
  - **Playwright chạy với `reducedMotion: 'reduce'`**, để test không chờ hiệu ứng (bộ test giữ khoảng 2 phút). Hiệu ứng được kiểm bằng mắt ở Task 10.
- **Sao lưu đêm bằng systemd timer** (minor kế hoạch 1: cron giả định đồng hồ UTC):
  - `infra/systemd/motorent-backup.service` (`User=motorent`, `ExecStart=/opt/motorent/current/infra/scripts/backup-db.sh nightly`);
  - `infra/systemd/motorent-backup.timer` (`OnCalendar=*-*-* 03:00:00 Asia/Ho_Chi_Minh`, `Persistent=true`: VPS tắt lúc 03:00 thì chạy bù khi bật lại);
  - log vào journal; xóa `infra/cron/motorent-backup`.
  - Lý do không dùng `CRON_TZ`: cron của Debian và Ubuntu không đọc biến này.
- **Sổ tay "trước khi dùng thật"** (`docs/runbook/truoc-khi-dung-that.md`) chỉ có lệnh để người làm tự chạy, không có script xóa dữ liệu trong repo: một script như vậy chạy nhầm lúc đã có dữ liệu thật thì mất hết.
- **Màn hình của chủ tiệm** (các minor của kế hoạch 6 mà người dùng gặp ngay):
  - **Thẻ cảnh báo** lỗi tải: hiện "Không tải được cảnh báo." và nút "Thử lại", không ẩn đi.
  - **Cuốn hợp đồng chưa có cuốn nào:** hiện câu giải thích và nút thêm cuốn.
  - **Bộ lọc của danh sách hợp đồng và nhật ký trên điện thoại:** gói trong `<details>` "Bộ lọc", có số bộ lọc đang bật. Rộng hơn `--bp-md` (760 px) thì luôn mở.
  - **Form tra cứu theo thanh địa chỉ:** đặt lại khi bấm "Bỏ lọc", đổi tab hay bấm Back (`key` theo chuỗi tìm kiếm).
  - **Câu báo cắt bớt** lấy số từ `CONTRACT_LIST_LIMIT`, và chỉ nói "mới nhất" ở tab xếp mới trước.
  - **Tra phạt nguội** hiện quốc tịch (tên nước theo i18n) và loại giấy tờ. `contract.customer` thêm `nationality`.
  - **Nhật ký:**
    - giá trị enum dịch qua `audit.values.<VALUE>`, còn thiếu bản dịch thì hiện giá trị gốc;
    - giá trị là object hiện thành danh sách con "trường: giá trị", sâu tối đa 2 cấp; mảng chỉ có giá trị đơn thì nối bằng `format.list`, mảng có object thì hiện "{count} mục";
    - bản ghi không có nhãn (cuốn hợp đồng, "Đã xem", ảnh) chỉ hiện tên loại, không hiện id.
  - **Danh sách hiển thị** (tên người lái, ngày lặp…) nối bằng `format.list`, không `.join(', ')`. Phần ghép nhãn dùng mẫu i18n, không `' · '`.
  - **Link tải CSV** chỉ thu hồi sau `CSV_URL_REVOKE_MS` = 60 giây (Safari cần link còn sống sau khi bấm).

## Review Focus

Những tình huống spec không nói rõ nhưng dễ gây khó chịu nhất cho người dùng thật. Mỗi dòng có test ở task được ghi kèm.

1. **Khoản tiền lưu muộn hơn lúc chốt** (Task 1): khoản có giờ trước lúc chốt nhưng chưa có trong lần chốt đó phải vào lần chốt sau. Không khoản nào vào hai lần chốt.
2. **Mạng yếu làm mất phản hồi** (Task 2, Task 3):
   - gửi lại lúc lệnh đầu còn đang lưu trả đúng bản đã lưu, chỉ có một bản;
   - bấm lại "Thu tiền" sau khi mất phản hồi không tạo khoản thu thứ hai;
   - mất phản hồi làm mới token không đăng xuất người dùng.
3. **Hai người dùng chung một điện thoại** (Task 4): ảnh của người trước không gửi dưới tên người sau. Người trước được hỏi trước khi đăng xuất.
4. **Bản mới khi đang nhập dở** (Task 5): A2 chỉ mời tải lại, không tự tải. Mất mạng hay `version.json` hỏng thì không báo nhầm.
5. **Dán số tiền từ chỗ khác** (Task 6): "150.000,00 đ", "150,000.00", "1.500.000" và "3,4," đều ra đúng số. Số không bao giờ âm.

## Cấu trúc file

```
apps/api/prisma/migrations/
  20261213070000_cash_closing_stamps/      cột cash_closing_id, gắn dòng cũ
  20261213080000_payment_request_id/       payments.request_id
apps/api/src/modules/
  cash/cash-closings.service.ts            kỳ mở theo dòng chưa gắn; gắn khi chốt; lần chốt rỗng
  contracts/{contracts,extensions,swaps,returns}.service.ts   tìm lại requestId sau khi khóa
  sessions/sessions.service.ts             làm mới lại khi gặp token trước đó
apps/admin/
  vite-plugins/app-build.ts (+ .test)      số bản, version.json
  src/lib/app-update/{app-update.ts, use-app-update.ts} (+ test)
  src/components/layout/app-update-banner/ dải "Có bản mới"
  src/features/auth/components/logout-dialog/   hỏi khi còn ảnh chờ
  src/lib/motion/use-count-up.ts (+ test)
  src/lib/rental/energy-label.ts (+ test)
  src/lib/format/parse-number-input.ts     dấu thập phân
infra/systemd/motorent-backup.{service,timer}
infra/scripts/tests/backup-timer.test.sh
docs/runbook/truoc-khi-dung-that.md
docs/phases/phase-1a/F1a.15-hoan-thien.md
```

---

### Task 1: A3 và A2 — Mỗi khoản tiền mặt vào đúng một lần chốt

**Files:**

- Create: migration `apps/api/prisma/migrations/20261213070000_cash_closing_stamps/migration.sql`
- Modify:
  - `apps/api/prisma/schema.prisma`, `apps/api/src/modules/cash/cash-closings.service.ts`, `packages/contracts/src/errors.ts`;
  - `apps/admin/src/features/cash/components/*` (form chốt), `apps/admin/src/i18n/messages/vi.json`.
- Test: `apps/api/test/cash.e2e-spec.ts`, `apps/admin/src/features/cash/components/cash-page/cash-page.test.tsx`

**Interfaces:**

- **Prisma:**
  - `Payment.cashClosingId String? @map("cash_closing_id")` với quan hệ `cashClosing CashClosing? @relation("ClosingPayments", …)`;
  - `DepositMovement.cashClosingId` tương tự, quan hệ `"ClosingDeposits"`;
  - `CashClosing` có `payments Payment[] @relation("ClosingPayments")`, `deposits DepositMovement[] @relation("ClosingDeposits")`;
  - index `@@index([receivedById, cashClosingId])` trên Payment, `@@index([byId, cashClosingId])` trên DepositMovement.
- **SQL gắn dòng cũ**, sau khi thêm cột: mỗi dòng `CASH` của `payments` (theo `received_by_id`, `received_at`) và của `deposit_movements` loại `RECEIVED`/`REFUNDED` (theo `by_id`, `at`) gắn vào lần chốt cùng người có `(from_at, until_at]` chứa giờ của dòng. `from_at` null nghĩa là từ đầu.
- **`openPeriod(db, userId, until)`:** dòng tiền mặt của người đó có `cashClosingId: null` và giờ ≤ `until`. `from` vẫn là `untilAt` của lần chốt trước, chỉ để hiển thị.
- **`submit`:**
  1. Ghi lần chốt.
  2. `updateMany` gắn `cashClosingId` cho đúng các id đã tính, kèm điều kiện `cashClosingId: null`.
  3. Số dòng gắn được khác số dòng đã tính thì `409 CASH_CHANGED`, và transaction quay lui.
- **Lỗi mới** `CASH_NOTHING_TO_CLOSE` (422): kỳ mở không có dòng nào, `foreignCash` rỗng, `countedVnd` 0, `receivedFromOwnerVnd` 0.
- **A2:** kỳ mở không có dòng nào thì nút "Chốt tiền" tắt, và có dòng chữ `cash.nothingToClose`: "Không có tiền mặt nào để chốt."

- [ ] **Step 1: Viết test e2e** trong `cash.e2e-spec.ts`:
  - **"takes a payment saved after a closing read into the next closing":**
    - Nhân viên chốt két, gọi đó là lần chốt C1 với `until` U1.
    - Ghi thẳng bằng Prisma một khoản thu `CASH` 70.000 của nhân viên đó, `receivedAt` = U1 − 1 phút, trên hợp đồng của họ. Đây là giả lập một transaction commit muộn.
    - `current` có `expectedVnd` 70.000.
    - Chốt lần nữa (C2): `expectedVnd` 70.000. C1 đọc lại không đổi. `current` sau đó: `expectedVnd` 0.
  - **"refuses a closing with nothing in it":** người chưa có dòng nào gửi `countedVnd` 0 → `422 CASH_NOTHING_TO_CLOSE`. Gửi `countedVnd` 50.000 thì được nhận, vì có tiền thừa cần ghi lại.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- cash`. Expected: FAIL (`expectedVnd` 0 thay vì 70.000; `201` thay vì `422`).
- [ ] **Step 3: Cài đặt A3** theo Interfaces.
  - Tạo SQL bằng `pnpm exec prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script`, thêm câu gắn dòng cũ vào cuối file.
  - Áp vào DB dev bằng `pnpm exec prisma migrate deploy`, rồi chạy `pnpm exec prisma generate`.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build`. Expected: PASS, mọi test e2e cũ của `cash` vẫn qua.
- [ ] **Step 5: Test A2** trong `cash-page.test.tsx`: **"turns the close button off when there is no cash to close":** kỳ mở không có dòng nào → nút "Chốt tiền" bị tắt, có chữ "Không có tiền mặt nào để chốt." Chạy và thấy FAIL; cài đặt; chạy `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build` → PASS.
- [ ] **Step 6: Commit** — `fix(cash): stamp the rows a closing takes so a late payment goes into the next one`

---

### Task 2: A3 — Giữ phiên khi mất phản hồi làm mới

**Files:**

- Modify: `apps/api/src/modules/sessions/sessions.service.ts`
- Test: `apps/api/src/modules/sessions/sessions.service.spec.ts`

**Interfaces:**

- `rotate(refreshToken)`: hash bằng `previousRefreshTokenHash` và đã quá thời gian ân hạn thì:
  - `updateMany` có điều kiện `refreshTokenHash` = giá trị vừa đọc, đặt `refreshTokenHash` = hash của secret mới, `previousRefreshTokenHash` = hash vừa nhận, `rotatedAt` = bây giờ, rồi gia hạn `expiresAt`;
  - trả `{ refreshToken: <mới> }`.
  - Thua cuộc đua (`count` 0) thì đọc lại và xét như một lần gửi trong thời gian ân hạn.
- Trong thời gian ân hạn: như cũ (trả `refreshToken: null`).
- Hash không khớp cả hai: thu hồi phiên, như cũ.
- Sửa comment đầu class cho đúng cách làm mới.

- [ ] **Step 1: Viết test** trong `sessions.service.spec.ts`:
  - **"keeps the session when the answer to a refresh was lost":**
    - `rotate(T1)` → T2 (bỏ đi, coi như mất). Đồng hồ tiến quá thời gian ân hạn 1 giây.
    - `rotate(T1)` → token mới T3 (không null), cùng `sessionId`.
    - `rotate(T3)` → được.
  - **"revokes the session when a token the client was given comes back after a newer one":**
    - Làm như trên tới T3. `rotate(T2)` → `AUTH_REFRESH_INVALID`, phiên bị thu hồi.
    - Sau đó `rotate(T3)` cũng bị từ chối.
  - Test cũ "after the grace window, the previous token revokes the session" (hoặc tên tương đương) đổi thành hai test trên. Ghi một Ruling vào sổ.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && pnpm test -- sessions`. Expected: FAIL (lần gọi `rotate(T1)` thứ hai thu hồi phiên).
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e -- auth && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `fix(api): keep the session when the answer to a refresh is lost`

---

### Task 3: A3 và A2 — Gửi lại khi lần đầu còn đang lưu; khoản thu có requestId

**Files:**

- Create: migration `apps/api/prisma/migrations/20261213080000_payment_request_id/migration.sql`
- Modify:
  - `apps/api/src/modules/contracts/{contracts.service.ts, extensions.service.ts, swaps.service.ts, returns.service.ts}`, `apps/api/prisma/schema.prisma`, `packages/contracts/src/contracts.ts` (`recordPaymentRequestSchema`);
  - hộp thoại thu tiền ở `apps/admin/src/features/contracts/` (file đang gọi `recordPayment`).
- Test: `apps/api/test/{contracts.e2e-spec.ts, addenda.e2e-spec.ts, returns.e2e-spec.ts}`, test của hộp thoại thu tiền ở A2

**Interfaces:**

- **Sau khi khóa** (xe khi lập hợp đồng, hợp đồng với gia hạn, đổi xe, trả xe): tìm `requestId` lần nữa bằng `tx`. Có rồi thì trả bản đã lưu như nhánh gửi lại hiện có (`created: false`, controller trả `200`).
- **`Payment.requestId String? @unique @map("request_id")`.** `recordPaymentRequestSchema` thêm `requestId: z.uuid()`.
- **`recordPayment`:**
  - trước khi khóa: `requestId` đã có thì trả hợp đồng (`200`);
  - sau khi khóa: tìm lại;
  - lỗi unique trên `request_id` thì đọc lại và trả hợp đồng.
  - Controller trả `201` khi tạo mới, `200` khi gửi lại.
- **A2:** hộp thoại thu tiền giữ `requestId` từ `useState(() => crypto.randomUUID())`, tạo mới mỗi lần mở hộp thoại.

- [ ] **Step 1: Viết test e2e:**
  - `contracts.e2e-spec.ts`:
    - **"answers two copies of a new contract sent at once with the one contract":** `Promise.all` hai `POST /contracts` giống nhau, cùng `requestId` → cả hai `2xx`, cùng `id`, chỉ một hợp đồng có số giấy đó.
    - **"records a resent payment once":** `POST /contracts/:id/payments` hai lần cùng `requestId` (lần lượt, rồi `Promise.all`) → cùng kết quả, hợp đồng chỉ có một khoản thu đó; lần đầu `201`, lần sau `200`.
  - `addenda.e2e-spec.ts`: **"answers two copies of an extension sent at once with the one addendum"** và **"answers two copies of a swap sent at once with the one swap"**: `Promise.all` → cả hai `2xx`, chỉ một phụ lục.
  - `returns.e2e-spec.ts`: **"answers two copies of a return sent at once with the one return"**.
  - Dùng ngày và xe chưa dùng ở các test khác trong file, để không trùng lịch.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- contracts addenda returns`. Expected: FAIL (một bản sao nhận `409`/`422`; khoản thu thứ hai được ghi).
  - Nếu một test cuộc đua qua ngay trên code cũ, thì giữ test đó và ghi Ruling. Khi đó bằng chứng đỏ lấy từ một lần chạy với bước tìm lại bị tắt tạm.
- [ ] **Step 3: Cài đặt** theo Interfaces; migration như Task 1.
- [ ] **Step 4: Test A2:** hộp thoại thu tiền **"sends the same requestId when Lưu is pressed again after an error"** (MSW: lần đầu 503, lần hai 201; hai body có cùng `requestId`). Chạy thấy FAIL, rồi cài đặt.
- [ ] **Step 5: Chạy lại.** Lệnh: `pnpm --filter @motorent/contracts test && cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build && cd ../admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 6: Commit** — `fix(api): answer a resend that arrives while the first copy is saving; payments get a requestId`

---

### Task 4: A2 — Ảnh chờ gửi khi đăng xuất

**Files:**

- Create: `apps/admin/src/features/auth/components/logout-dialog/{logout-dialog.tsx, use-logout-dialog.ts, logout-dialog.module.css, logout-dialog.test.tsx}`
- Modify:
  - `apps/admin/src/lib/photos/{photo-queue-store.ts, photo-queue.ts, use-photo-queue.ts, use-photo-queue-runner.ts}`;
  - `apps/admin/src/app/authenticated-layout.tsx`, `apps/admin/src/i18n/messages/vi.json`.
- Test: `apps/admin/src/lib/photos/{photo-queue.test.ts, use-photo-queue-runner.test.tsx}`

**Interfaces:**

- **`QueuedPhoto.takenById?: string | null`.** Bản ghi cũ không có trường này. Không cần đổi `DB_VERSION`, vì IndexedDB không kiểm cấu trúc bản ghi.
- **`NewQueuedPhoto`** thêm `takenById: string`; `usePhotoQueue` lấy id từ `useSession()`.
- **`flushPhotoQueue(send, now, { now?, takenById })`:** chỉ gửi ảnh có `takenById` bằng tham số, hoặc không có `takenById`. `nextAttemptIn` xét cùng tập ảnh đó.
- **`usePhotoQueueRunner(userId: string)`:**
  - truyền `takenById`;
  - lời hỏi khi rời trang chỉ đếm ảnh của người đó.
- **`countUnsentPhotos(userId: string): Promise<number>`** trong `photo-queue.ts`: ảnh của người đó, hoặc không có `takenById`, gồm cả ảnh bị từ chối.
- **`useLogoutDialog(userId)`** trả về:
  - `request()`: đếm ảnh; bằng 0 thì đăng xuất luôn, lớn hơn 0 thì mở hộp thoại;
  - `open`, `count`, `confirm()`, `cancel()`.
- **i18n `auth.logoutPending`:**
  - `title`: "Còn {count} ảnh chưa gửi";
  - `body`: "Ảnh sẽ nằm lại trên điện thoại này và gửi khi bạn đăng nhập lại. Người khác đăng nhập trên máy này sẽ không gửi ảnh của bạn.";
  - `stay`: "Ở lại";
  - `leave`: "Vẫn đăng xuất".

- [ ] **Step 1: Viết test:**
  - `photo-queue.test.ts`:
    - **"sends only the photos of the person signed in"**: hai ảnh của "u-staff" và "u-owner"; flush với `takenById: 'u-owner'` → chỉ ảnh của chủ tiệm được gửi.
    - **"still sends a photo queued before photos named their taker"**: ảnh không có `takenById` được gửi.
    - **"counts a person's unsent photos, refused ones included"**.
  - `logout-dialog.test.tsx`:
    - **"asks before signing out while photos wait"**: có 2 ảnh của người đang đăng nhập; bấm đăng xuất → thấy "Còn 2 ảnh chưa gửi"; bấm "Ở lại" → chưa gọi `/auth/logout`; bấm lại rồi chọn "Vẫn đăng xuất" → gọi.
    - **"signs out at once with no photo waiting"**.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm test -- photo-queue logout-dialog`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces. `AuthenticatedLayout` đưa `request` vào `onLogout` của `AppShell` và vẽ `LogoutDialog` (dùng `Dialog` có sẵn).
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `fix(admin): photos send only under the name of who took them; ask before signing out with photos waiting`

---

### Task 5: A2 — Báo có bản mới, mời tải lại

**Files:**

- Create:
  - `apps/admin/vite-plugins/app-build.ts`, `apps/admin/vite-plugins/app-build.test.ts`;
  - `apps/admin/src/lib/app-update/{app-update.ts, use-app-update.ts, use-app-update.test.tsx}`;
  - `apps/admin/src/components/layout/app-update-banner/{app-update-banner.tsx, app-update-banner.module.css}`.
- Modify:
  - `apps/admin/vite.config.ts`, `apps/admin/src/vite-env.d.ts` (hoặc file khai báo global đang có), `apps/admin/tsconfig.json` (gồm `vite-plugins`);
  - `apps/admin/src/components/layout/app-shell/app-shell.tsx`, `apps/admin/src/i18n/messages/vi.json`.

**Interfaces:**

- **`appBuild(buildId?: string): Plugin`:**
  - `config()` trả `define: { __APP_BUILD_ID__: JSON.stringify(id) }`;
  - `generateBundle` phát asset `version.json` = `{"build": id}`;
  - `configureServer` trả cùng nội dung ở `/version.json`.
  - `id = buildId ?? process.env.APP_BUILD_ID ?? randomUUID()`.
- **`app-update.ts`:**
  - `export const APP_BUILD_ID: string = __APP_BUILD_ID__`;
  - `APP_UPDATE_CHECK_MS = 5 * 60 * 1000`;
  - `fetchServedBuild(): Promise<string | null>`: `fetch('/version.json', { cache: 'no-store' })`, đọc bằng zod `{ build: z.string().min(1) }`; lỗi mạng, HTTP lỗi hay JSON hỏng → `null`.
- **`useAppUpdate(): { updateReady: boolean; reload: () => void }`:**
  - kiểm tra theo `setInterval(APP_UPDATE_CHECK_MS)`, khi `visibilitychange` sang `visible`, và khi có sự kiện `online`;
  - `null` hoặc trùng số bản thì không đổi gì;
  - khác số bản thì `updateReady = true` và gỡ mọi lắng nghe.
- **`AppUpdateBanner`:** `role="status"`, chữ `appUpdate.ready` ("Có bản mới của trang quản lý."), nút `appUpdate.reload` ("Tải lại") gọi `window.location.reload()`. Nằm trên đầu phần nội dung của `AppShell`.

- [ ] **Step 1: Viết test:**
  - `app-build.test.ts`: **"emits version.json with the build id and defines it for the code"**: gọi `config()` và `generateBundle` của plugin với `emitFile` giả → `define.__APP_BUILD_ID__` là `'"b-1"'`; asset `version.json` có `{"build":"b-1"}`.
  - `use-app-update.test.tsx` (MSW cho `*/version.json`, fake timers):
    - **"offers a reload when the served build differs"**: hiện "Có bản mới của trang quản lý." sau một lần `visibilitychange`.
    - **"stays quiet when the build is the same"**.
    - **"stays quiet when version.json cannot be read"** (500, rồi JSON sai).
    - **"checks again every five minutes"**: lần đầu trùng; sau 5 phút server trả số khác → có dải.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm test -- app-build app-update`. Expected: FAIL (không tìm thấy module).
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build && test -f dist/version.json`. Expected: PASS, và có `dist/version.json`.
- [ ] **Step 5: Commit** — `feat(admin): offer a reload when a new version is deployed`

---

### Task 6: Nhập số đúng; "Mức pin" cho xe điện

**Files:**

- Create: `apps/admin/src/lib/rental/energy-label.ts`, `apps/admin/src/lib/rental/energy-label.test.ts`
- Modify:
  - `apps/admin/src/lib/format/parse-number-input.ts`;
  - `packages/contracts/src/contracts.ts` (`contract.vehicle.type`), `apps/api/src/modules/contracts/` (nơi dựng `vehicle` của hợp đồng);
  - `apps/admin/src/features/contracts/components/{contract-page/contract-page.tsx, contract-correction-form/contract-correction-form.tsx, contract-form-page/use-contract-form-view.ts, return-page/return-form.tsx}`, `apps/admin/src/features/contracts/model/use-swap-form.ts`;
  - fixture hợp đồng của test A2.
- Test: `apps/admin/src/lib/format/parse-number-input.test.ts`, `contract-page.test.tsx`, `apps/api/test/contracts.e2e-spec.ts`

**Interfaces:**

- `energyLabelKey(type: VehicleType): 'contracts.battery' | 'contracts.fuel'`.
- `contractSchema.vehicle` thêm `type: vehicleTypeSchema`. A3 đọc từ dòng xe của xe trên hợp đồng.

- [ ] **Step 1: Viết test:**
  - `parse-number-input.test.ts`:
    - `parseNumberInput('3,4,', 1).value` → 3.4;
    - `parseNumberInput('3,4.', 1).value` → 3.4;
    - `parseNumberInput('3,', 1)` → `{ integer: '3', fraction: '', value: 3 }`, như cũ;
    - `parseVnd('150.000,00 đ')` → 150000; `parseVnd('150,000.00')` → 150000; `parseVnd('150000.5')` → 150000;
    - `parseVnd('1.500.000')` → 1500000; `parseVnd('150,000')` → 150000; `parseVnd('-50.000')` → 50000, như cũ.
  - `energy-label.test.ts`: `ELECTRIC` → `contracts.battery`, `SCOOTER` và `MANUAL` → `contracts.fuel`.
  - `contract-page.test.tsx`: **"says Mức pin for an electric bike"**: hợp đồng có `vehicle.type: 'ELECTRIC'` → có "Mức pin", không có "Mức xăng".
  - `contracts.e2e-spec.ts`: hợp đồng đọc về có `vehicle.type`.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm test -- parse-number-input energy-label contract-page`. Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Ba chỗ đang tự viết phép chọn (`use-contract-form-view.ts`, `return-form.tsx`, `use-swap-form.ts`) chuyển sang `energyLabelKey`.
- [ ] **Step 4: Chạy lại.** Lệnh: `pnpm --filter @motorent/contracts test && pnpm --filter @motorent/contracts build && cd apps/api && pnpm lint && pnpm typecheck && LOG_LEVEL=silent pnpm test:e2e -- contracts && pnpm build && cd ../admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `fix(admin): read pasted amounts and a stray decimal mark right; Mức pin for electric bikes`

---

### Task 7: A2 — Màn hình của chủ tiệm: các lỗi nhỏ gặp ngay

**Files:**

- Modify:
  - `apps/admin/src/features/home/` (thẻ cảnh báo);
  - `apps/admin/src/features/settings/components/contract-books-page/*`;
  - `apps/admin/src/features/contracts/components/contracts-page/*`, `apps/admin/src/features/audit/components/{audit-page,audit-entry}/*`;
  - `apps/admin/src/features/lookup/components/fine-lookup-page/*`, `apps/admin/src/lib/csv/download-csv.ts`;
  - `apps/admin/src/features/calendar/components/calendar-page/use-calendar-page.ts`, `apps/admin/src/features/contracts/components/contract-page/contract-page.tsx`, `use-contract-form-view.ts` (nối danh sách);
  - `packages/contracts/src/contracts.ts` (`contract.customer.nationality`), A3 nơi dựng `customer` của hợp đồng;
  - `apps/admin/src/i18n/messages/vi.json`.
- Test: test của từng trang ở trên, cộng `apps/admin/src/lib/csv/download-csv.test.ts`

**Interfaces:**

- `contractSchema.customer` thêm `nationality: z.string().nullable()` (mã nước như trang khách). Tên nước qua `country-name.ts` có sẵn.
- `CSV_URL_REVOKE_MS = 60_000` trong `download-csv.ts`.
- `audit.values.<VALUE>`: bản dịch cho mọi giá trị enum có thể xuất hiện trong nhật ký:
  - trạng thái hợp đồng và đơn giữ; hình thức thu; loại khoản thu; loại cọc;
  - vai trò; loại xe; hạng bằng; loại giấy tờ; loại ảnh; loại cảnh báo.
  - Lấy danh sách từ các enum ở `packages/contracts`.

- [ ] **Step 1: Viết test**, mỗi dòng là một test ở file test của trang tương ứng:
  - **"shows an error with Thử lại when alerts cannot load"** (home-page): `/alerts` trả 500 → "Không tải được cảnh báo." và nút "Thử lại"; bấm → gọi lại.
  - **"explains contract books when there is none yet"** (contract-books-page): danh sách rỗng → câu giải thích và nút "Thêm cuốn".
  - **"folds the filters on a phone and counts the ones on"** (contracts-page và audit-page): có `?status=ALL&q=An` → nhãn "Bộ lọc (2)" trên một `<details>` đang đóng.
  - **"clears the lookup form with Bỏ lọc"** (contracts-page): gõ chữ, áp dụng, bấm "Bỏ lọc" → ô chữ rỗng.
  - **"tells the cut-off from the list limit, and says newest only when sorted so"** (contracts-page).
  - **"shows the guest's country and document type"** (fine-lookup-page): khách `nationality: 'KR'`, `documentType: 'PASSPORT'` → thấy tên nước và "Hộ chiếu".
  - **"translates enum values and lists object fields"** (audit-entry):
    - `status: 'ACTIVE'` → "Đang thuê";
    - giá trị `{ amountVnd: 50000, method: 'CASH' }` → hai dòng con đã dịch;
    - mảng `['A1', 'A2']` → "A1 và A2".
  - **"names a row with no label by its kind only"** (audit-entry): `entityType: 'ContractBook'`, `label: null` → "Cuốn hợp đồng", không có id.
  - **"keeps the CSV link alive for a minute"** (download-csv): fake timers; `URL.revokeObjectURL` chưa gọi ngay sau khi bấm, đã gọi sau 60 giây.
  - **"joins the riders' names as a list"** (contract-page): hai người lái → "Lan và Minh" (theo `format.list` tiếng Việt).
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm test`. Expected: FAIL ở các test mới.
- [ ] **Step 3: Cài đặt.** Thêm `nationality` vào A3, kèm một dòng kiểm tra trong `lookup.e2e-spec.ts`. Phần lọc dùng `<details>` mở sẵn khi rộng hơn 760 px (thuộc tính `open` do hook đặt theo `matchMedia("(min-width: 761px)")`).
- [ ] **Step 4: Chạy lại.** Lệnh: `pnpm --filter @motorent/contracts build && cd apps/api && pnpm lint && pnpm typecheck && LOG_LEVEL=silent pnpm test:e2e -- lookup && pnpm build && cd ../admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `fix(admin): owner screens — alerts error, empty books, folded filters, log values, fine lookup country`

---

### Task 8: A2 — Hiệu ứng Vitrea

**Files:**

- Create: `apps/admin/src/lib/motion/use-count-up.ts`, `apps/admin/src/lib/motion/use-count-up.test.ts`
- Modify:
  - `apps/admin/src/styles/tokens.css` (token mới);
  - CSS module: `card`, `list-row`, `button`, `dialog`, `toast`, `app-shell`;
  - trang dùng đếm số: `features/home/components/home-page/*` (số hợp đồng đang thuê), `features/revenue/components/revenue-page/*` (tổng);
  - `apps/admin/playwright.config.ts` (`reducedMotion: 'reduce'`).

**Interfaces:**

- `COUNT_UP_MS = 1100`.
- `useCountUp(target: number): number`:
  - lần đầu đếm từ 0; khi `target` đổi thì đếm từ số đang hiện;
  - đường cong `1 - (1 - p)^3`, làm tròn tới số nguyên, không vượt `target`;
  - `prefers-reduced-motion: reduce` (đọc bằng `matchMedia`) → trả thẳng `target`;
  - hủy `requestAnimationFrame` khi unmount.
- Token, keyframes và thời lượng đúng như phần "Hiệu ứng Vitrea" ở Quyết định. Card và dòng danh sách lệch nhau bằng `:nth-child(2)` … `:nth-child(6)` (card) và `:nth-child(2)` … `:nth-child(8)` (dòng), nhân với `--stagger-card` / `--stagger-item` qua `calc()`.

- [ ] **Step 1: Viết test** `use-count-up.test.ts` (fake timers, `requestAnimationFrame` theo timers):
  - **"counts from zero to the target in 1.1 s"**: sau 0 ms → 0; sau 1100 ms → target.
  - **"counts on from the shown number when the target changes"**: 10 → 20; ngay sau khi đổi vẫn ≥ 10.
  - **"never goes past the target"**: lấy mẫu trong lúc đếm, mọi giá trị ≤ target.
  - **"shows the target at once when motion is reduced"**: `matchMedia` trả `matches: true` → lần đầu đã là target.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm test -- use-count-up`. Expected: FAIL (không tìm thấy module).
- [ ] **Step 3: Cài đặt hook,** rồi dùng ở Hôm nay và Doanh thu. Test cũ của hai trang đọc số cuối: trong `vitest.setup.ts`, mock `matchMedia` mặc định `reduce: true`, để test trang thấy số ngay.
- [ ] **Step 4: Cài đặt CSS** theo Quyết định.
  - Mọi giá trị đi qua token; `css-values.test.ts` phải còn xanh.
  - Hộp thoại dùng `@starting-style` và `transition-behavior: allow-discrete` cho `display` và `overlay`.
  - Playwright: `use.contextOptions.reducedMotion = 'reduce'`.
- [ ] **Step 5: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 6: Xem bằng mắt** trên `pnpm dev` (Chrome DevTools, 375 px và 1440 px):
  - card hiện ra không bị cắt bóng sau khi chạy xong;
  - nút nảy khi nhấn; hộp thoại mở và đóng mượt;
  - bật "Emulate prefers-reduced-motion: reduce" thì không còn chuyển động.
  - Lỗi tìm thấy: sửa, rồi chạy lại Step 5.
- [ ] **Step 7: Commit** — `feat(admin): Vitrea motion — card reveal, list rise, chrome intro, press, dialog, toast, count-up`

---

### Task 9: Hạ tầng — Sao lưu theo giờ Việt Nam; sổ tay trước khi dùng thật

**Files:**

- Create: `infra/systemd/motorent-backup.service`, `infra/systemd/motorent-backup.timer`, `infra/scripts/tests/backup-timer.test.sh`, `docs/runbook/truoc-khi-dung-that.md`
- Modify: `docs/runbook/vps-setup.md` (mục 7), `docs/runbook/backup-restore.md` (lịch), `.github/workflows/ci.yml` (chạy test mới)
- Delete: `infra/cron/motorent-backup`

**Interfaces:**

- **Timer:**
  - `[Timer] OnCalendar=*-*-* 03:00:00 Asia/Ho_Chi_Minh`, `Persistent=true`, `Unit=motorent-backup.service`;
  - `[Install] WantedBy=timers.target`.
- **Service:**
  - `[Service] Type=oneshot`, `User=motorent`, `Group=motorent`, `ExecStart=/opt/motorent/current/infra/scripts/backup-db.sh nightly`;
  - `Nice=10`, `TimeoutStartSec=30min`.
- **`backup-timer.test.sh`:**
  - đọc giá trị `OnCalendar` trong file timer, chạy `systemd-analyze calendar --iterations=1 "<giá trị>"`, rồi kiểm dòng `(in UTC)` có `20:00:00 UTC`;
  - kiểm file service có `User=motorent` và gọi `backup-db.sh nightly`;
  - máy không có `systemd-analyze` thì in lý do và thoát `1`, không bỏ qua trong im lặng.
- **`truoc-khi-dung-that.md`** — các bước theo thứ tự, mỗi bước có lệnh và cách kiểm:
  1. **Điều kiện dùng thật (§6.10):** license Vitrea; pháp lý ảnh giấy tờ; sao lưu và khôi phục đã thử (trỏ `backup-restore.md`, mục "Thử khôi phục").
  2. **Xóa dữ liệu và ảnh giả trên Production:**
     - sao lưu trước bằng `backup-db.sh manual`;
     - dừng `api`;
     - trong container postgres: `DROP SCHEMA public CASCADE; CREATE SCHEMA public;`;
     - `run --rm migrate`;
     - `aws s3 rm s3://<bucket ảnh riêng tư> --recursive`, và cùng lệnh với prefix ảnh dòng xe ở bucket công khai;
     - khởi động lại.
     - Ghi rõ: **chỉ làm trước khi có dữ liệu thật.**
  3. **Tạo tài khoản chủ tiệm** bằng `pnpm user:create-owner` (như `vps-setup.md` mục 10), rồi tạo tài khoản nhân viên trong A2.
  4. **Nhập dữ liệu thật** (§9): cài đặt tiệm, giờ mở cửa, cơ sở, dòng xe, xe và km hiện tại, 4 mức giá, bảng phí, phí giao, cuốn hợp đồng (nếu đã in).
  5. **Bỏ basic auth của A2 và A3 ở Caddy** (§6.2), giữ basic auth của web.
  6. **Thử trên điện thoại thật** (iPhone Safari, Android Chrome):
     - đăng nhập;
     - lập một hợp đồng thử, chụp đủ ảnh, tắt mạng chụp tiếp, bật mạng thấy ảnh gửi;
     - trả xe;
     - chốt tiền;
     - xóa hợp đồng thử bằng cách sửa hoặc ghi chú. Hợp đồng thử ghi rõ "THỬ"; hoặc làm bước 6 trước bước 2.
  7. **Theo dõi tuần đầu:**
     - cảnh báo "Sao lưu không chạy" ở Hôm nay;
     - `journalctl -u motorent-backup`;
     - `docker compose logs api`.

- [ ] **Step 1: Viết `backup-timer.test.sh`** và hai file unit. Chạy trước khi có file unit: `wsl -d Ubuntu -- bash infra/scripts/tests/backup-timer.test.sh`. Expected: FAIL (không có file).
- [ ] **Step 2: Viết hai file unit.** Chạy lại lệnh trên. Expected: PASS (`20:00:00 UTC`). `shellcheck infra/scripts/tests/backup-timer.test.sh` sạch (chạy trong WSL nếu Git Bash không có).
- [ ] **Step 3: Sửa tài liệu và CI:**
  - `vps-setup.md` mục 7: cài bằng `install -m 644 infra/systemd/motorent-backup.* /etc/systemd/system/` rồi `systemctl daemon-reload && systemctl enable --now motorent-backup.timer`. Kiểm bằng `systemctl list-timers motorent-backup.timer`; nếu đã cài cron cũ thì gỡ `/etc/cron.d/motorent-backup`.
  - CI chạy thêm `bash infra/scripts/tests/backup-timer.test.sh`.
  - Viết `truoc-khi-dung-that.md` theo Interfaces.
- [ ] **Step 4: Commit** — `fix(infra): nightly backup on a systemd timer at 03:00 Da Nang time; before-real-use runbook`

---

### Task 10: Thử cả luồng trên stack Docker và cập nhật tiến độ

**Files:**

- Create: `apps/admin/e2e/resilience.spec.ts`, `docs/phases/phase-1a/F1a.15-hoan-thien.md`
- Modify:
  - `docs/phases/phase-1a/README.md`;
  - tài liệu tính năng có liên quan: `F1a.01` (phiên), `F1a.08` (ảnh và đăng xuất), `F1a.12` (chốt tiền), `F1a.02` (timer).

**Interfaces:**

- Consumes: mọi task trước; `makeContract`, `addBike`, `addStaff`, `runId` của `e2e/support/rental.ts`.
- Kiểm `C:` còn ít nhất 10 GB trống trước khi build stack.

- [ ] **Step 1: Viết test Playwright** `resilience.spec.ts`:
  - **"a resent payment is recorded once":**
    - nhân viên lập hợp đồng; mở "Thu tiền";
    - `page.route` cho `POST …/payments` lần đầu: gửi tới server (`route.fetch()`) rồi `route.abort()`, coi như mất phản hồi;
    - bấm "Lưu", thấy lỗi; bấm "Lưu" lần nữa → thành công;
    - trang hợp đồng có đúng một khoản thu đó.
  - **"asks before signing out with a photo waiting":**
    - chặn `POST …/photos` (abort); chụp một ảnh ở trang hợp đồng;
    - bấm đăng xuất → thấy "Còn 1 ảnh chưa gửi"; "Ở lại" vẫn ở trang;
    - bỏ chặn → ảnh gửi đi; đăng xuất không hỏi nữa.
  - **"offers a reload after a deploy":** `page.route('**/version.json')` trả số bản khác; bắn `visibilitychange` → thấy "Có bản mới…"; bấm "Tải lại" → trang tải lại.
- [ ] **Step 2: Build lại stack, migrate, chạy:**
  - Lệnh như kế hoạch 6 (`docker compose -p motorent-local … --profile tools build`, `run --rm migrate`, `up -d --wait`), rồi `cd apps/admin && E2E_OWNER_USERNAME=chu E2E_OWNER_PASSWORD="$(cat ../../.superpowers/e2e-owner-password)" pnpm e2e`.
  - Expected: PASS trên Chromium và WebKit, không vi phạm CSP.
  - **Theo dõi `holds.spec.ts:120` trên WebKit** (lần trước đứng ở nút đăng nhập ngay sau khi build lại stack):
    - chạy bộ test 2 lần;
    - nếu đứng lại lần nữa thì xem trace, rồi sửa hoặc ghi Ruling kèm bằng chứng.
  - Xong thì xóa các image `<none>` mà lần build này để lại.
- [ ] **Step 3: Thử tay** ở 375 px sáng và 1440 px tối:
  - Hôm nay (đếm số, card hiện ra), Tiền cuối ngày (két rỗng), Doanh thu, Nhật ký (giá trị đã dịch), danh sách hợp đồng (bộ lọc gập), Cuốn hợp đồng (rỗng), hộp thoại thu tiền;
  - lịch xe có thanh quá giờ (icon, WCAG 1.4.1);
  - một lượt với giảm chuyển động.
  - Lỗi tìm thấy: viết test đỏ trước, rồi sửa.
- [ ] **Step 4: Tài liệu:**
  - `F1a.15-hoan-thien.md`, trạng thái "Xong", có checklist như F1a.11: chốt tiền bền, gửi lại, phiên, ảnh và đăng xuất, bản mới, nhập số, mức pin, hiệu ứng, timer sao lưu, sổ tay;
  - các file F1a có liên quan thêm một dòng;
  - `README.md` của phase-1a:
    - kế hoạch 7 chuyển "Xong", có link tới file kế hoạch;
    - bảng tính năng thêm F1a.15;
    - mục "Điều kiện dùng thật" trỏ tới `docs/runbook/truoc-khi-dung-that.md`.
  - Kế hoạch 1 và F1a.02 vẫn "Đang làm", vì chưa triển khai lên VPS (việc của người làm).
- [ ] **Step 5: Commit** — `test(admin): end-to-end resends, photos at sign-out, new version; track F1a.15`
