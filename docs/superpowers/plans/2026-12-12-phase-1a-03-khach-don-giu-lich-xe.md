# Phase 1a, kế hoạch 3/6: Khách, đơn giữ, lịch xe — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nhân viên nhận tin khách hỏi xe, tìm hoặc thêm khách, giữ một chiếc xe cho khung giờ khách muốn, kèm nơi giao xe và phí giao tính từ quãng đường thật. A2 cảnh báo khi trùng lịch, đánh dấu đơn quá giờ nhận, và có màn hình Lịch xe cho cả tiệm. Mọi thao tác được ghi vào nhật ký.

**Architecture:**

- Quy tắc dùng chung (khoảng thời gian trùng nhau, đơn quá giờ nhận, chuẩn hóa số giấy tờ và số điện thoại) là hàm thuần trong `packages/contracts`, như quy tắc tính tiền của kế hoạch 2.
- A3 thêm 3 module: `customers` (khách và người lái), `holds` (đơn giữ, kiểm tra trùng lịch, lịch xe) và `delivery` (tính quãng đường qua Google Routes API, có thể tắt). Kiểm tra trùng lịch khóa dòng của xe trong transaction, nên hai nhân viên lưu cùng lúc không qua mặt được cảnh báo.
- A2 thêm 3 feature (`customers`, `holds`, `calendar`), một ô nhập ngày giờ theo giờ của tiệm, và mục "Thêm" cho thanh điều hướng trên điện thoại.

