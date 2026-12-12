# Phase 1a, kế hoạch 2/6: Xe, giá và cài đặt — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chủ tiệm nhập được cơ sở, dòng xe với 4 mức giá và tiền cọc, từng chiếc xe, bảng phí và cài đặt tiệm (thông tin, giờ mở cửa, phí giao) trong A2. A2 và A3 dùng chung một hàm tính giá thuê, phí trả trễ và phí giao đúng quy tắc §6.3.2. Nhân viên xem được xe và báo xe đang bảo dưỡng, nhưng không sửa được giá hay cài đặt.

**Architecture:**

- Quy tắc tính tiền là hàm thuần trong `packages/contracts` (`pricing.ts`, `delivery-fee.ts`). A2 dùng để xem trước giá, A3 dùng làm số chính thức ở kế hoạch 4. Hai bên không bao giờ tính khác nhau.
- A3 thêm 4 module: `locations`, `fleet` (dòng xe và xe), `fee-items`, `settings`. Mọi thay đổi ghi nhật ký thao tác trong cùng transaction, như module `users` của kế hoạch 1.
- A2 thêm 2 feature: `fleet` (màn hình Xe) và `settings` (màn hình Cài đặt), cùng vài ô nhập dùng chung (tiền, số, ngày).

**Tech Stack:** như kế hoạch 1. Không thêm thư viện mới.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md` (đã duyệt 2026-12-12). Kế hoạch 1: `docs/superpowers/plans/2026-12-12-phase-1a-01-nen-mong.md`.

## Vị trí trong Phase 1a

| #     | Kế hoạch                              | Kết quả dùng được                                                                                    |
| ----- | ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1     | Nền móng                              | Đăng nhập, tài khoản, nhật ký thao tác (phần ghi), triển khai, sao lưu                               |
| **2** | **Xe, giá và cài đặt** (tài liệu này) | Cơ sở, dòng xe, xe, 4 mức giá và hàm tính giá, bảng phí, phí giao, cài đặt tiệm                      |
| 3     | Khách, đơn giữ, lịch xe               | Khách, người lái, đơn giữ (cảnh báo trùng lịch, đánh dấu quá giờ), lịch xe, tính quãng đường giao xe |
| 4     | Hợp đồng và ảnh                       | Hợp đồng từ giấy, ảnh (S3), tiền cọc, khoản thu, giảm giá, phụ thu; ảnh dòng xe                      |
| 5     | Gia hạn, đổi xe, trả xe               | Các phụ lục, biên bản trả xe, khấu trừ cọc, hoàn tiền                                                |
| 6     | Kiểm soát và hoàn thiện               | Hôm nay, doanh thu, tiền cuối ngày, cảnh báo, tra cứu, phạt nguội, xem nhật ký                       |

**Không có trong kế hoạch này** (để khỏi làm hai lần):

- Ảnh và model 3D của dòng xe: cần S3, làm cùng S3 ở kế hoạch 4.
- Mô tả dòng xe 6 thứ tiếng: thuộc CMS (Phase 2). A1 bản gọn ở Phase 1b tự quyết khi tới đó.
- Tự tính quãng đường từ địa chỉ: cần dịch vụ chỉ đường (§7), làm ở kế hoạch 3 cùng nơi giao của đơn giữ. Kế hoạch này chỉ có hàm tính phí từ quãng đường.
- Trạng thái cho thuê của xe: tính từ lịch (§6.3.1), có từ kế hoạch 3.

## Global Constraints

Mọi ràng buộc chung của kế hoạch 1 vẫn giữ nguyên (tiếng Việt cho tài liệu, code tiếng Anh, i18n, TypeScript strict, không barrel, tách JSX/logic/style, CSS token, test cho mọi thay đổi, Conventional Commits, giờ lưu UTC và hiển thị theo `Asia/Ho_Chi_Minh`). Thêm cho kế hoạch này, chép từ spec:

- **Giá thuê** (§6.3.2): mỗi dòng xe có 4 giá: ngày, tuần, tháng, giờ. Giá mỗi ngày theo mốc của tổng số ngày, áp cho mọi ngày:

  | Tổng số ngày | Giá mỗi ngày   |
  | ------------ | -------------- |
  | 1–6          | giá ngày       |
  | 7–29         | giá tuần ÷ 7   |
  | từ 30        | giá tháng ÷ 30 |
  - Trần giá: tổng tiền không vượt giá của mốc kế tiếp (1–6 ngày không vượt giá tuần; 7–29 ngày không vượt giá tháng).
  - Mốc chọn theo số ngày tròn. Tổng tiền làm tròn tới 1.000 đ.
  - 1 ngày là 24 giờ, tính từ giờ nhận xe.
  - Giờ lẻ tính theo giá giờ, không quá giá 1 ngày của mốc đang áp dụng. Trần giá áp dụng cho cả phần giờ lẻ.
  - Trả trễ: dưới 1 giờ thì không tính; trễ hơn thì tính theo giá giờ, mỗi ngày trễ không quá giá 1 ngày.
  - Ví dụ của spec, dòng Lead 150.000 / 900.000 / 2.500.000: thuê 10 ngày là 1.286.000 đ; thuê 20–29 ngày là 2.500.000 đ.

- **Phí giao xe** (§6.3.2): trong 2 km miễn phí; xa hơn mỗi km thêm 15.000 đ, phần lẻ từ 500 m tính tròn 1 km: `phí = 15.000 × làm_tròn_nửa_lên(quãng_đường − 2)`. Ví dụ 3,4 km là 15.000 đ, 3,6 km là 30.000 đ. Hai con số 2 km và 15.000 đ là cài đặt chủ tiệm sửa được.
- **Dữ liệu** (§6.3.1):
  - Cơ sở có trong dữ liệu ngay từ đầu. Mỗi xe gắn với một cơ sở. Khi chỉ có một cơ sở, giao diện ẩn ô chọn cơ sở.
  - Dòng xe: loại xe (điện, tay ga, xe số); thông số dạng số (cc hoặc W, tốc độ tối đa, cốp lít, chiều cao yên, khối lượng, quãng đường cho xe điện); hạng bằng lái theo luật; 4 giá; mức tiền cọc.
  - Xe: biển số, dòng xe, cơ sở, màu; ngày mua, mua mới hay cũ, hạn bảo hành; số km hiện tại; trạng thái kỹ thuật (dùng được, hoặc đang bảo dưỡng). Trạng thái cho thuê không lưu trên xe.
  - Bảng phí: chủ tiệm tự đặt. Các số trong hợp đồng mẫu của Himoto không dùng.
- **Đổi tên dễ** (§6.9): tên tiệm, tên ngắn, số điện thoại, địa chỉ sửa trong A2; không chỗ nào viết cứng tên tiệm.
- **Quyền** (§6.3.4, §6.8): chỉ chủ tiệm đặt giá, phí và cài đặt. Nhân viên không xem doanh thu (chưa có ở đây).
- **Tiền** (§6.3.2): Phase 1 chỉ ghi sổ bằng VND, số nguyên đồng.

## Review Focus

Những tình huống spec không nói rõ nhưng dễ gây khó chịu nhất cho người dùng thật. Mỗi dòng có test ở task được ghi kèm.

1. **Thuê thêm thời gian không bao giờ làm tổng tiền giảm**, kể cả qua ranh giới mốc, với giờ lẻ, và khi chủ tiệm đặt bộ giá "lạ" (giá tuần cao hơn 7 lần giá ngày). Đây là điều kiện để số tiền gia hạn ở kế hoạch 5 không bao giờ âm (Task 1).
2. **Giờ lẻ và phút lẻ:** nhận 9:00, trả 9:30 hôm sau là 1 ngày và 1 giờ; thuê dưới 24 giờ tính theo giờ nhưng không quá giá 1 ngày (Task 1).
3. **Biển số gõ theo nhiều kiểu trên điện thoại** ("43b1 234.56", "43B1-234.56"): hệ thống coi là một xe và báo trùng, không tạo hai bản ghi (Task 2, Task 4).
4. **Nhập tiền trên điện thoại:** gõ "150000", dán "150.000 đ" hay "150,000" đều ra 150.000 đ; ô tiền không nhận số âm hay số lẻ (Task 5).
5. **Nhân viên mở được màn hình Xe** và báo xe đang bảo dưỡng, nhưng gọi thẳng api để sửa giá, thêm xe hay đổi cài đặt thì bị từ chối (Task 3, Task 4, Task 7).

---

## Cấu trúc file

```
packages/contracts/src/
├── money.ts                vndSchema, MAX_VND
├── pricing.ts              rentalPrice, lateFee (+ pricing.test.ts)
├── delivery-fee.ts         deliveryFee (+ delivery-fee.test.ts)
├── fleet.ts                dòng xe, xe, biển số (+ fleet.test.ts)
├── locations.ts            cơ sở
├── fee-items.ts            bảng phí
├── settings.ts             cài đặt tiệm (+ settings.test.ts)
├── audit.ts, errors.ts     thêm hành động, loại bản ghi, mã lỗi
apps/api/
├── prisma/schema.prisma, prisma/migrations/<ts>_fleet_settings/
├── src/modules/locations/  locations.controller.ts, locations.service.ts, locations.module.ts
├── src/modules/fleet/      bike-models.controller.ts, bike-models.service.ts, vehicles.controller.ts,
│                           vehicles.service.ts, fleet.rules.ts (+ .spec.ts), fleet.module.ts
├── src/modules/fee-items/  fee-items.controller.ts, fee-items.service.ts, fee-items.module.ts
├── src/modules/settings/   settings.controller.ts, settings.service.ts, settings.defaults.ts, settings.module.ts
└── test/                   settings.e2e-spec.ts, fleet.e2e-spec.ts
apps/admin/src/
├── components/ui/          money-field/, number-field/, date-field/, page-header/
├── features/fleet/         api/, model/, components/{fleet-page, bike-model-form-page, vehicle-form-page, price-preview}
├── features/settings/      api/, model/, components/{settings-page, shop-settings-form, opening-hours-field,
│                           delivery-settings-form, fee-items-page, locations-page}
└── e2e/fleet.spec.ts
docs/phases/phase-1a/       F1a.03-xe-va-gia.md, F1a.04-cai-dat-tiem.md
```

---

### Task 1: Quy tắc tính tiền dùng chung

**Files:**

- Create: `packages/contracts/src/money.ts`, `packages/contracts/src/pricing.ts`, `packages/contracts/src/pricing.test.ts`, `packages/contracts/src/delivery-fee.ts`, `packages/contracts/src/delivery-fee.test.ts`
- Modify: `CLAUDE.md` (dòng mô tả `packages/contracts`: "schema zod và quy tắc tính tiền dùng chung")

**Interfaces:**

- Produces (`@motorent/contracts/money`):
  - `MAX_VND = 1_000_000_000`; `PRICE_ROUNDING_VND = 1_000`;
  - `vndSchema`: `z.int().min(0).max(MAX_VND)`;
  - `roundToThousand(numerator: number, denominator: number): number`: làm tròn `numerator / denominator` tới 1.000 gần nhất, nửa lên, chỉ bằng số nguyên (không cộng dồn số thực).
- Produces (`@motorent/contracts/pricing`):
  - `interface RatePlan { dayVnd: number; weekVnd: number; monthVnd: number; hourVnd: number }`;
  - `type PriceTier = 'DAY' | 'WEEK' | 'MONTH'`; `MINUTES_PER_HOUR = 60`, `HOURS_PER_DAY = 24`, `WEEK_TIER_FROM_DAYS = 7`, `MONTH_TIER_FROM_DAYS = 30`;
  - `rentalPrice(plan: RatePlan, durationMinutes: number): RentalPrice`, với `interface RentalPrice { days: number; extraHours: number; tier: PriceTier; totalVnd: number; capped: boolean }`;
  - `lateFee(plan: RatePlan, rentalDays: number, lateMinutes: number): number`.
- Produces (`@motorent/contracts/delivery-fee`):
  - `interface DeliveryRule { freeDistanceMeters: number; feePerKmVnd: number }`;
  - `deliveryFee(rule: DeliveryRule, distanceMeters: number): number`.

Quy ước (đề xuất của Claude, spec không nói):

- Thời lượng tính theo phút. `days = floor(phút / 1440)`; phần còn lại làm tròn **lên** thành giờ (`extraHours`). Nếu `extraHours = 24` thì cộng thành 1 ngày.
- Mốc chọn theo `days`; thuê dưới 24 giờ (`days = 0`) dùng mốc ngày.
- `tổng = days × giá_mốc + min(extraHours × giá_giờ, giá_mốc)`, tính bằng phân số (mẫu 1, 7 hoặc 30), rồi áp trần: mốc ngày không vượt `weekVnd`, mốc tuần không vượt `monthVnd`. `capped` cho biết trần có áp hay không. Sau đó làm tròn tới 1.000 đ.
- Trả trễ: dưới 60 phút thì 0. Từ 60 phút: số giờ trễ làm tròn lên; chia thành từng 24 giờ; mỗi phần không quá giá 1 ngày của mốc ứng với `rentalDays`; làm tròn tới 1.000 đ.
- Phí giao: `distanceMeters ≤ freeDistanceMeters` thì 0; ngược lại `feePerKmVnd × làm_tròn_nửa_lên((distanceMeters − freeDistanceMeters) / 1000)`. Tính bằng số nguyên mét.
- Đầu vào âm, không nguyên hay lớn hơn 1 năm: ném `RangeError`. Đây là lỗi lập trình, không phải lỗi người dùng; schema ở Task 2 chặn trước.

- [ ] **Step 1: Viết test `pricing.test.ts` và `delivery-fee.test.ts`**

  ```ts
  const lead: RatePlan = {
    dayVnd: 150_000,
    weekVnd: 900_000,
    monthVnd: 2_500_000,
    hourVnd: 30_000,
  };
  const day = 24 * 60;

  it('uses the day price for 1–6 days', () => {
    expect(rentalPrice(lead, 1 * day).totalVnd).toBe(150_000);
    expect(rentalPrice(lead, 6 * day)).toMatchObject({ tier: 'DAY', totalVnd: 900_000 });
  });
  it('uses week ÷ 7 from 7 days and rounds to 1,000 (spec: 10 days = 1,286,000)', () => {
    expect(rentalPrice(lead, 7 * day)).toMatchObject({ tier: 'WEEK', totalVnd: 900_000 });
    expect(rentalPrice(lead, 10 * day).totalVnd).toBe(1_286_000);
  });
  it('caps 20–29 days at the month price', () => {
    expect(rentalPrice(lead, 20 * day)).toMatchObject({ totalVnd: 2_500_000, capped: true });
    expect(rentalPrice(lead, 29 * day).totalVnd).toBe(2_500_000);
  });
  it('uses month ÷ 30 from 30 days', () => {
    expect(rentalPrice(lead, 30 * day)).toMatchObject({ tier: 'MONTH', totalVnd: 2_500_000 });
    expect(rentalPrice(lead, 31 * day).totalVnd).toBe(2_583_000);
  });
  it('charges extra hours at the hour price, at most one tier day (30 h = 1 day + 6 h)', () => {
    expect(rentalPrice(lead, 30 * 60)).toMatchObject({
      days: 1,
      extraHours: 6,
      totalVnd: 150_000 + 150_000,
    });
    expect(rentalPrice({ ...lead, hourVnd: 20_000 }, 30 * 60).totalVnd).toBe(270_000);
  });
  it('rounds started hours up: 24 h 30 min is 1 day + 1 hour', () => {
    expect(rentalPrice(lead, day + 30)).toMatchObject({ days: 1, extraHours: 1 });
  });
  it('prices less than a day by the hour, at most one day', () => {
    expect(rentalPrice(lead, 3 * 60).totalVnd).toBe(90_000);
    expect(rentalPrice(lead, 10 * 60).totalVnd).toBe(150_000);
  });
  it('never charges less for a longer rental', () => {
    // every hour from 1 h to 90 days, for the spec prices and for odd ones (week > 7 × day)
    for (const plan of [
      lead,
      { dayVnd: 100_000, weekVnd: 800_000, monthVnd: 2_000_000, hourVnd: 50_000 },
    ]) {
      let previous = 0;
      for (let minutes = 60; minutes <= 90 * day; minutes += 60) {
        const { totalVnd } = rentalPrice(plan, minutes);
        expect(totalVnd).toBeGreaterThanOrEqual(previous);
        previous = totalVnd;
      }
    }
  });
  it('late fee: free under an hour, then started hours, each late day capped', () => {
    expect(lateFee(lead, 3, 59)).toBe(0);
    expect(lateFee(lead, 3, 60)).toBe(30_000);
    expect(lateFee(lead, 3, 61)).toBe(60_000);
    expect(lateFee(lead, 3, 28 * 60)).toBe(150_000 + 4 * 30_000); // first late day capped, then 4 h
    expect(lateFee(lead, 3, 30 * 60)).toBe(150_000 + 150_000); // 6 h × 30k is capped at one day too
  });
  it('rejects negative or fractional minutes', () => {
    expect(() => rentalPrice(lead, -1)).toThrow(RangeError);
    expect(() => rentalPrice(lead, 1.5)).toThrow(RangeError);
  });
  ```

  ```ts
  const rule: DeliveryRule = { freeDistanceMeters: 2_000, feePerKmVnd: 15_000 };
  it.each([
    [0, 0],
    [2_000, 0],
    [2_400, 0],
    [2_500, 15_000],
    [3_400, 15_000],
    [3_600, 30_000],
    [12_000, 150_000],
  ])('%i m costs %i đ', (meters, fee) => expect(deliveryFee(rule, meters)).toBe(fee));
  it('follows the settings', () => {
    expect(deliveryFee({ freeDistanceMeters: 0, feePerKmVnd: 10_000 }, 1_500)).toBe(20_000);
  });
  ```

- [ ] **Step 2: Chạy và thấy test fail**

  Run: `pnpm --filter @motorent/contracts test`
  Expected: FAIL vì chưa có `pricing.ts`, `delivery-fee.ts`.

- [ ] **Step 3: Viết `money.ts`, `pricing.ts`, `delivery-fee.ts` theo mục Interfaces**

- [ ] **Step 4: Chạy lại test, lint, typecheck, build của contracts**

  Run: `pnpm --filter @motorent/contracts test && pnpm --filter @motorent/contracts lint && pnpm --filter @motorent/contracts typecheck && pnpm --filter @motorent/contracts build`
  Expected: PASS; `dist/pricing.js`, `dist/delivery-fee.js`, `dist/money.js` có mặt.

- [ ] **Step 5: Commit**

  ```bash
  git add packages/contracts CLAUDE.md
  git commit -m "feat(contracts): shared rental price, late fee and delivery fee rules"
  ```

---

### Task 2: Schema dùng chung cho xe, cơ sở, bảng phí và cài đặt

**Files:**

- Create: `packages/contracts/src/fleet.ts`, `fleet.test.ts`, `locations.ts`, `fee-items.ts`, `settings.ts`, `settings.test.ts`
- Modify: `packages/contracts/src/audit.ts`, `packages/contracts/src/errors.ts`

**Interfaces:**

- `fleet.ts`:
  - `VEHICLE_TYPES = ['ELECTRIC', 'SCOOTER', 'MANUAL']`, `LICENSE_CLASSES = ['NONE', 'A1', 'A']`, `TECHNICAL_STATUSES = ['AVAILABLE', 'IN_MAINTENANCE']`, `PURCHASE_CONDITIONS = ['NEW', 'USED']`, mỗi cái kèm type.
  - `plateSchema`: trim, viết hoa, gộp khoảng trắng; 4–15 ký tự gồm chữ, số, `-`, `.`, khoảng trắng; có ít nhất 1 chữ số. `plateKey(plate: string): string` bỏ mọi ký tự không phải chữ hoặc số (để so trùng).
  - `bikeModelInputSchema` (strictObject): `name` (1–60), `type`, `licenseClass`, `engineCc` (int 1–2000, null), `motorWatts` (int 1–20000, null), `topSpeedKmh`, `storageLiters`, `seatHeightMm`, `weightKg` (int > 0, null), `rangeKm` (int > 0, null), `dayVnd`, `weekVnd`, `monthVnd`, `hourVnd` (`vndSchema`, > 0), `depositVnd` (`vndSchema`). Ràng buộc chéo (`superRefine`, `params.key`):
    - `ELECTRIC` cần `motorWatts`, không có `engineCc` (`electricNeedsWatts`, `electricHasNoCc`);
    - `SCOOTER`, `MANUAL` cần `engineCc`, không có `motorWatts`, `rangeKm` (`fuelNeedsCc`, `fuelHasNoWatts`, `rangeOnlyElectric`).
  - `createBikeModelRequestSchema = bikeModelInputSchema`; `updateBikeModelRequestSchema = bikeModelInputSchema.extend({ isActive: z.boolean() })` (gửi đủ trường; form luôn có đủ).
  - `bikeModelSchema` (trả về): các trường trên + `id`, `isActive`, `createdAt`, `updatedAt`.
  - `vehicleInputSchema` (strictObject): `plate`, `bikeModelId`, `locationId`, `color` (1–30), `purchasedOn` (`YYYY-MM-DD`), `purchaseCondition`, `warrantyUntil` (`YYYY-MM-DD` hoặc null, không trước `purchasedOn`, key `warrantyBeforePurchase`), `odometerKm` (int 0–999999), `technicalStatus`.
  - `createVehicleRequestSchema`, `updateVehicleRequestSchema` (+ `isActive`: false là xe đã bán hay thôi dùng), `vehicleTechnicalStatusRequestSchema = z.strictObject({ technicalStatus })`, `vehicleSchema`.
  - `fleetResponseSchema = z.object({ bikeModels: z.array(bikeModelSchema), vehicles: z.array(vehicleSchema) })`.
- `locations.ts`: `locationInputSchema` (`name` 1–60, `address` 1–200), update thêm `isActive`; `locationSchema`; `locationListResponseSchema`.
- `fee-items.ts`: `feeItemInputSchema` (`name` 1–80, `amountVnd`), update thêm `isActive`; `feeItemSchema`; `feeItemListResponseSchema`.
- `settings.ts`:
  - `WEEKDAYS = ['MON','TUE','WED','THU','FRI','SAT','SUN']`; `timeOfDaySchema` (`HH:mm`, 00:00–23:59);
  - `openingHoursSchema`: mảng đúng 7 phần tử theo thứ tự `WEEKDAYS`, mỗi phần tử `{ day, closed: boolean, opensAt, closesAt }`; khi mở cửa thì `closesAt > opensAt` (key `closesBeforeOpens`);
  - `shopSettingsSchema`: `shopName` (0–80), `shortName` (0–30), `phone` (0–30), `address` (0–200), `email` (email hoặc chuỗi rỗng), `openingHours` (`openingHoursSchema` hoặc null: chưa đặt), `delivery` (`{ freeDistanceMeters: int 0–50000, feePerKmVnd: vndSchema }`, khớp `DeliveryRule`);
  - `updateShopSettingsRequestSchema = shopSettingsSchema` (strict, gửi đủ).
- `audit.ts`: thêm `LOCATION_CREATED`, `LOCATION_UPDATED`, `BIKE_MODEL_CREATED`, `BIKE_MODEL_UPDATED`, `VEHICLE_CREATED`, `VEHICLE_UPDATED`, `VEHICLE_STATUS_CHANGED`, `FEE_ITEM_CREATED`, `FEE_ITEM_UPDATED`, `SETTINGS_UPDATED`; loại bản ghi `Location`, `BikeModel`, `Vehicle`, `FeeItem`, `ShopSettings`.
- `errors.ts`: thêm `CONFLICT_PLATE_TAKEN`, `REFERENCE_INACTIVE` (gắn xe vào dòng xe hay cơ sở đã ngừng dùng), `IN_USE` (ngừng dùng dòng xe hay cơ sở còn xe đang dùng).

- [ ] **Step 1: Viết test**

  ```ts
  it('normalises a plate typed on a phone', () => {
    expect(plateSchema.parse('  43b1 234.56 ')).toBe('43B1 234.56');
    expect(plateKey('43b1 234.56')).toBe(plateKey('43B1-234.56'));
  });
  it('needs watts, not cc, for an electric model', () => {
    const r = createBikeModelRequestSchema.safeParse({ ...evo, motorWatts: null, engineCc: 110 });
    expect(r.success).toBe(false);
    // params.key of the issues: electricNeedsWatts, electricHasNoCc
  });
  it('accepts a scooter with cc and no range', () => {
    /* Lead 125 cc */
  });
  it('rejects a warranty that ends before the purchase', () => {
    /* key warrantyBeforePurchase */
  });
  it('rejects opening hours that close before they open, and a week of 6 days', () => {
    /* … */
  });
  it('rejects a negative or fractional price', () => {
    /* dayVnd: -1, 1.5 */
  });
  ```

- [ ] **Step 2: Chạy và thấy fail.** Run: `pnpm --filter @motorent/contracts test`. Expected: FAIL (thiếu module).
- [ ] **Step 3: Viết các schema theo mục Interfaces.** Khóa `params.key` mới phải có bản dịch trong `apps/admin/src/i18n/messages/vi.json` (nhóm `validation`), thêm ở Task 5.
- [ ] **Step 4: Chạy test, lint, typecheck, build của contracts.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(contracts): fleet, location, fee table and shop settings schemas`

