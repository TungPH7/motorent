# Phase 2, plan 10: trang Prices là cột giá cây xăng

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Làm từng task một, TDD.

**Goal:** khách chọn số ngày và thấy ngay tổng tiền của mọi xe trên một bảng số lật.

**Architecture:** server dựng dữ liệu và chữ cho trang ở trạng thái 4 ngày; một component client nhỏ giữ số ngày, tính lại bằng `rentalPrice` của contracts và lật số. Không có công thức giá thứ hai.

**Tech Stack:** Next 16, next-intl, CSS Modules.

**Spec:** `docs/superpowers/specs/2026-12-29-cac-trang-con-lai-design.md`. Bản vẽ: `PricesPump`, `…Phone`, `…Night`, `…NightPhone`, `…Long`, `…Six`, `…Eight`, `…PhoneFr`, `…NoMap`.

## Global Constraints

- **Bản vẽ là nguồn.** PNG và HTML nằm trong `.superpowers/design/con-lai/` (bản chép của canvas, không commit). Lấy đúng số đo, màu và chữ tiếng Anh từ file `.src.html` cùng tên. So từng khung ở 1440 và 390, sáng và tối, trước khi báo xong.
- Không nới ngưỡng Lighthouse, không hạ ngưỡng test. Trang chạy được khi không có JavaScript, trừ phần chọn.
- TypeScript strict, không `any`, không `eslint-disable`, không barrel file. JSX, logic, CSS ở file riêng.
- Token của trang nằm trong CSS Module của trang đó. Không thêm gì vào `styles/tokens.css` hay `base.css`. `check:stylesheets` phải qua.
- Đủ 6 ngôn ngữ trong `apps/web/messages/*.json`; chữ ko, zh, ja, fr là bản nháp tốt nhất có thể. Bố cục theo dòng chảy, không cố định chiều cao cho chữ.
- Tương phản 4,5:1 (3:1 từ 24 px) ở cả hai chế độ, có test token như `poster-tokens.test.ts`. Vùng bấm từ 44 px. Tôn trọng giảm chuyển động.
- Không bịa số liệu: dữ liệu trống thì bỏ phần đó. Không tên người thật, không biển số thật trong repo.

## Review Focus

1. Bấm "+" liên tục thật nhanh: số cuối cùng luôn đúng, không kẹt giữa hai lá.
2. Giá tháng cao cần 8 chữ số: mọi hàng cùng 8 lá, không tràn.
3. Dòng xe không cho thuê tuần hay tháng (giá 0): không chia cho 0, không hiện tổng sai.
4. Chưa có tỉ giá hoặc chưa có vị trí tiệm: phần đó biến mất, bố cục vẫn đẹp.
5. Không có dòng xe nào: trang vẫn có tiêu đề và lời mời nhắn tin.

---

### Task 1: Logic thuần

**Files:** Create `apps/web/src/lib/prices/price-days.ts`, `price-leaves.ts`, `price-note.ts`, `late-dial.ts`, mỗi file một test.

**Produces:**

```ts
export const PRICE_DAYS_MIN = 1;
export const PRICE_DAYS_MAX = 90;
export const PRICE_DAYS_START = 4;
export const PRICE_DAY_PRESETS = [1, 3, 7, 14, 30] as const;
export function totalForDays(plan: RatePlan, days: number): number; // rentalPrice of contracts
export function clampDays(days: number): number;
export const LEAVES_MIN = 7;
/** Leaves every row has, for the whole page: the dearest total at 90 days decides. */
export function leafCount(plans: readonly RatePlan[]): number;
/** Right aligned digits, '' for a blank leaf. */
export function leaves(totalVnd: number, count: number): string[];
export type PriceNote =
  | { key: 'weekCap'; days: 6 }
  | { key: 'monthCap'; days: 20 }
  | { key: 'monthRate' }
  | { key: 'ask' }
  | null;
export function priceNote(plans: readonly RatePlan[], days: number): PriceNote;
export interface LateDial {
  dayVnd: number;
  paidUntilHour: number;
  exampleVnd: number;
  capped: boolean;
}
export function lateDial(plan: RatePlan & { hourVnd: number }, days: number): LateDial;
```