**Tech Stack:** như kế hoạch 1 và 2. Không thêm thư viện mới. Gọi Google Routes API bằng `fetch` có sẵn của Node 24.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md` (đã duyệt 2026-12-12). Kế hoạch trước: `2026-12-12-phase-1a-01-nen-mong.md`, `2026-12-12-phase-1a-02-xe-gia-cai-dat.md`.

## Vị trí trong Phase 1a

| #     | Kế hoạch                                   | Kết quả dùng được                                                                                    |
| ----- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| 1     | Nền móng                                   | Đăng nhập, tài khoản, nhật ký thao tác (phần ghi), triển khai, sao lưu                               |
| 2     | Xe, giá và cài đặt                         | Cơ sở, dòng xe, xe, 4 mức giá và hàm tính giá, bảng phí, phí giao, cài đặt tiệm                      |
| **3** | **Khách, đơn giữ, lịch xe** (tài liệu này) | Khách, người lái, đơn giữ (cảnh báo trùng lịch, đánh dấu quá giờ), lịch xe, tính quãng đường giao xe |
| 4     | Hợp đồng và ảnh                            | Hợp đồng từ giấy, ảnh (S3), tiền cọc, khoản thu, giảm giá, phụ thu; ảnh dòng xe                      |
| 5     | Gia hạn, đổi xe, trả xe                    | Các phụ lục, biên bản trả xe, khấu trừ cọc, hoàn tiền                                                |
| 6     | Kiểm soát và hoàn thiện                    | Hôm nay, doanh thu, tiền cuối ngày, cảnh báo, tra cứu, phạt nguội, xem nhật ký                       |

**Không có trong kế hoạch này** (để khỏi làm hai lần):

- Ảnh bằng lái hoặc IDP của người lái: cần S3, làm ở kế hoạch 4. Ở đây người lái chỉ có hạng, số, ngày cấp.
- Số lần thuê và lịch sử thuê của khách: đếm từ hợp đồng, có từ kế hoạch 4 (tra cứu ở kế hoạch 6). Trang khách ở đây chỉ liệt kê đơn giữ.
- Đổi đơn giữ thành hợp đồng (trạng thái `CONVERTED`): kế hoạch 4. Ở đây trạng thái đó đã có trong dữ liệu nhưng chưa có thao tác nào đặt nó.
- Hợp đồng trên lịch xe: kế hoạch 4 thêm loại mục `CONTRACT` vào cùng hàm kiểm tra trùng lịch và cùng api lịch.
- Tới lấy xe khi trả: kế hoạch 5, cùng biên bản trả xe.
- Trạng thái xe trên A1 (§6.4): Phase 1b, tính từ cùng dữ liệu lịch.

## Global Constraints

Mọi ràng buộc chung của kế hoạch 1 và 2 vẫn giữ nguyên (tiếng Việt cho tài liệu, code tiếng Anh, i18n, TypeScript strict, không barrel, tách JSX/logic/style, CSS token, test cho mọi thay đổi, Conventional Commits, giờ lưu UTC và hiển thị theo `Asia/Ho_Chi_Minh`, mọi thay đổi ghi nhật ký trong cùng transaction). Thêm cho kế hoạch này, chép từ spec:

- **Khách hàng** (§6.3.1): họ tên, quốc tịch, số hộ chiếu hoặc CCCD, số điện thoại hoặc WhatsApp, khách sạn đang ở tại Đà Nẵng, người liên hệ khẩn cấp.
- **Người lái**, tách khỏi người thuê (ví dụ một cặp đôi thuê chung một xe): họ tên; bằng lái có hay không; nếu có thì hạng, số, ngày cấp.
- **Đơn giữ xe** (§6.3.1, Đã chốt): do nhân viên tạo, gồm xe, khách, giờ nhận, giờ trả, nơi giao nếu có, nhân viên tạo và ghi chú; trạng thái: đang giữ, đã thành hợp đồng, đã hủy; A2 cảnh báo khi trùng lịch.
- **Đơn quá giờ nhận** (§6.3.1, §8 mục 2): đơn quá giờ nhận mà chưa thành hợp đồng thì A2 đánh dấu cho nhân viên xử lý, **không tự hủy**.
- **Trạng thái cho thuê không lưu trên xe mà tính từ lịch** (§6.3.1).
- **Quãng đường giao xe** (§6.3.2): tính theo đường đi thực tế từ điểm giao nhận, không theo đường chim bay. A2 tự tính khi nhân viên nhập địa chỉ. Nhân viên sửa tay được, và A2 ghi lại lần sửa đó. Phí giao tính bằng `deliveryFee` của kế hoạch 2 với cài đặt hiện tại.
- **Dịch vụ tính quãng đường** (§7): phải có chi phí gần bằng 0 ở quy mô này và tuân điều khoản của nhà cung cấp.
- **1 ngày là 24 giờ, tính từ giờ nhận xe** (§6.3.2): giá xem trước của đơn giữ dùng `rentalPrice` của kế hoạch 2 với thời lượng từ giờ nhận tới giờ trả.
- **Ưu tiên điện thoại 375 px** (§6.7): nhân viên làm thủ tục bằng điện thoại.
- **Dữ liệu cá nhân** (§6.8, CLAUDE.md): repo công khai, nên mọi tên, số giấy tờ, số điện thoại trong test và tài liệu đều là dữ liệu giả.

## Quyết định của kế hoạch này (đề xuất của Claude, spec không nói)

- **Dịch vụ tính quãng đường: Google Routes API**, phương thức `computeRoutes`, `travelMode: 'DRIVE'`.
  - SKU Compute Routes Essentials có 10.000 lượt miễn phí mỗi tháng, tiệm chỉ dùng vài chục lượt. Điều khoản cho phép dùng thương mại.
  - Đã xem và bỏ: gói miễn phí của OpenRouteService (tài liệu của họ không thống nhất về dùng thương mại); chế độ `TWO_WHEELER` của Google (tính theo SKU Enterprise, chỉ 1.000 lượt miễn phí). Quãng đường ô tô ở Đà Nẵng gần với xe máy, và nhân viên sửa tay được.
  - Chỉ gửi đi hai địa chỉ (địa chỉ cơ sở và nơi giao), không gửi tên hay thông tin khác của khách.
  - Khóa api `GOOGLE_ROUTES_API_KEY` là tùy chọn. Chưa có khóa thì A2 báo "chưa tính được", nhân viên nhập km bằng tay, đơn vẫn lưu được.
- **Lưu kết quả tính** vào bảng `delivery_estimates` và trả về `estimateId`. Đơn giữ gửi lại `estimateId`; api tự lấy quãng đường của dịch vụ từ bảng, không tin con số do máy khách gửi. Đơn lưu cả `distanceMeters` (số dùng để tính phí) và `routedDistanceMeters` (số của dịch vụ, null nếu nhập tay). Hai số khác nhau là một lần sửa tay, và nhật ký giữ cả hai.
- **Cảnh báo trùng lịch là cảnh báo, không chặn** (spec: "cảnh báo"):
  - A2 gọi `POST /holds/check` trước khi lưu và hiện danh sách đơn trùng. Nhân viên chọn "Vẫn giữ xe" hoặc sửa lại.
  - Khi lưu, api kiểm tra lại trong transaction có khóa dòng xe. Trùng mà request không có `acknowledgeConflicts: true` thì trả 409 `SCHEDULE_CONFLICT`.
  - Hai khoảng thời gian trùng khi `a.start < b.end && b.start < a.end`. Trả 10:00, nhận 10:00 là nối tiếp, không trùng.
  - Xe đang bảo dưỡng cũng là một cảnh báo (`kind: 'MAINTENANCE'`), vì trạng thái kỹ thuật là trạng thái hiện tại, không có giờ.
- **Quá giờ nhận:** đơn `HELD` có `pickupAt` trước thời điểm hiện tại. Api tính ở mỗi lần đọc (trường `overdue`), không có job chạy nền.
- **Khách lúc giữ xe chỉ cần họ tên và số điện thoại.** Khách nhắn hỏi qua WhatsApp thì chưa đưa hộ chiếu; kế hoạch 4 bắt buộc giấy tờ khi lập hợp đồng. Số giấy tờ, khi có, là duy nhất theo loại giấy tờ (gõ "b 1234567" hay "B1234567" là một).
- **Quốc tịch** lưu mã ISO 3166-1 alpha-2; tên nước hiển thị bằng `Intl.DisplayNames` theo `LOCALE`, không có bảng tên nước trong code.
- **Thanh điều hướng trên điện thoại** có tối đa 4 mục và một mục "Thêm" mở danh sách các mục còn lại. Spec §6.3.5 có 11 màn hình, nên kế hoạch nào sau này cũng cần mục này. Trên máy tính, dock vẫn hiện đủ.

## Review Focus

Những tình huống spec không nói rõ nhưng dễ gây khó chịu nhất cho người dùng thật. Mỗi dòng có test ở task được ghi kèm.

1. **Điện thoại hay máy tính đặt múi giờ khác Đà Nẵng** (chủ tiệm đi nước ngoài, máy mượn): giờ gõ vào và giờ hiện ra vẫn là giờ Đà Nẵng, không lệch (Task 5, Task 8).
2. **Ranh giới trùng lịch:** trả 10:00 rồi nhận 10:00 không phải trùng, trùng 1 phút là trùng; đơn đã hủy không bao giờ gây trùng; sửa một đơn không báo trùng với chính nó (Task 1, Task 3).
3. **Một khách gõ theo nhiều kiểu:** số hộ chiếu có khoảng trắng hay chữ thường vẫn là một khách (409 ở ô số giấy tờ, không tạo bản thứ hai); tìm bằng số điện thoại có dấu cách hay `+84` vẫn ra khách (Task 1, Task 2).
4. **Dịch vụ quãng đường không dùng được** (chưa có khóa, hết hạn mức, mất mạng, không tìm thấy địa chỉ): nhân viên vẫn nhập km bằng tay và lưu được đơn; không có lỗi 500 (Task 4, Task 6).
5. **Đơn quá giờ nhận:** đơn còn giữ mà đã qua giờ nhận thì có nhãn "Quá giờ nhận" ở danh sách và trên lịch, không bị hủy; đơn nhận lúc chiều nay thì chưa có nhãn (Task 1, Task 3, Task 6).

---

## Cấu trúc file

```
packages/contracts/src/
├── countries.ts            COUNTRY_CODES (ISO 3166-1 alpha-2)
├── customers.ts            khách, người lái, documentKey, phoneKey (+ customers.test.ts)
├── holds.ts                đơn giữ, trùng lịch, quá giờ (+ holds.test.ts)
├── calendar.ts             truy vấn và kết quả của lịch xe
├── delivery-estimate.ts    yêu cầu và kết quả tính quãng đường
├── audit.ts, errors.ts     thêm hành động, loại bản ghi, mã lỗi
apps/api/
├── prisma/schema.prisma, prisma/migrations/<ts>_customers_holds/
├── src/modules/customers/  customers.controller.ts, customers.service.ts, drivers.controller.ts,
│                           drivers.service.ts, customers.rules.ts (+ .spec.ts), customers.module.ts
├── src/modules/holds/      holds.controller.ts, holds.service.ts, calendar.controller.ts,
│                           schedule.rules.ts (+ .spec.ts), holds.module.ts
├── src/modules/delivery/   delivery.controller.ts, delivery.service.ts, distance.service.ts,
│                           google-routes.distance.ts (+ .spec.ts), delivery.module.ts
└── test/                   customers.e2e-spec.ts, holds.e2e-spec.ts, delivery.e2e-spec.ts
apps/admin/src/
├── lib/time/               shop-time.ts (+ test)
├── lib/customers/          customers-api.ts, use-customer-search.ts
├── components/ui/          date-time-field/
├── components/layout/      app-shell (mục "Thêm")
├── features/customers/     api/, model/, components/{customers-page, customer-form-page, drivers-card}
├── features/holds/         api/, model/, components/{holds-page, hold-form-page, customer-picker,
│                           delivery-fields, quote-panel, conflict-warning, cancel-hold-dialog}
├── features/calendar/      model/{calendar-bars.ts (+ test), use-calendar.ts}, components/calendar-page
└── e2e/holds.spec.ts
docs/phases/phase-1a/       F1a.05-khach-hang.md, F1a.06-don-giu-lich-xe.md
docs/runbook/vps-setup.md   mục khóa Google Routes
```

---

### Task 1: Schema và quy tắc dùng chung cho khách, đơn giữ, lịch

**Files:**

- Create: `packages/contracts/src/{countries.ts, customers.ts, customers.test.ts, holds.ts, holds.test.ts, calendar.ts, delivery-estimate.ts}`
- Modify: `packages/contracts/src/audit.ts`, `packages/contracts/src/errors.ts`

**Interfaces:**

- `countries.ts`: `COUNTRY_CODES` (mảng đủ 249 mã alpha-2 hiện hành, viết hoa, theo thứ tự chữ cái), `countryCodeSchema = z.enum(COUNTRY_CODES)`, `type CountryCode`.
- `customers.ts`:
  - `DOCUMENT_TYPES = ['PASSPORT', 'NATIONAL_ID']`, `type DocumentType`;
  - `documentKey(number: string): string`: chỉ giữ chữ và số, viết hoa (`"b 123-4567"` → `"B1234567"`);
  - `phoneKey(phone: string): string`: chỉ giữ chữ số (`"+84 905 123 456"` → `"84905123456"`);
  - `phoneSearchKey(query: string): string`: `phoneKey` bỏ các số 0 ở đầu, để "0905 123" (cách gõ trong nước) khớp với số đã lưu dạng `+84 905 123 456`;
  - `customerInputSchema` (strictObject): `fullName` (trim, 1–120), `phone` (trim, 1–30, có ít nhất 6 chữ số, key `phoneNeedsDigits`), `phoneHasWhatsApp` (boolean), `nationality` (`countryCodeSchema` hoặc null), `documentType` (hoặc null), `documentNumber` (trim, viết hoa, 1–30, hoặc null), `hotel` (trim, 0–200), `emergencyContact` (trim, 0–200). Ràng buộc chéo: có `documentNumber` thì phải có `documentType` và ngược lại (key `documentIncomplete`, gắn vào trường còn thiếu);
  - `createCustomerRequestSchema = customerInputSchema`; `updateCustomerRequestSchema = customerInputSchema` (thay toàn bộ; khách không có "ngừng dùng");
  - `customerSchema`: các trường trên + `id`, `createdAt`, `updatedAt`; `customerDetailSchema = customerSchema` + `drivers: Driver[]`;
  - `customerListQuerySchema = z.object({ q: z.string().trim().max(60).default('') })`; `customerListResponseSchema = { data: Customer[] }`;
  - `driverInputSchema` (strictObject): `fullName` (1–120), `licenseClass` (`licenseClassSchema` của `fleet.ts`; `NONE` là không có bằng), `licenseNumber` (trim, 1–30, hoặc null), `licenseIssuedOn` (`calendarDateSchema` hoặc null). Ràng buộc: `NONE` thì hai trường kia phải null (`noLicenseHasNoDetails`); có bằng thì cần cả hai (`licenseNeedsNumber`, `licenseNeedsIssueDate`);
  - `createDriverRequestSchema`, `updateDriverRequestSchema` (đều là `driverInputSchema`), `driverSchema` (+ `id`, `customerId`, `createdAt`, `updatedAt`).
- `holds.ts`:
  - `HOLD_STATUSES = ['HELD', 'CONVERTED', 'CANCELLED']`, `type HoldStatus`;
  - `intervalsOverlap(a: TimeInterval, b: TimeInterval): boolean` với `interface TimeInterval { start: number; end: number }` (mili giây, nửa mở);
  - `holdIsOverdue(hold: { status: HoldStatus; pickupAt: string }, now: Date): boolean`;
  - `holdDurationMinutes(pickupAt: string, returnAt: string): number`: số phút tròn, làm tròn lên (dùng cho `rentalPrice`);
  - `holdDeliveryInputSchema = z.strictObject({ address (trim, 1–200), distanceMeters (int 0–`MAX_DELIVERY_METERS`của`delivery-fee.ts`), estimateId (entityId hoặc null) })`;
  - `holdInputSchema` (strictObject): `vehicleId`, `customerId`, `pickupAt`, `returnAt` (`timestampSchema`), `delivery` (`holdDeliveryInputSchema` hoặc null), `note` (trim, 0–500), `acknowledgeConflicts` (boolean). Ràng buộc: `returnAt > pickupAt` (key `returnBeforePickup`, ở `returnAt`); thời lượng không quá `MAX_RENTAL_DAYS` của `pricing.ts` (key `holdTooLong`, ở `returnAt`; ruling của review cuối kế hoạch 2);
  - `createHoldRequestSchema = holdInputSchema`, `updateHoldRequestSchema = holdInputSchema`, `cancelHoldRequestSchema = z.strictObject({ reason: trim 0–200 })`;
  - `holdCheckRequestSchema` (strictObject): `vehicleId`, `pickupAt`, `returnAt`, `holdId` (entityId hoặc null: đơn đang sửa), cùng hai ràng buộc thời gian;
  - `scheduleConflictSchema`: union theo `kind` — `{ kind: 'HOLD', holdId, customerName, pickupAt, returnAt }` hoặc `{ kind: 'MAINTENANCE' }`; `holdCheckResponseSchema = { conflicts: ScheduleConflict[] }`;
  - `holdSchema` (trả về): `id`, `status`, `vehicle: { id, plate, bikeModelId, bikeModelName }`, `customer: { id, fullName, phone, phoneHasWhatsApp }`, `pickupAt`, `returnAt`, `delivery: { address, distanceMeters, routedDistanceMeters: number | null } | null`, `note`, `cancelReason: string | null`, `overdue: boolean`, `createdBy: { id, displayName }`, `createdAt`, `updatedAt`;
  - `holdListQuerySchema = z.object({ status: holdStatusSchema.default('HELD'), customerId: entityIdSchema.optional() })`; `holdListResponseSchema = { data: Hold[] }`.
- `calendar.ts`: `CALENDAR_MAX_DAYS = 62`; kiểu `CalendarVehicle`, `CalendarEntry`, `CalendarResponse`; `calendarQuerySchema = z.object({ from, to })` (timestamp, `to > from`, không quá 62 ngày, key `calendarRangeTooLong`); `calendarResponseSchema = { vehicles: { id, plate, bikeModelName, technicalStatus }[], entries: { kind: 'HOLD', holdId, vehicleId, customerName, pickupAt, returnAt, overdue }[] }`.
- `delivery-estimate.ts`: `deliveryEstimateRequestSchema = z.strictObject({ locationId, address: trim 1–200 })`; `deliveryEstimateSchema = { id, locationId, address, distanceMeters, createdAt }`.
- `audit.ts`: thêm `CUSTOMER_CREATED`, `CUSTOMER_UPDATED`, `DRIVER_CREATED`, `DRIVER_UPDATED`, `HOLD_CREATED`, `HOLD_UPDATED`, `HOLD_CANCELLED`; loại bản ghi `Customer`, `Driver`, `Hold`.
- `errors.ts`: thêm `CONFLICT_DOCUMENT_TAKEN` (đã có khách với số giấy tờ này), `SCHEDULE_CONFLICT` (trùng lịch mà chưa xác nhận), `HOLD_CLOSED` (đơn đã hủy hay đã thành hợp đồng thì không sửa được), `DISTANCE_UNAVAILABLE` (dịch vụ quãng đường chưa cài hoặc đang lỗi), `ADDRESS_NOT_FOUND` (dịch vụ không tìm ra đường tới địa chỉ).

- [ ] **Step 1: Viết test `customers.test.ts` và `holds.test.ts`**

  ```ts
  it('keys a document and a phone the way staff type them', () => {
    expect(documentKey('b 123-4567')).toBe(documentKey('B1234567'));
    expect(phoneKey('+84 905 123 456')).toBe('84905123456');
    expect(phoneKey('+84 905 123 456')).toContain(phoneSearchKey('0905 123'));
  });
  it('needs a type with a document number, and the reverse', () => {
    const r = createCustomerRequestSchema.safeParse({ ...guest, documentType: null });
    // params.key documentIncomplete, path ['documentType']
  });
  it('accepts a guest known only by name and phone', () => {
    /* nationality, documentType, documentNumber null; hotel, emergencyContact '' */
  });
  it('asks a driver with a licence for its number and date, and one without for neither', () => {
    /* licenseNeedsNumber, licenseNeedsIssueDate, noLicenseHasNoDetails */
  });
  ```

  ```ts
  const at = (iso: string) => Date.parse(iso);
  it('treats a return at 10:00 and a pick-up at 10:00 as back to back, not a clash', () => {
    const first = { start: at('2026-12-20T02:00:00Z'), end: at('2026-12-21T03:00:00Z') };
    expect(intervalsOverlap(first, { start: first.end, end: first.end + 3_600_000 })).toBe(false);
    expect(intervalsOverlap(first, { start: first.end - 60_000, end: first.end + 3_600_000 })).toBe(
      true,
    );
  });
  it('marks a hold overdue once its pick-up has passed, and only while it is held', () => {
    const hold = { status: 'HELD' as const, pickupAt: '2026-12-20T02:00:00Z' };
    expect(holdIsOverdue(hold, new Date('2026-12-20T01:59:00Z'))).toBe(false);
    expect(holdIsOverdue(hold, new Date('2026-12-20T02:01:00Z'))).toBe(true);
    expect(holdIsOverdue({ ...hold, status: 'CANCELLED' }, new Date('2026-12-21T00:00:00Z'))).toBe(
      false,
    );
  });
  it('refuses a return before the pick-up and a hold longer than a year', () => {
    /* returnBeforePickup, holdTooLong on path ['returnAt'] */
  });
  it('rounds a hold up to whole minutes for the price', () => {
    expect(holdDurationMinutes('2026-12-20T02:00:00Z', '2026-12-21T02:00:30Z')).toBe(24 * 60 + 1);
  });
  ```

- [ ] **Step 2: Chạy và thấy fail.** Run: `pnpm --filter @motorent/contracts test`. Expected: FAIL (thiếu module).
- [ ] **Step 3: Viết các file theo mục Interfaces.** Khóa `params.key` mới có bản dịch ở `vi.json` (nhóm `validation`), thêm ở Task 5.
- [ ] **Step 4: Chạy test, lint, typecheck, build của contracts.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(contracts): customers, drivers, holds and calendar schemas with schedule rules`