---

### Task 3: A3 — bảng dữ liệu, cơ sở, bảng phí, cài đặt và quyền của nhân viên

**Files:**

- Modify: `apps/api/prisma/schema.prisma`; Create: migration `<timestamp>_fleet_settings`
- Create: `apps/api/src/modules/locations/*`, `apps/api/src/modules/fee-items/*`, `apps/api/src/modules/settings/*`
- Modify: `apps/api/src/modules/authz/subjects.ts`, `casl-ability.factory.ts` (+ spec), `apps/api/src/app.module.ts`
- Modify: `apps/api/src/modules/auth/auth.constants.ts`, `apps/api/src/config/env.validation.ts`, `app.config.ts`, `.env.example`, `infra/compose.local.yaml` (giới hạn đăng nhập đọc từ env, xem Step 6)
- Create: `apps/api/test/settings.e2e-spec.ts`

**Interfaces:**

- Prisma (tên bảng `snake_case` số nhiều, id theo đúng cách của `User`):
  - enum `VehicleType`, `LicenseClass`, `TechnicalStatus`, `PurchaseCondition` khớp `fleet.ts`;
  - `Location` (`locations`): `name`, `address`, `isActive`, `createdAt`, `updatedAt`;
  - `BikeModel` (`bike_models`): các trường của `bikeModelInputSchema`, giá là `Int` (VND), `isActive`, thời gian;
  - `Vehicle` (`vehicles`): `plate`, `plateKey` (`@unique`), `bikeModelId`, `locationId` (FK, `onDelete: Restrict`), `color`, `purchasedOn` và `warrantyUntil` (`@db.Date`), `purchaseCondition`, `odometerKm`, `technicalStatus` (mặc định `AVAILABLE`), `isActive`, thời gian;
  - `FeeItem` (`fee_items`): `name`, `amountVnd`, `isActive`, thời gian;
  - `ShopSettings` (`shop_settings`): một dòng duy nhất, `id Int @id @default(1)`; `shopName`, `shortName`, `phone`, `address`, `email` (chuỗi, mặc định rỗng), `openingHours Json?`, `deliveryFreeMeters`, `deliveryFeePerKmVnd`, `updatedAt`.