- [ ] Test: Evo 4 ngày 600.000, 7 ngày 900.000, 45 ngày 3.750.000, 90 ngày 7.500.000. `leafCount` là 7, và 8 khi giá tháng 12.000.000.
- [ ] `priceNote`: dưới 7 ngày là "6 ngày bằng 7", 7–29 là "20 ngày bằng 30", 30–89 là "tính theo giá tháng", 90 là "hơn 90 ngày thì hỏi". Chỉ hiện khi câu đó đúng với mọi dòng xe; sai với một xe thì `null`.
- [ ] `lateDial` lấy ví dụ trễ 2 giờ 20 phút, phí từ `lateFee` của contracts. Evo 4 ngày: 90.000, vùng trả theo giờ tới giờ thứ 4. Evo 45 ngày: phí bị chặn ở 83.000, vùng trả theo giờ tới giờ thứ 2.
- [ ] Commit `feat(web): the sums behind the price sign`.

### Task 2: Bảng giá số lật

**Files:** Create `apps/web/src/features/prices/components/` với `price-sign/` (`price-sign.tsx`, `use-price-sign.ts`, `price-sign.module.css`), `flip-number/`, `price-page/` (`price-page.tsx`, `price-tokens.module.css` + test tương phản). Modify `app/[locale]/prices/page.tsx`, `messages/*.json`.

- [ ] Số ngày: nút trừ, cộng, năm nút nhanh; ở 1 và 90 nút tương ứng `aria-disabled`. Bàn phím dùng được hết.
- [ ] Lật: chỉ lá đổi mới lật, một lần từ số cũ sang số mới; nửa trên gập trong 320 ms, lệch 35 ms từ phải sang trái; bấm tiếp thì nhảy tới số mới nhất. Giảm chuyển động thì đổi ngay.
- [ ] Người dùng trình đọc màn hình nghe tổng dạng chữ, trong vùng `aria-live="polite"`, sau 400 ms không bấm.
- [ ] Nút nhắn tin mở app chat của tiệm như `ChatDock`, kèm số ngày đang chọn.
- [ ] 1–3 dòng xe dùng hàng cao, từ 4 dùng hàng thấp; điện thoại thêm 122 px mỗi xe. Màu của xe lấy từ cùng hàm mà trang Bikes dùng.
- [ ] Commit `feat(web): the prices page as a petrol price sign`.

### Task 3: Bảng giá đầy đủ, giao xe, trả trễ

**Files:** Create `features/prices/components/price-board/`, `delivery-sign/`, `late-dial/`. Xóa `features/site/components/prices-page/` và component chỉ nó dùng.

- [ ] Bảng giá là `<table>` thật có `<caption>`. Điện thoại: quá 3 dòng xe thì tách bảng, 3 xe một bảng. Cột nhãn trên điện thoại 66 px.
- [ ] Biển báo giao xe tính từ quy tắc giao trong A2: dòng miễn phí, rồi 3 km kế tiếp. Luôn miễn phí hoặc luôn tính tiền thì biển đổi theo. Chưa có vị trí tiệm: bố cục của `PricesPumpNoMap`.
- [ ] Bản đồ là `MapView` đang có. Chế độ tối chỉ làm mờ (`brightness(.78) saturate(.9)`), không đảo màu bản đồ của Google.
- [ ] Đồng hồ trả trễ vẽ bằng SVG từ `lateDial`, theo số ngày đang chọn; hình là trang trí, câu chữ bên cạnh nói đủ quy tắc.
- [ ] Commit `feat(web): price board, delivery sign and late dial`.

### Task 4: Kiểm và tài liệu

- [ ] e2e `apps/web/e2e/prices.spec.ts`: chọn 7 ngày đổi đúng tổng; bấm nhanh 10 lần; bàn phím; không JavaScript vẫn thấy giá 4 ngày; axe sáng và tối.
- [ ] So với bản vẽ ở 1440 và 390, sáng và tối, tiếng Pháp. Ghi ảnh so vào `.superpowers/`.
- [ ] `docs/phases/phase-2/F2.16-trang-prices.md`, `README.md`. Lint, typecheck, test, build, `check:stylesheets`.