---

### Task 2: A3 — bảng dữ liệu, khách và người lái

**Files:**

- Modify: `apps/api/prisma/schema.prisma`; Create: migration `<timestamp>_customers_holds`
- Create: `apps/api/src/modules/customers/*`
- Modify: `apps/api/src/modules/authz/subjects.ts`, `casl-ability.factory.ts` (+ spec), `apps/api/src/app.module.ts`
- Modify: `apps/api/test/support/http.ts` (tham số thay provider, xem Step 4), `apps/api/test/jest-e2e.json`
- Create: `apps/api/test/customers.e2e-spec.ts`

**Interfaces:**

- Prisma (theo cách đặt tên của các bảng có sẵn):
  - enum `DocumentType`, `HoldStatus` khớp contracts;
  - `Customer` (`customers`): `fullName`, `phone`, `phoneKey` (`@@index`), `phoneHasWhatsApp`, `nationality String?`, `documentType DocumentType?`, `documentNumber String?`, `documentKey String?`, `hotel`, `emergencyContact` (mặc định rỗng), thời gian; `@@unique([documentType, documentKey])` (Postgres cho phép nhiều dòng null);
  - `Driver` (`drivers`): `customerId` (FK, `onDelete: Restrict`, `@@index`), `fullName`, `licenseClass LicenseClass`, `licenseNumber String?`, `licenseIssuedOn DateTime? @db.Date`, thời gian;
  - `Hold` (`holds`): `vehicleId`, `customerId`, `createdById` (FK tới `users`, `onDelete: Restrict`), `pickupAt`, `returnAt`, `deliveryAddress String?`, `deliveryDistanceMeters Int?`, `routedDistanceMeters Int?`, `note` (mặc định rỗng), `status` (mặc định `HELD`), `cancelReason String?`, `cancelledAt DateTime?`, thời gian; `@@index([vehicleId, pickupAt])`, `@@index([status, pickupAt])`, `@@index([customerId])`;
  - `DeliveryEstimate` (`delivery_estimates`): `locationId` (FK), `address`, `distanceMeters`, `createdById` (FK), `createdAt`.