- **Điểm giao nhận** (đề xuất của Claude): ở Phase 1 mỗi cơ sở cũng là điểm giao nhận, không có bảng riêng. Quãng đường giao xe đo từ cơ sở (kế hoạch 3). Khi tiệm có điểm giao nhận không phải cơ sở thì thêm bảng sau, không phải đổi dữ liệu cũ.
- `settings.defaults.ts`: `DEFAULT_DELIVERY_RULE: DeliveryRule = { freeDistanceMeters: 2_000, feePerKmVnd: 15_000 }` (giá trị của spec); tên tiệm và liên hệ mặc định là chuỗi rỗng (không viết cứng tên tiệm).
- CASL (`subjects.ts` thêm `Location`, `BikeModel`, `Vehicle`, `VehicleTechnicalStatus`, `FeeItem`, `ShopSettings`):
  - chủ tiệm: `manage all` (như cũ);
  - nhân viên: `read` cả 5 subject dữ liệu, `update VehicleTechnicalStatus`. Không gì khác.
- Endpoint (prefix `/api/v1`, CSRF và cookie như kế hoạch 1):

  | Method và đường dẫn    | Policy                | Trả về                                         |
  | ---------------------- | --------------------- | ---------------------------------------------- |
  | `GET /locations`       | `read Location`       | `LocationListResponse` (mọi cơ sở)             |
  | `POST /locations`      | `create Location`     | `Location` (201)                               |
  | `PATCH /locations/:id` | `update Location`     | `Location` (Task 4 thêm 409 `IN_USE`)          |
  | `GET /fee-items`       | `read FeeItem`        | `FeeItemListResponse`                          |
  | `POST /fee-items`      | `create FeeItem`      | `FeeItem` (201)                                |
  | `PATCH /fee-items/:id` | `update FeeItem`      | `FeeItem`                                      |
  | `GET /settings`        | `read ShopSettings`   | `ShopSettings` (tạo dòng mặc định nếu chưa có) |
  | `PUT /settings`        | `update ShopSettings` | `ShopSettings`                                 |