- CASL (`subjects.ts` thêm `Customer`, `Driver`, `Hold`, `DeliveryEstimate`):
  - chủ tiệm: `manage all`;
  - nhân viên: như cũ, cộng `create`, `read`, `update` cho `Customer`, `Driver`, `Hold`, và `create DeliveryEstimate`;
  - nhánh nhân viên viết là `else if (user.role === 'STAFF')`, không phải `else` trơn: vai trò người viết ở Phase 2 không được hưởng quyền của nhân viên (minor #7 của review cuối kế hoạch 2). Thêm test: một vai trò khác `OWNER` và `STAFF` không có quyền gì.
- Endpoint:

  | Method và đường dẫn           | Policy            | Trả về                                                                                                   |
  | ----------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------- |
  | `GET /customers?q=`           | `read Customer`   | `CustomerListResponse`: tối đa 20 khách, mới sửa trước; `q` rỗng thì là 20 khách mới sửa gần nhất        |
  | `POST /customers`             | `create Customer` | `Customer` (201); số giấy tờ trùng → 409 `CONFLICT_DOCUMENT_TAKEN`, `errors[0].field = 'documentNumber'` |
  | `GET /customers/:id`          | `read Customer`   | `CustomerDetail` (kèm người lái)                                                                         |
  | `PUT /customers/:id`          | `update Customer` | `Customer`; cùng 409 như trên                                                                            |
  | `POST /customers/:id/drivers` | `create Driver`   | `Driver` (201)                                                                                           |
  | `PUT /drivers/:id`            | `update Driver`   | `Driver`                                                                                                 |

- `customers.rules.ts`: `customerSearchWhere(q: string): Prisma.CustomerWhereInput` — `q` khớp `fullName` (chứa, không phân biệt hoa thường), `phoneKey` chứa `phoneSearchKey(q)` (khi có ít nhất 3 chữ số), `documentKey` chứa `documentKey(q)` (khi có ít nhất 3 ký tự); `toCustomer`, `toDriver`.

- [ ] **Step 1: Viết test e2e `customers.e2e-spec.ts`** (seed `chu` và `hoa`; dữ liệu giả):
  - nhân viên tạo khách chỉ có tên và số điện thoại → 201, có nhật ký `CUSTOMER_CREATED` với `actorId` của `hoa`;
  - tạo khách hộ chiếu `B1234567`, rồi khách khác với `b 123 4567` → 409 `CONFLICT_DOCUMENT_TAKEN`, field `documentNumber`; cùng số nhưng loại `NATIONAL_ID` thì được;
  - `GET /customers?q=0905 123` và `?q=+84905123` đều ra khách có số `+84 905 123 456`; `?q=b1234` ra khách có hộ chiếu đó; `?q=smi` ra "Jane Smith";
  - thêm người lái không có bằng và người lái có bằng hạng A; `GET /customers/:id` trả cả hai; sửa người lái → nhật ký `DRIVER_UPDATED` có `before`, `after`;
  - người lái có bằng mà thiếu ngày cấp → 400 `VALIDATION_FAILED`, field `licenseIssuedOn`;
  - 404 `NOT_FOUND` cho khách và người lái không có.
- [ ] **Step 2: Viết unit test** `customers.rules.spec.ts` (`customerSearchWhere` với tên, số điện thoại, số giấy tờ, chuỗi quá ngắn) và bổ sung `casl-ability.factory.spec.ts` (nhân viên `can(Create, 'Hold')`, `can(Update, 'Customer')`, `cannot(Update, 'BikeModel')`; vai trò khác không có quyền nào).
- [ ] **Step 3: Chạy và thấy fail.** Run: `pnpm --filter @motorent/api test -- customers casl && pnpm --filter @motorent/api test:e2e -- customers`. Expected: FAIL.
- [ ] **Step 4: Sửa hạ tầng test của api.**
  - `createTestApp(beforeInit?, overrides: readonly ProviderOverride[] = [])` với `interface ProviderOverride { provide: unknown; useValue: unknown }`, áp từng cái bằng `overrideProvider(...).useValue(...)`. Task 4 dùng nó để thay dịch vụ quãng đường.
  - `jest-e2e.json`: `"testTimeout": 30000` (minor của review cuối kế hoạch 2: hook đăng nhập quá 5 giây khi máy đang tải nặng).
- [ ] **Step 5: Sửa `schema.prisma` (cả 4 model của mục Interfaces), chạy `pnpm --filter @motorent/api db:migrate --name customers_holds`, rồi `db:generate`.** Một migration cho cả kế hoạch: Task 3 và Task 4 dùng các bảng đã tạo ở đây.
- [ ] **Step 6: Viết module `customers`, cập nhật CASL và `app.module.ts`.** P2002 trên `(documentType, documentKey)` → `CONFLICT_DOCUMENT_TAKEN`.
- [ ] **Step 7: Chạy test, lint, typecheck, build của api.** Expected: PASS.
- [ ] **Step 8: Commit** — `feat(api): customers and drivers, searchable by name, phone and document`

---

### Task 3: A3 — đơn giữ, kiểm tra trùng lịch, lịch xe

**Files:**

- Create: `apps/api/src/modules/holds/*`
- Modify: `apps/api/src/database/reference-locks.ts` (khóa dòng xe), `apps/api/src/app.module.ts`
- Create: `apps/api/test/holds.e2e-spec.ts`

**Interfaces:**

| Method và đường dẫn              | Policy                        | Trả về                                                                                                                      |
| -------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `GET /holds?status=&customerId=` | `read Hold`                   | `HoldListResponse`, sắp theo `pickupAt` tăng dần                                                                            |
| `GET /holds/:id`                 | `read Hold`                   | `Hold`                                                                                                                      |
| `POST /holds/check`              | `read Hold`                   | `HoldCheckResponse`                                                                                                         |
| `POST /holds`                    | `create Hold`                 | `Hold` (201); trùng mà chưa xác nhận → 409 `SCHEDULE_CONFLICT`; xe ngừng dùng → 422 `REFERENCE_INACTIVE`, field `vehicleId` |
| `PATCH /holds/:id`               | `update Hold`                 | `Hold`; đơn không còn `HELD` → 409 `HOLD_CLOSED`; cùng các lỗi của `POST`                                                   |
| `POST /holds/:id/cancel`         | `update Hold`                 | `Hold` (`CANCELLED`, có `cancelReason`, `cancelledAt`); nhật ký `HOLD_CANCELLED`; đơn không còn `HELD` → 409 `HOLD_CLOSED`  |
| `GET /calendar?from=&to=`        | `read Hold` và `read Vehicle` | `CalendarResponse`: mọi xe đang dùng, và các đơn `HELD` chạm khoảng `[from, to)`                                            |

- `reference-locks.ts`: `lockVehicle(tx, vehicleId): Promise<{ isActive: boolean; technicalStatus: TechnicalStatus } | null>` (`FOR UPDATE`).
- `schedule.rules.ts`:
  - `findConflicts(tx, input: { vehicleId: string; pickupAt: Date; returnAt: Date; excludeHoldId: string | null }): Promise<ScheduleConflict[]>`: các đơn `HELD` khác của xe có khoảng thời gian trùng (điều kiện SQL giống `intervalsOverlap`), cộng `{ kind: 'MAINTENANCE' }` khi xe đang bảo dưỡng. Kế hoạch 4 thêm hợp đồng vào hàm này.
  - `toHold(row, now: Date): Hold` (tính `overdue` bằng `holdIsOverdue`).
- Tạo và sửa chạy trong một transaction: `lockVehicle` → kiểm xe đang dùng → `findConflicts` → có trùng mà `acknowledgeConflicts` là false thì `ConflictException` `SCHEDULE_CONFLICT` → ghi đơn và nhật ký. Phần giao xe (`estimateId`) do Task 4 nối vào; ở task này `delivery.estimateId` phải là null (khác null → 400 `VALIDATION_FAILED` cho tới Task 4).

- [ ] **Step 1: Viết test e2e `holds.e2e-spec.ts`** (seed chủ tiệm, nhân viên, một cơ sở, dòng Lead, xe `43B1-234.56`, khách "Jane Smith"; giờ ghi bằng UTC):
  - nhân viên giữ xe 20/12 09:00 → 23/12 09:00 (giờ Đà Nẵng) → 201, `status = 'HELD'`, `overdue = false`, `createdBy` là `hoa`, có nhật ký `HOLD_CREATED`;
  - `POST /holds/check` cho 23/12 09:00 → 24/12 09:00 → `conflicts = []` (nối tiếp); cho 22/12 → 24/12 → một xung đột `HOLD` với tên khách và hai mốc giờ;
  - lưu đơn trùng không có `acknowledgeConflicts` → 409 `SCHEDULE_CONFLICT`; có `acknowledgeConflicts: true` → 201;
  - sửa đơn đầu (đổi ghi chú) không báo trùng với chính nó; nhật ký `HOLD_UPDATED` có `before`, `after`;
  - hủy đơn thứ hai kèm lý do → `CANCELLED`; sau đó `check` cho khoảng của nó → không còn trùng; sửa hay hủy lại → 409 `HOLD_CLOSED`;
  - xe đang bảo dưỡng → `check` có `{ kind: 'MAINTENANCE' }`;
  - đơn có `pickupAt` đã qua → `overdue = true` ở `GET /holds` và `GET /calendar`, `status` vẫn `HELD`;
  - `GET /calendar` cho tuần 20/12 → trả xe và đơn còn giữ, không có đơn đã hủy; khoảng quá 62 ngày → 400 `VALIDATION_FAILED`;
  - giữ xe đã ngừng dùng → 422 `REFERENCE_INACTIVE`, field `vehicleId`.
- [ ] **Step 2: Viết unit test `schedule.rules.spec.ts`** cho `toHold` (`overdue` theo `now`, `delivery` null khi không có địa chỉ).
- [ ] **Step 3: Chạy và thấy fail.** Run: `pnpm --filter @motorent/api test -- schedule && pnpm --filter @motorent/api test:e2e -- holds`. Expected: FAIL.
- [ ] **Step 4: Viết module `holds` và `lockVehicle`.**
- [ ] **Step 5: Chạy test, lint, typecheck, build của api.** Expected: PASS.
- [ ] **Step 6: Commit** — `feat(api): holds with schedule conflict warnings, overdue marking and the vehicle calendar`

---

### Task 4: A3 — tính quãng đường giao xe

**Files:**

- Create: `apps/api/src/modules/delivery/*`
- Modify: `apps/api/src/modules/holds/holds.service.ts` (nối `estimateId`), `apps/api/src/config/env.validation.ts` (+ spec), `app.config.ts`, `apps/api/.env.example`
- Modify: `docs/runbook/vps-setup.md` (mục khóa Google Routes)
- Create: `apps/api/test/delivery.e2e-spec.ts`

**Interfaces:**

- `distance.service.ts`: `abstract class DistanceService { abstract roadDistanceMeters(origin: string, destination: string): Promise<number> }`; `class DistanceUnavailableError extends Error`, `class AddressNotFoundError extends Error`; `class UnconfiguredDistanceService` luôn ném `DistanceUnavailableError`.
- `google-routes.distance.ts`: `GoogleRoutesDistanceService(apiKey: string, fetchFn: typeof fetch = fetch)`:
  - `POST https://routes.googleapis.com/directions/v2:computeRoutes` (hằng `GOOGLE_ROUTES_URL`), header `X-Goog-Api-Key` và `X-Goog-FieldMask: routes.distanceMeters`, body `{ origin: { address }, destination: { address }, travelMode: 'DRIVE', regionCode: 'vn', languageCode: 'vi' }`;
  - quá `DISTANCE_TIMEOUT_MS = 5_000` (`AbortSignal.timeout`), lỗi mạng hay mã khác 2xx → `DistanceUnavailableError` (log mã trạng thái, không log địa chỉ);
  - 2xx mà không có `routes[0].distanceMeters` → `AddressNotFoundError`.
- `delivery.module.ts`: provider `DistanceService` dùng `GoogleRoutesDistanceService` khi `GOOGLE_ROUTES_API_KEY` khác rỗng, nếu không thì `UnconfiguredDistanceService`.
- Env: `GOOGLE_ROUTES_API_KEY` (chuỗi, tùy chọn, mặc định rỗng). `.env.example` có dòng rỗng kèm comment. `compose.yaml` không phải sửa vì api đọc cả `env_file`.
- Endpoint `POST /delivery/estimate` (`create DeliveryEstimate`): body `DeliveryEstimateRequest`. Cơ sở phải đang dùng (422 `REFERENCE_INACTIVE`, field `locationId`). Gọi dịch vụ với địa chỉ của cơ sở và địa chỉ giao, lưu `delivery_estimates`, trả `DeliveryEstimate` (201). `DistanceUnavailableError` → 503 `DISTANCE_UNAVAILABLE`; `AddressNotFoundError` → 422 `ADDRESS_NOT_FOUND`, field `address`.
- Nối vào đơn giữ (`holds.service.ts`): `delivery.estimateId` khác null thì bản ghi phải có, cùng cơ sở với xe của đơn, cùng địa chỉ (so sau khi trim) — sai thì 400 `VALIDATION_FAILED`, field `delivery.estimateId`. Đơn lưu `routedDistanceMeters` từ bản ghi đó; `estimateId` null thì `routedDistanceMeters` null.
- Runbook: mục "Khóa Google Routes (không bắt buộc)": tạo project Google Cloud, bật Routes API, gắn tài khoản thanh toán, đặt cảnh báo ngân sách 1 USD, giới hạn khóa chỉ dùng Routes API và chỉ từ IP của VPS, ghi khóa vào `GOOGLE_ROUTES_API_KEY` trong file env của Production, khởi động lại api. Chưa làm bước này thì A2 vẫn chạy, nhân viên nhập km bằng tay.

- [ ] **Step 1: Viết unit test `google-routes.distance.spec.ts`** với `fetchFn` giả:
  - request đúng URL, đúng hai header, body có `travelMode: 'DRIVE'` và hai địa chỉ;
  - `{ routes: [{ distanceMeters: 3400 }] }` → 3400;
  - `{}` → `AddressNotFoundError`; 403, 500, lỗi mạng, quá thời gian → `DistanceUnavailableError`.
- [ ] **Step 2: Viết test e2e `delivery.e2e-spec.ts`:**
  - app chạy với `DistanceService` giả (tham số `overrides` của `createTestApp`) trả 3400 → `POST /delivery/estimate` 201 với `distanceMeters = 3400`; nhân viên giữ xe với `estimateId` đó và `distanceMeters = 3400` → đơn có `routedDistanceMeters = 3400`;
  - giữ xe với `estimateId` đó nhưng `distanceMeters = 5000` → đơn có cả hai số; nhật ký `HOLD_CREATED` có cả hai;
  - `estimateId` của địa chỉ khác → 400, field `delivery.estimateId`;
  - dịch vụ giả ném `AddressNotFoundError` → 422 `ADDRESS_NOT_FOUND`, field `address`;
  - app không có khóa (dịch vụ thật, `UnconfiguredDistanceService`) → 503 `DISTANCE_UNAVAILABLE`; đơn với `estimateId: null` và km nhập tay vẫn 201.
- [ ] **Step 3: Viết test env** (`env.validation.spec.ts`): thiếu `GOOGLE_ROUTES_API_KEY` vẫn khởi động được.
- [ ] **Step 4: Chạy và thấy fail.** Expected: FAIL.
- [ ] **Step 5: Viết module `delivery`, phần nối vào đơn giữ, env và runbook.**
- [ ] **Step 6: Chạy test, lint, typecheck, build của api.** Expected: PASS.
- [ ] **Step 7: Commit** — `feat(api): road distance for deliveries via Google Routes, manual when unavailable`

---

### Task 5: A2 — giờ của tiệm, thanh điều hướng, màn hình Khách

**Files:**

- Create: `apps/admin/src/lib/time/shop-time.ts` (+ test), `apps/admin/src/components/ui/date-time-field/*`
- Create: `apps/admin/src/lib/customers/{customers-api.ts, use-customer-search.ts}`
- Create: `apps/admin/src/features/customers/{api/drivers-api.ts, model/*, components/*}`
- Modify: `apps/admin/src/components/layout/app-shell/*` (mục "Thêm"), `nav-items.ts`, `app-routes.tsx`, `vi.json`, `testing/msw/handlers.ts`, `apps/admin/vite.config.ts` (TZ của test)

**Interfaces:**

- `shop-time.ts` (dùng `TIME_ZONE` của `config/app-config.ts`; độ lệch giờ tính bằng `Intl.DateTimeFormat`, không viết cứng `+07:00`):
  - `toShopInput(iso: string): string` → `YYYY-MM-DDTHH:mm` theo giờ của tiệm (giá trị của `<input type="datetime-local">`);
  - `fromShopInput(value: string): string | null` → ISO UTC; chuỗi rỗng hay sai → null;
  - `shopDayStart(at: Date): Date` (0 giờ ngày đó ở tiệm), `addShopDays(at: Date, days: number): Date`, `shopDate(at: Date): string` (`YYYY-MM-DD` ở tiệm).
- Test của admin chạy với `TZ=America/New_York` (`test.env` trong `vite.config.ts`): mọi test chứng minh màn hình không phụ thuộc múi giờ của máy (Review Focus 1).
- `DateTimeField` (dùng với `Controller`): `label`, `value: string | null` (ISO), `onChange(value: string | null)`, `error?`, `hint?`; bên trong là `TextField type="datetime-local"` với `toShopInput` và `fromShopInput`.
- Điều hướng (`nav-items.ts`): `NavItem` thêm `phone: 'bar' | 'more'`. Thứ tự: Hôm nay (bar), Lịch xe `/calendar` (bar, `CalendarDays`), Đơn giữ `/holds` (bar, `NotebookPen`), Khách `/customers` (bar, `Contact`), Xe (more), Người dùng (more, chủ tiệm), Cài đặt (more, chủ tiệm). Ở khổ ≤ 760 px, thanh dưới hiện các mục `bar` và nút "Thêm" (biểu tượng `Ellipsis`, `aria-expanded`, mở danh sách các mục `more`, đóng khi chọn một mục, khi bấm Escape hay bấm ra ngoài). Trên khổ rộng, dock hiện đủ, không có nút "Thêm".
- `lib/customers`: `customersApi` (`list(q)`, `get(id)`, `create`, `update`), `useCustomerSearch(q: string)` (TanStack Query, khóa `['customers', q]`, chờ `SEARCH_DEBOUNCE_MS = 300` của `app-config.ts` sau lần gõ cuối).
- Màn hình (chủ tiệm và nhân viên):
  - `ADM-CUST01` `/customers`: ô tìm (tên, số điện thoại, số giấy tờ), danh sách: họ tên, số điện thoại (biểu tượng WhatsApp khi có), quốc tịch (tên nước theo `Intl.DisplayNames`), số giấy tờ; nút "Thêm khách".
  - `ADM-CUST02` `/customers/new`, `/customers/:id`: thẻ Khách (họ tên, điện thoại, công tắc "Có WhatsApp", quốc tịch dạng `select` sắp theo tên nước tiếng Việt, loại và số giấy tờ, khách sạn, người liên hệ khẩn cấp). Khi sửa có thêm thẻ Người lái: danh sách, nút "Thêm người lái", nút "Khách tự lái" (điền sẵn họ tên của khách), form ngay trong thẻ (họ tên, hạng bằng gồm "Không có bằng", số bằng, ngày cấp; hai ô sau ẩn khi không có bằng). Task 6 thêm liên kết "Đơn giữ của khách".
  - Lỗi server hiện đúng ô: `CONFLICT_DOCUMENT_TAKEN` ở số giấy tờ.
- Chuỗi mới vào `vi.json`: nhóm `customers`, `drivers`, `nav` (`calendar`, `holds`, `customers`, `more`), `validation` (các key của Task 1), `errors` (5 mã của Task 1).

- [ ] **Step 1: Viết test:**
  - `shop-time.test.ts` (máy đặt `America/New_York`; test đầu tiên chứng minh điều đó: `new Date('2026-12-20T12:00:00Z').getTimezoneOffset()` là 300): `toShopInput('2026-12-20T02:00:00Z')` là `'2026-12-20T09:00'`; `fromShopInput('2026-12-20T09:00')` là `'2026-12-20T02:00:00.000Z'`; `fromShopInput('')` là null; `shopDayStart` của 23:30 giờ tiệm là 0 giờ cùng ngày ở tiệm;
  - `date-time-field.test.tsx`: gõ `2026-12-20T09:00` thì `onChange('2026-12-20T02:00:00.000Z')`;
  - `app-shell.test.tsx`: khổ điện thoại thì nhân viên thấy 4 mục và nút "Thêm"; bấm "Thêm" thấy "Xe", không thấy "Cài đặt"; Escape đóng danh sách;
  - `customers-page.test.tsx`: gõ "smi" → gọi `GET /customers?q=smi` một lần sau khi ngừng gõ, thấy "Jane Smith" và tên nước "Vương quốc Anh" cho mã `GB`;
  - `customer-form-page.test.tsx`: tạo khách chỉ có tên và số điện thoại → body đúng, về `/customers/:id`; 409 `CONFLICT_DOCUMENT_TAKEN` → lỗi dưới ô số giấy tờ; "Khách tự lái" điền tên khách vào form người lái; chọn "Không có bằng" thì ẩn số bằng và ngày cấp, body có hai trường đó là null.
- [ ] **Step 2: Chạy và thấy fail.**
- [ ] **Step 3: Viết `shop-time`, `DateTimeField`, mục "Thêm", `lib/customers`, feature `customers` và route.**
- [ ] **Step 4: Chạy 4 lệnh của admin.** Expected: PASS (cả các test cũ dưới `TZ=America/New_York`).
- [ ] **Step 5: Commit** — `feat(admin): shop-time fields, a "more" menu on phones, and customer screens`

---

### Task 6: A2 — màn hình Đơn giữ

**Files:**

- Create: `apps/admin/src/features/holds/{api/holds-api.ts, api/delivery-api.ts, model/*, components/*}`
- Move (`git mv`; form đơn giữ cần dữ liệu xe và cài đặt, mà CLAUDE.md không cho logic dùng chung nằm trong một feature):
  - `features/fleet/api/fleet-api.ts`, `features/fleet/model/fleet-query.ts` → `lib/fleet/`;
  - `features/settings/api/settings-api.ts`, `features/settings/model/settings-query.ts`, `features/settings/model/default-opening-hours.ts` → `lib/settings/`.
- Modify: `app-routes.tsx`, `vi.json`, `testing/msw/handlers.ts`, `features/customers/components/customer-form-page/*` (liên kết "Đơn giữ của khách" tới `/holds?customerId=<id>`)

**Interfaces:**

- `ADM-HOLD01` `/holds`: hai tab "Đang giữ" (mặc định) và "Đã hủy". Có `?customerId=` thì chỉ hiện đơn của khách đó, kèm nhãn lọc "Khách: <tên>" có nút bỏ lọc. Mỗi đơn: tên khách, biển số và dòng xe, giờ nhận → giờ trả (giờ của tiệm, định dạng của `use-intl`), nhãn "Quá giờ nhận" (tone cảnh báo) khi `overdue`, nhãn "Giao xe" khi có địa chỉ. Nút "Giữ xe".
- `ADM-HOLD02` `/holds/new` (nhận `?vehicleId=&date=` từ lịch), `/holds/:id`:
  - **Khách** (`CustomerPicker`): ô tìm dùng `useCustomerSearch`, chọn một kết quả; nút "Khách mới" mở form gọn (họ tên, điện thoại, "Có WhatsApp") gọi `POST /customers` rồi chọn luôn khách vừa tạo.
  - **Xe**: `select` các xe đang dùng, nhãn "Đang bảo dưỡng" cho xe đó; **Giờ nhận**, **Giờ trả** (`DateTimeField`). Mặc định của đơn mới: giờ nhận là giờ mở cửa của ngày `?date=`, hoặc của ngày mai theo giờ tiệm khi không có `date` (`openingHours` của cài đặt cho thứ của ngày đó, hoặc `DEFAULT_OPENS_AT` của `lib/settings/default-opening-hours.ts` khi chưa đặt; ngày tiệm đóng cửa thì vẫn lấy giờ đó), giờ trả là giờ nhận cộng 1 ngày.
  - **Giao xe** (`DeliveryFields`): công tắc "Giao tận nơi" → ô địa chỉ, nút "Tính quãng đường" (gọi `POST /delivery/estimate` với cơ sở của xe đã chọn), ô km (`NumberField`, 1 chữ số thập phân, lưu mét như cài đặt). Có kết quả thì điền km và giữ `estimateId`; sửa địa chỉ thì bỏ `estimateId`; sửa km khác số của dịch vụ thì hiện "Đã sửa tay (dịch vụ tính {km})". 503 hay 422 thì hiện câu dịch của mã lỗi và để nhân viên nhập km. Nút chỉ gọi khi bấm, không gọi theo từng phím gõ.
  - **Giá xem trước** (`QuotePanel`): giá thuê bằng `rentalPrice(dòng xe của xe đã chọn, holdDurationMinutes(...))`, phí giao bằng `deliveryFee(settings.delivery, mét)`, tổng; ghi chú rằng đây là giá niêm yết, số tiền thật ghi khi lập hợp đồng.
  - **Ghi chú**; nút "Giữ xe" (mới) hay "Lưu" (sửa); khi sửa có nút "Hủy đơn" mở `CancelHoldDialog` (lý do, không bắt buộc). Đơn đã hủy chỉ xem, có lý do hủy.
  - **Trùng lịch** (`ConflictWarning`): trước khi lưu gọi `POST /holds/check`; có xung đột thì hiện danh sách (tên khách và giờ của đơn trùng, hoặc "Xe đang bảo dưỡng") với hai nút "Vẫn giữ xe" (lưu với `acknowledgeConflicts: true`) và "Sửa lại". 409 `SCHEDULE_CONFLICT` khi lưu (có người vừa giữ trùng) thì gọi `check` lại và hiện cảnh báo.
- Sau khi lưu: toast, về `/holds`; cập nhật cache của danh sách đơn và của lịch.

- [ ] **Step 1: Viết test:**
  - `holds-page.test.tsx`: đơn có `overdue: true` có nhãn "Quá giờ nhận"; tab "Đã hủy" gọi `GET /holds?status=CANCELLED`; `/holds?customerId=c1` gọi api với `customerId=c1` và hiện nhãn lọc;
  - `hold-form-page.test.tsx`:
    - chọn khách qua ô tìm, chọn xe, giờ mặc định là giờ mở cửa → body có `pickupAt` đúng giờ UTC của 08:00 Đà Nẵng (máy test ở `America/New_York`);
    - giá xem trước cho Lead 3 ngày là "450.000 đ"; bật giao xe, tính quãng đường (MSW trả 3.400 m) → phí giao "15.000 đ", body có `estimateId`; sửa km thành 5 → thấy "Đã sửa tay";
    - api trả 503 `DISTANCE_UNAVAILABLE` → thấy câu dịch, nhập km tay, lưu được với `estimateId: null`;
    - `check` trả một xung đột → thấy tên khách của đơn trùng; "Vẫn giữ xe" gửi `acknowledgeConflicts: true`; "Sửa lại" không gửi gì;
    - "Khách mới" tạo khách rồi chọn luôn;
    - hủy đơn → `POST /holds/:id/cancel` với lý do, về danh sách.
- [ ] **Step 2: Chạy và thấy fail.**
- [ ] **Step 3: Viết feature `holds` và route.**
- [ ] **Step 4: Chạy 4 lệnh của admin.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): holds with customer search, delivery distance, quote and conflict warnings`

---

### Task 7: A2 — màn hình Lịch xe

**Files:**

- Create: `apps/admin/src/features/calendar/{api/calendar-api.ts, model/calendar-bars.ts, model/calendar-bars.test.ts, model/use-calendar.ts, components/calendar-page/*}`
- Modify: `app-routes.tsx`, `vi.json`, `testing/msw/handlers.ts`

**Interfaces:**

- `calendarBars(entries: CalendarEntry[], window: { start: number; end: number }): CalendarBar[]` với `interface CalendarBar { holdId: string; vehicleId: string; startPercent: number; endPercent: number; startsBefore: boolean; endsAfter: boolean; overdue: boolean; customerName: string }`: vị trí theo tỉ lệ thời gian trong cửa sổ, cắt ở hai đầu.
- `useCalendar()`: cửa sổ `CALENDAR_DAYS_SHOWN = 7` ngày, bắt đầu từ `shopDayStart(hôm nay)`; "Tuần trước", "Tuần sau", "Hôm nay"; gọi `GET /calendar?from=&to=`.
- `ADM-CAL01` `/calendar` (chủ tiệm và nhân viên), thiết kế cho 375 px:
  - hàng đầu là 7 cột ngày (thứ viết tắt và ngày/tháng theo `use-intl`, cột hôm nay được nhấn);
  - mỗi xe một làn: dòng tên ở trên (biển số · dòng xe, nhãn "Đang bảo dưỡng"), làn thanh ở dưới, chiều rộng chia đều cho 7 ngày;
  - mỗi đơn là một thanh có tên khách (cắt bớt nếu dài), tone cảnh báo khi quá giờ nhận; chạm thanh mở `/holds/:id`;
  - chạm vào chỗ trống của làn mở `/holds/new?vehicleId=<xe>&date=<ngày của cột>`;
  - không có xe đang dùng thì báo "Chưa có xe" kèm liên kết `/fleet`.
- Màu, cỡ, khoảng cách của làn và thanh đều là token.

- [ ] **Step 1: Viết test:**
  - `calendar-bars.test.ts`: đơn 20/12 09:00 → 23/12 09:00 trong cửa sổ 20/12–27/12 (giờ tiệm) có `startPercent ≈ 5.36`, `endPercent ≈ 48.21`; đơn bắt đầu trước cửa sổ có `startsBefore` và `startPercent = 0`; đơn kéo qua cuối có `endsAfter` và `endPercent = 100`;
  - `calendar-page.test.tsx`: thấy làn của `43B1-234.56` và thanh "Jane Smith"; thanh quá giờ có tone cảnh báo; bấm "Tuần sau" gọi `GET /calendar` với `from` cộng 7 ngày; chạm chỗ trống ở cột thứ ba điều hướng tới `/holds/new?vehicleId=vehicle-1&date=<ngày thứ ba>`.
- [ ] **Step 2: Chạy và thấy fail.**
- [ ] **Step 3: Viết feature `calendar` và route.**
- [ ] **Step 4: Chạy 4 lệnh của admin.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): vehicle calendar by week`

---

### Task 8: Thử cả luồng trên stack Docker và cập nhật tiến độ

**Files:**

- Create: `apps/admin/e2e/holds.spec.ts`
- Create: `docs/phases/phase-1a/F1a.05-khach-hang.md`, `docs/phases/phase-1a/F1a.06-don-giu-lich-xe.md`
- Modify: `docs/phases/phase-1a/README.md`

- [ ] **Step 1: Viết `holds.spec.ts`** (dùng `./support/csp-test`; mỗi lượt chạy dùng tên dòng xe, biển số và tên khách riêng):
  - chủ tiệm đăng nhập, tạo dòng xe và xe cho lượt chạy (cơ sở của lượt trước dùng lại được);
  - mở Đơn giữ, "Giữ xe": "Khách mới" (tên và số điện thoại giả), chọn xe, giờ nhận ngày mai 09:00, giờ trả sau 3 ngày; bật giao xe, gõ địa chỉ, bấm "Tính quãng đường" → stack ở máy không có khóa nên thấy câu "chưa tính được"; nhập 3,4 km → phí giao hiện theo cài đặt; lưu;
  - giữ xe thứ hai trùng giờ → thấy cảnh báo có tên khách của đơn đầu → "Vẫn giữ xe";
  - mở Lịch xe → làn của xe có hai thanh; chạm thanh thứ hai → hủy đơn → danh sách "Đang giữ" chỉ còn đơn đầu;
  - một test riêng với `test.use({ timezoneId: 'Europe/London' })`: giờ nhận gõ 09:00 thì sau khi lưu, danh sách vẫn hiện 09:00 (Review Focus 1);
  - nhân viên ở khổ 375 px: thanh dưới có 4 mục và "Thêm"; mở Lịch xe và Đơn giữ được; "Thêm" có "Xe", không có "Cài đặt".
- [ ] **Step 2: Build lại cả ba image (`--profile tools build`), chạy migration bằng `run --rm migrate`, rồi chạy cả bộ e2e trên stack ở máy.** Expected: PASS trên chromium và webkit, không vi phạm CSP.
- [ ] **Step 3: Thử tay ở 375 px và 1440 px, sáng và tối:** Khách, form khách và người lái, Đơn giữ, form đơn giữ (cảnh báo trùng, giao xe, giá xem trước), Lịch xe, mục "Thêm". Kiểm tra dấu tiếng Việt, giờ đúng giờ Đà Nẵng, số tiền có dấu chấm nhóm, không có chữ hay thanh nào tràn khỏi làn.
- [ ] **Step 4: Cập nhật tiến độ:** F1a.05 và F1a.06 "Xong" (mã màn hình, checklist); kế hoạch 3 "Xong" trong `phase-1a/README.md`, kèm liên kết tới tài liệu này.
- [ ] **Step 5: Commit** — `test(admin): end-to-end holds and calendar flow; track F1a.05 and F1a.06`