- Mọi thay đổi ghi `AuditService.record` trong cùng transaction, `before`/`after` là bản ghi trước và sau.

- [ ] **Step 1: Viết test e2e `settings.e2e-spec.ts`** (seed `chu` và `hoa` như `users.e2e-spec.ts`):
  - `GET /settings` lần đầu trả `delivery = { freeDistanceMeters: 2000, feePerKmVnd: 15000 }`, `shopName = ''`, `openingHours = null`;
  - chủ tiệm `PUT /settings` rồi `GET` thấy giá trị mới, và `audit_logs` có `SETTINGS_UPDATED` với `before` và `after`;
  - nhân viên `GET /settings` được 200; `PUT /settings`, `POST /locations`, `POST /fee-items` đều 403 `FORBIDDEN`;
  - `PUT /settings` với `closesAt` trước `opensAt` → 400 `VALIDATION_FAILED`, `errors[].field = 'openingHours.0.closesAt'`;
  - tạo cơ sở, tạo khoản phí, sửa khoản phí: 201/200 và có dòng nhật ký.
- [ ] **Step 2: Viết unit test CASL** (`casl-ability.factory.spec.ts`): nhân viên `can(Read, 'BikeModel')`, `can(Update, 'VehicleTechnicalStatus')`, `cannot(Update, 'BikeModel')`, `cannot(Update, 'ShopSettings')`, `cannot(Read, 'User')`.
- [ ] **Step 3: Chạy và thấy fail.** Run: `pnpm --filter @motorent/api test -- casl && pnpm --filter @motorent/api test:e2e -- settings`. Expected: FAIL.
- [ ] **Step 4: Sửa `schema.prisma`, chạy `pnpm --filter @motorent/api db:migrate --name fleet_settings`, rồi `pnpm --filter @motorent/api db:generate`** (Prisma 7: `migrate dev` không tự generate).
- [ ] **Step 5: Viết 3 module, cập nhật CASL và `app.module.ts`.** Chưa có xe nên chưa có kiểm tra `IN_USE`; Task 4 thêm kiểm tra đó vào `locations.service.ts` cùng test của nó.
- [ ] **Step 6: Giới hạn đăng nhập đọc từ env.** Bộ e2e Playwright ở Task 7 đăng nhập nhiều hơn 5 lần mỗi phút từ cùng một IP (cổng Docker). Thêm `LOGIN_THROTTLE_LIMIT` (mặc định 5, kiểm tra 1–100) vào `env.validation.ts`, `app.config.ts`, `.env.example`. `@Throttle` là decorator tĩnh, nhưng `limit` của `@nestjs/throttler` 6.5 nhận một hàm `(context) => number`: hàm đó lấy `ConfigService` từ app của request, không đọc thẳng `process.env`. `infra/compose.local.yaml` đặt `LOGIN_THROTTLE_LIMIT: '30'` cho service `api`. Production giữ 5. Test: `env.validation.spec.ts` từ chối 0 và 101; e2e `auth` vẫn thấy 429 ở lần thứ 6 với mặc định.
- [ ] **Step 7: Dọn nợ của kế hoạch 1 ở api** (minor của review cuối kế hoạch 1): dịch sang tiếng Anh các comment tiếng Việt còn nhắc `convention/NN` (`all-exceptions.filter.ts`, `prisma.service.ts`, `prisma.module.ts`, `logging.module.ts`, `request-id.ts`, `health.*`, `test/global-teardown.ts`, `eslint.config.mjs`); xóa `PaginationQueryDto` không dùng (A3 kiểm tra request bằng zod). Không đổi hành vi, test cũ phải xanh.
- [ ] **Step 8: Chạy test của api.** Run: `pnpm --filter @motorent/api test && pnpm --filter @motorent/api test:e2e && pnpm --filter @motorent/api lint && pnpm --filter @motorent/api typecheck`. Expected: PASS.
- [ ] **Step 9: Commit** — `feat(api): locations, fee table and shop settings with staff read access` (phần dọn nợ commit riêng: `chore(api): english comments, drop the unused pagination dto`)

---

### Task 4: A3 — dòng xe và xe

**Files:**

- Create: `apps/api/src/modules/fleet/{bike-models.controller.ts, bike-models.service.ts, vehicles.controller.ts, vehicles.service.ts, fleet.rules.ts, fleet.rules.spec.ts, fleet.module.ts}`
- Modify: `apps/api/src/modules/locations/locations.service.ts` (kiểm `IN_USE`), `apps/api/src/app.module.ts`
- Create: `apps/api/test/fleet.e2e-spec.ts`

**Interfaces:**

| Method và đường dẫn                    | Policy                             | Trả về                                                                                   |
| -------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------- |
| `GET /fleet`                           | `read BikeModel` và `read Vehicle` | `FleetResponse`: mọi dòng xe và mọi xe (màn hình Xe dùng một lần gọi)                    |
| `POST /bike-models`                    | `create BikeModel`                 | `BikeModel` (201)                                                                        |
| `PATCH /bike-models/:id`               | `update BikeModel`                 | `BikeModel`; ngừng dùng khi còn xe đang dùng → 409 `IN_USE`                              |
| `POST /vehicles`                       | `create Vehicle`                   | `Vehicle` (201); biển số trùng → 409 `CONFLICT_PLATE_TAKEN`, `errors[0].field = 'plate'` |
| `PATCH /vehicles/:id`                  | `update Vehicle`                   | `Vehicle`                                                                                |
| `PATCH /vehicles/:id/technical-status` | `update VehicleTechnicalStatus`    | `Vehicle`; nhật ký `VEHICLE_STATUS_CHANGED`                                              |

- `fleet.rules.ts` (hàm thuần, có unit test):
  - `assertActiveReferences(model: { isActive: boolean } | null, location: { isActive: boolean } | null): void`: thiếu → `NotFoundException` (`NOT_FOUND`), ngừng dùng → `UnprocessableEntityException` với `REFERENCE_INACTIVE` (422) và `errors[].field` là `bikeModelId` hoặc `locationId`;
  - `toBikeModel`, `toVehicle`: đổi bản ghi Prisma sang schema trả về (`Date` → ISO, ngày → `YYYY-MM-DD`).
- `plateKey` của contracts là khóa trùng; P2002 trên `plateKey` → `CONFLICT_PLATE_TAKEN`.
- Xe mới hoặc sửa xe chỉ gắn được với dòng xe và cơ sở đang dùng. Xe cũ đang gắn với dòng đã ngừng vẫn sửa được các trường khác nếu không đổi dòng xe hay cơ sở.

- [ ] **Step 1: Viết test e2e `fleet.e2e-spec.ts`:**
  - chủ tiệm tạo cơ sở, dòng Lead (tay ga, 125 cc, 150k/900k/2,5tr/30k, cọc 2tr) và dòng Evo (điện, W, quãng đường), rồi xe `43B1-234.56`; `GET /fleet` trả đủ;
  - tạo xe `43b1 234.56` → 409 `CONFLICT_PLATE_TAKEN`, field `plate`;
  - tạo xe gắn dòng xe đã ngừng dùng → 422 `REFERENCE_INACTIVE`, field `bikeModelId`;
  - ngừng dùng dòng Lead hay cơ sở khi còn xe đang dùng → 409 `IN_USE`; cho xe ngừng dùng rồi thì được;
  - nhân viên: `GET /fleet` 200; `PATCH /vehicles/:id/technical-status` 200 và có nhật ký `VEHICLE_STATUS_CHANGED`; `POST /vehicles`, `PATCH /vehicles/:id`, `PATCH /bike-models/:id` đều 403;
  - mọi lần tạo, sửa có dòng nhật ký với `before`, `after`.
- [ ] **Step 2: Viết unit test `fleet.rules.spec.ts`** cho `assertActiveReferences` và hai hàm đổi kiểu.
- [ ] **Step 3: Chạy và thấy fail.** Run: `pnpm --filter @motorent/api test -- fleet && pnpm --filter @motorent/api test:e2e -- fleet`. Expected: FAIL.
- [ ] **Step 4: Viết module `fleet` và phần `IN_USE` của `locations`.**
- [ ] **Step 5: Chạy test, lint, typecheck, build của api.** Expected: PASS.
- [ ] **Step 6: Commit** — `feat(api): bike models and vehicles with plate dedupe and staff maintenance flag`

---

### Task 5: A2 — ô nhập dùng chung và màn hình Cài đặt

**Files:**

- Create: `apps/admin/src/components/ui/money-field/{money-field.tsx, use-money-field.ts, money-field.module.css, money-field.test.tsx}`
- Create: `apps/admin/src/components/ui/number-field/*`, `date-field/*`, `page-header/*`
- Create: `apps/admin/src/lib/format/parse-vnd.ts` (+ test)
- Move: `apps/admin/src/features/users/model/apply-server-errors.ts` → `apps/admin/src/lib/forms/apply-server-errors.ts` (form của cài đặt và xe dùng chung; CLAUDE.md: logic dùng chung không nằm trong feature)
- Modify: `apps/admin/src/features/users/components/users-page/*`, `apps/admin/src/app/use-session-expiry.ts`, `apps/admin/src/features/auth/components/login-page/*` (nợ nhỏ của kế hoạch 1, xem Step 1)
- Create: `apps/admin/src/features/settings/{api/settings-api.ts, model/*, components/*}`
- Modify: `apps/admin/src/app/app-routes.tsx`, `apps/admin/src/components/layout/app-shell/nav-items.ts`, `apps/admin/src/i18n/messages/vi.json`, `apps/admin/src/testing/msw/handlers.ts`

**Interfaces:**

- `parseVnd(input: string): number | null`: bỏ mọi ký tự không phải chữ số; chuỗi rỗng → null. "150.000 đ", "150,000", "150000" → 150000. Không có số âm hay số lẻ vì dấu `-`, `.`, `,` đều bị bỏ.
- `MoneyField` (dùng với `Controller` của react-hook-form): `label`, `value: number | null`, `onChange(value: number | null)`, `error?`, `hint?`. Ô là `inputMode="numeric"`; hiển thị số đã nhóm theo `LOCALE` qua `useFormatter().number` và chữ "đ" ở cuối ô (lấy từ i18n `common.currencyVnd`).
- `NumberField` (số nguyên, có đơn vị tùy chọn như "km", "W", "cc" từ i18n), `DateField` (`<input type="date">`, giá trị `YYYY-MM-DD`), `PageHeader` (`title`, `subtitle?`, `actions?`): bóc từ `users-page` để các màn hình mới dùng lại.
- Màn hình (chỉ chủ tiệm; nhân viên mở thẳng đường dẫn thì thấy trang không có quyền):
  - `ADM-SET01` `/settings`: 3 thẻ — Thông tin tiệm (tên, tên ngắn, điện thoại, địa chỉ, email); Giờ mở cửa (7 dòng: công tắc mở cửa, giờ mở, giờ đóng; nút "Áp dụng cho mọi ngày" chép dòng thứ Hai); Phí giao xe (miễn phí trong bao nhiêu km — nhập km có 1 chữ số thập phân, lưu mét; tiền mỗi km). Thẻ Phí giao có dòng ví dụ tính bằng `deliveryFee`: "3,4 km → 15.000 đ".
  - `ADM-SET02` `/settings/fees`: bảng phí; thêm, sửa tên và số tiền, ngừng dùng.
  - `ADM-SET03` `/settings/locations`: cơ sở; thêm, sửa, ngừng dùng. Lỗi `IN_USE` hiện bằng thông báo dịch từ mã lỗi.
  - Trang `/settings` có liên kết sang hai trang kia.
- Điều hướng: thêm mục "Cài đặt" (`Settings` của lucide), chỉ chủ tiệm. Thanh dưới trên điện thoại có tối đa 4 mục: Hôm nay, Xe (Task 6), Người dùng, Cài đặt.
- Mọi chuỗi mới vào `vi.json`: nhóm `settings`, `fees`, `locations`, `fields` (đơn vị), `validation` (các `params.key` của Task 2), `errors` (`CONFLICT_PLATE_TAKEN`, `REFERENCE_INACTIVE`, `IN_USE`).

- [ ] **Step 1: Viết test:**
  - `parse-vnd.test.ts`: `"150000"`, `"150.000 đ"`, `"150,000"` → 150000; `""` → null; `"-5"` → 5;
  - `money-field.test.tsx`: gõ "150000" thì ô hiện "150.000" và `onChange(150000)`; xóa hết thì `onChange(null)`;
  - `settings-page.test.tsx` (MSW): tải cài đặt, sửa phí mỗi km thành 20.000, lưu → request `PUT /settings` đúng body, có toast "Đã lưu"; giờ đóng trước giờ mở → lỗi tiếng Việt ở đúng dòng, không gửi request; thẻ Phí giao hiện "3,4 km → 20.000 đ" sau khi sửa;
  - `fee-items-page.test.tsx`: thêm "Mất mũ bảo hiểm" 150.000 đ → `POST /fee-items`, danh sách có dòng mới;
  - `locations-page.test.tsx`: ngừng dùng cơ sở bị 409 `IN_USE` → hiện thông báo dịch, công tắc trở lại trạng thái cũ;
  - `app-routes.test.tsx`: nhân viên mở `/settings` thấy trang không có quyền; chủ tiệm thấy mục "Cài đặt".
  - Nợ nhỏ của kế hoạch 1: `users-page.test.tsx` — api trả 403 `FORBIDDEN` thì thấy câu dịch của `errors.FORBIDDEN`, không phải `errors.UNKNOWN`; `app-routes.test.tsx` — hết phiên thì trang đăng nhập hiện `auth.sessionExpired` (handler chuyển tới `/login?next=…&expired=1`); `users-page.module.css` không còn `280px` viết cứng (thêm token).
- [ ] **Step 2: Chạy và thấy fail.** Run: `pnpm --filter @motorent/admin test`. Expected: FAIL.
- [ ] **Step 3: Viết component, feature và route.**
- [ ] **Step 4: Chạy 4 lệnh của admin** (`test`, `lint`, `typecheck`, `build`). Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): shop settings, opening hours, delivery fee, fee table and locations`

---

### Task 6: A2 — màn hình Xe

**Files:**

- Create: `apps/admin/src/features/fleet/{api/fleet-api.ts, model/*, components/*}`
- Modify: `apps/admin/src/app/app-routes.tsx`, `nav-items.ts`, `vi.json`, `testing/msw/handlers.ts`

**Interfaces:**

- `ADM-FLEET01` `/fleet` (chủ tiệm và nhân viên): mỗi dòng xe một thẻ — tên, loại, hạng bằng, giá ngày, tuần, tháng, giờ và tiền cọc (định dạng VND); dưới đó là các xe của dòng: biển số, màu, số km, nhãn "Đang bảo dưỡng", nhãn "Ngừng dùng". Cơ sở chỉ hiện khi có từ 2 cơ sở đang dùng. Dòng xe và xe ngừng dùng nằm cuối, mờ hơn.
  - Chủ tiệm: nút "Thêm dòng xe", "Thêm xe"; chạm vào thẻ để sửa.
  - Nhân viên: không có nút thêm; chạm vào xe mở trang chỉ xem, có một công tắc "Đang bảo dưỡng" gọi `PATCH /vehicles/:id/technical-status`.
- `ADM-FLEET02` `/fleet/models/new`, `/fleet/models/:id`: thẻ Thông tin (tên, loại, hạng bằng); thẻ Thông số, đổi theo loại (xe điện: W và quãng đường; tay ga, xe số: cc); thẻ Giá (4 `MoneyField` và tiền cọc); thẻ **Thử tính giá** (`PricePreview`): bảng tổng tiền cho 1, 3, 7, 10, 20 và 30 ngày, tính bằng `rentalPrice` ngay khi gõ, dòng nào chạm trần thì có chú thích "đã áp trần giá".
- `ADM-FLEET03` `/fleet/vehicles/new`, `/fleet/vehicles/:id`: biển số, dòng xe (chỉ dòng đang dùng), cơ sở (ẩn và tự chọn khi chỉ có một cơ sở đang dùng; khi chưa có cơ sở nào thì báo "Hãy thêm cơ sở trước" kèm liên kết `/settings/locations`), màu, ngày mua, mua mới hay cũ, hạn bảo hành, số km, trạng thái kỹ thuật; khi sửa có thêm "Đang dùng".
- Lỗi server hiện đúng ô: `CONFLICT_PLATE_TAKEN` ở biển số, `REFERENCE_INACTIVE` ở dòng xe hay cơ sở.
- Điều hướng: mục "Xe" (`Bike` của lucide), chủ tiệm và nhân viên.

- [ ] **Step 1: Viết test:**
  - `price-preview.test.tsx`: với giá Lead thấy 10 ngày "1.286.000 đ", 20 ngày "2.500.000 đ" kèm "đã áp trần giá";
  - `bike-model-form-page.test.tsx`: đổi loại sang "Xe điện" thì ô cc biến mất, ô W và quãng đường hiện ra; lưu gửi đúng body;
  - `vehicle-form-page.test.tsx`: một cơ sở thì không thấy ô cơ sở và body có `locationId` của cơ sở đó; hai cơ sở thì thấy ô; 409 `CONFLICT_PLATE_TAKEN` → lỗi dưới ô biển số;
  - `fleet-page.test.tsx`: nhân viên không thấy nút "Thêm xe", bật "Đang bảo dưỡng" gửi `PATCH /vehicles/:id/technical-status` và thẻ xe có nhãn mới.
- [ ] **Step 2: Chạy và thấy fail.**
- [ ] **Step 3: Viết feature `fleet` và route.**
- [ ] **Step 4: Chạy 4 lệnh của admin.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): fleet screens with price preview and staff maintenance switch`

---

### Task 7: Thử cả luồng trên stack Docker và cập nhật tiến độ

**Files:**

- Create: `apps/admin/e2e/fleet.spec.ts`
- Create: `docs/phases/phase-1a/F1a.03-xe-va-gia.md`, `docs/phases/phase-1a/F1a.04-cai-dat-tiem.md`
- Modify: `docs/phases/phase-1a/README.md`

- [ ] **Step 1: Viết `fleet.spec.ts`** (dùng `./support/csp-test`):
  - chủ tiệm đăng nhập; vào Cài đặt, thêm cơ sở; đặt phí mỗi km;
  - thêm dòng Lead với giá của spec, thấy "1.286.000 đ" ở dòng 10 ngày của phần Thử tính giá; lưu;
  - thêm xe với biển số gõ thường `43b1 <số ngẫu nhiên>`; thấy biển số viết hoa trên màn hình Xe; không thấy ô cơ sở (một cơ sở);
  - tạo nhân viên qua màn hình Người dùng, đăng xuất, đăng nhập bằng nhân viên ở khổ 375 px; bật "Đang bảo dưỡng" cho xe vừa tạo; mở `/settings` thấy trang không có quyền.
  - Mỗi lượt chạy dùng tên dòng xe và biển số riêng (database dùng chung giữa các lượt và hai trình duyệt).
- [ ] **Step 2: Build lại image và chạy cả bộ e2e trên stack ở máy** (như Task 8 của kế hoạch 1; migration mới chạy bằng `run --rm migrate`). Expected: PASS trên chromium và webkit, không vi phạm CSP.
- [ ] **Step 3: Thử tay ở 375 px và 1440 px, sáng và tối:** màn hình Xe, form dòng xe (phần Thử tính giá), form xe, Cài đặt. Kiểm tra dấu tiếng Việt, số tiền có dấu chấm nhóm, nút chính màu đỏ.
- [ ] **Step 4: Cập nhật tiến độ:** F1a.03 và F1a.04 "Xong" (mã màn hình, checklist); kế hoạch 2 "Xong" trong `phase-1a/README.md`.
- [ ] **Step 5: Commit** — `test(admin): end-to-end fleet and settings flow; track F1a.03 and F1a.04`
