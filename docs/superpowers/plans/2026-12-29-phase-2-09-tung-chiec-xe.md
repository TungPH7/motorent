# Phase 2, plan 9: từng chiếc xe trên trang Bikes và trang chi tiết

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Làm từng task một, TDD.

**Goal:** khách thấy một dòng xe có nhiều chiếc, khác màu, năm và biển số, rồi chọn đúng chiếc mình muốn hỏi thuê.

**Architecture:** server dựng một `UnitView` cho mỗi chiếc từ `units` và `photos[].color` (kế hoạch 8), đã dịch và đã chọn ảnh. Trang Bikes và trang chi tiết dùng chung hàm này. Component client chỉ giữ chiếc đang chọn.

**Tech Stack:** Next 16, next-intl, CSS Modules.

**Spec:** `docs/superpowers/specs/2026-12-29-cac-trang-con-lai-design.md` §2. Bản vẽ: `BikesUnits*` và `BikePaint*`.

## Global Constraints

- **Bản vẽ là nguồn.** PNG và HTML nằm trong `.superpowers/design/con-lai/` (bản chép của canvas, không commit). Lấy đúng số đo, màu và chữ tiếng Anh từ file `.src.html` cùng tên. So từng khung ở 1440 và 390, sáng và tối, trước khi báo xong.
- Không nới ngưỡng Lighthouse, không hạ ngưỡng test. Trang chạy được khi không có JavaScript, trừ phần chọn.
- TypeScript strict, không `any`, không `eslint-disable`, không barrel file. JSX, logic, CSS ở file riêng.
- Token của trang nằm trong CSS Module của trang đó. Không thêm gì vào `styles/tokens.css` hay `base.css`. `check:stylesheets` phải qua.
- Đủ 6 ngôn ngữ trong `apps/web/messages/*.json`; chữ ko, zh, ja, fr là bản nháp tốt nhất có thể. Bố cục theo dòng chảy, không cố định chiều cao cho chữ.
- Tương phản 4,5:1 (3:1 từ 24 px) ở cả hai chế độ, có test token như `poster-tokens.test.ts`. Vùng bấm từ 44 px. Tôn trọng giảm chuyển động.
- Không bịa số liệu: dữ liệu trống thì bỏ phần đó. Không tên người thật, không biển số thật trong repo.

## Review Focus

1. Chọn chiếc đỏ thì ảnh, dòng chữ, nút và tin nhắn đều nói chiếc đỏ. Không bao giờ hiện ảnh xe khác màu.
2. Hai chiếc cùng màu: tin nhắn phân biệt được bằng năm, cùng năm thì bằng biển số.
3. API cũ hoặc bộ nhớ đệm chưa có `units`: trang vẫn hiện như hôm nay, không có thẻ màu, không lỗi.
4. Chiếc không có màu hay không có năm: không có chữ thừa, không có dấu phẩy treo.
5. Mọi chiếc đang cho thuê hoặc bảo dưỡng: vẫn chọn được, và nút hỏi đúng ngày xe về.

---

### Task 1: Xe còn trong tay khách không phải là "còn hôm nay"

Chủ dự án duyệt ngày 29/12/2026, thay quy tắc cũ "xe trả trễ chỉ bận tới bây giờ".

**Files:** `packages/contracts/src/availability.ts` (+ test), `apps/api/src/modules/public-site/public-site.service.ts` (+ e2e), `apps/web/src/lib/format/availability.ts`, `return-day.ts`, `poster-views.ts`, `messages/*.json`, §6.4 của spec chính.

**Produces:**

```ts
export interface BusyInterval {
  from: Date;
  until: Date; // a rental: the agreed return time, also when it has passed
  /** The guest has the bike now. */
  withGuest: boolean;
}
// ModelAvailability keeps its shape. BACK_ON now has three cases:
//   availableFrom = today's shop date: comes back later today
//   availableFrom = a later date: as before
//   availableFrom = null: overdue, nobody knows when
```

- [ ] Một chiếc đang trong tay khách không bao giờ là `AVAILABLE_TODAY`. Hẹn trả lát nữa trong hôm nay: `BACK_ON` với ngày hôm nay, trừ khi đã có người đặt tiếp (khi đó lấy ngày trống sau lượt đó). Quá hẹn: `BACK_ON` với `null`.
- [ ] Đơn giữ chưa giao xe thì vẫn theo quy tắc cũ.
- [ ] Dòng xe: có một chiếc rảnh thì `AVAILABLE_TODAY`; không thì ngày sớm nhất trong các chiếc có ngày; không chiếc nào có ngày nhưng có chiếc quá hẹn thì `BACK_ON` với `null`; còn lại `MAINTENANCE`.
- [ ] Web: "Back today", và "Rented out" không kèm ngày cho xe quá hẹn (áp phích phai màu, không treo lịch, không treo biển xưởng). `sortUnits` xếp chiếc không có ngày sau các chiếc có ngày, trước bảo dưỡng.
- [ ] Sửa các test đang giữ quy tắc cũ trong `availability.test.ts`, và mọi chỗ khác dùng `BusyInterval`. Lịch và kiểm trùng trong A2 không đổi.
- [ ] Commit `feat: a bike still with a guest is never free today`.

---

### Task 2: Dữ liệu của từng chiếc cho giao diện

**Files:** Create `apps/web/src/lib/bikes/unit-order.ts`, `unit-photo.ts`, `paint.ts`, `unit-view.ts`, mỗi file một test. Modify `lib/photos/model-photos.ts` (ảnh mang theo `color`), `messages/*.json` (tên 13 màu, ở dạng đứng riêng và dạng đi với xe trong câu).

**Produces:**

```ts
export type PublicUnit = PublicBikeModel['units'][number];
/** Free first (same colours together, newest year first), then by return day, then maintenance. */
export function unitOrder(units: readonly PublicUnit[]): PublicUnit[];
/** The photo of this colour, else a photo with no colour, else null (never another colour's). */
export function unitPhoto(
  photos: readonly ModelPhoto[],
  color: BikeColor | null,
): ModelPhoto | null;
export interface UnitView {
  key: string; // the plate
  color: BikeColor | null;
  title: string; // "Red, 2025", "Red", "2025" or the model's name
  plate: string; // as stored, "43T1-000.01"
  plateLines: [string, string] | null; // ["43-T1", "000.01"], ["43-TT1", "000.01"]; null for any other shape
  status: string; // "Free today", "Rented out", "In maintenance"
  mark: PosterMark | null;
  photo: ModelPhoto | null;
  box: MaskBox | null;
  ask: string; // the button: "Ask for the red Evo", "Ask about the white Evo from 3 January"
  message: string; // the chat text, with colour, year and plate
}
export function unitViews(model: PublicBikeModel, context: PosterContext): UnitView[];
/** The one shown first: the first free one with a photo, else the first free one, else the first. */
export function firstUnit(units: readonly UnitView[]): number;
```

- [ ] `paint.ts` ghép mỗi `BikeColor` với tên lớp màu; giá trị màu (màu chính, màu sáng) là token trong `paint-tokens.module.css`. Test: đủ mọi giá trị của `BIKE_COLORS`.
- [ ] Chữ trên nút thêm năm khi có hai chiếc cùng màu, thêm biển số khi trùng cả năm. Tiếng Pháp dùng giống cái.
- [ ] Dời `posterMark` khỏi `poster-views.ts` để hai trang dùng chung. `bikeBoxes` đo thêm ảnh theo màu.
- [ ] Commit `feat(web): what the site shows of each bike`.

### Task 3: Thẻ màu trên trang Bikes

**Files:** Create `features/bikes/components/paint-chips/` (`paint-chips.tsx`, `paint-chips.module.css`). Modify `bike-poster`, `poster-row`, `poster-views.ts`.

- [ ] Nhóm nút chọn thật (`fieldset` với radio), nhãn đọc được là "Red, 2025, 43T1-000.01, free today". Phím mũi tên đổi chiếc.
- [ ] Bấm thẻ thì xe và dòng chữ của áp phích đổi theo. Link "See the Evo" mang theo chiếc đang chọn: `/bikes/evo?bike=<biển số>`; canonical không đổi.
- [ ] Tối đa 5 thẻ ở áp phích mở và trên điện thoại, 4 ở áp phích hẹp. Nhiều hơn thì thẻ cuối là "+N", dẫn sang trang chi tiết. Dòng xe có một chiếc vẫn hiện một thẻ, không bấm được.
- [ ] Số xe: "3 of 4 free today"; một chiếc thì như hôm nay. Áp phích chỉ phai khi không còn chiếc nào hôm nay (`BikesUnitsOut`).
- [ ] Thẻ điện thoại vẫn cao bằng nhau. Ảnh của chiếc khác chỉ tải khi được chọn hoặc khi trỏ vào.
- [ ] Commit `feat(web): the bikes page shows every bike's colour`.

### Task 4: Phần đầu trang chi tiết

**Files:** Create `features/bikes/components/paint-card/`, `unit-stage/` (`unit-stage.tsx`, `use-unit-stage.ts`), `number-plate/`, `bike-outline/`. Modify `bike-detail-page`, `app/[locale]/bikes/[slug]/page.tsx`.

- [ ] Một chiếc: tấm màu lớn (`BikePaintOne`). 2–5 chiếc: hàng 88 px, điện thoại 76 px. Từ 6 chiếc: hàng mỏng 52 px, hiện hết; điện thoại hiện 5 chiếc rồi hàng "Show 5 more, 2 free today", mở tại chỗ.
- [ ] Chọn chiếc đang cho thuê: áp phích phai màu, xe giữ màu thật nhưng mờ, lịch treo tường ghi ngày về. Bảo dưỡng: biển của xưởng.
- [ ] Màu chưa có ảnh: dùng bản đồ độ sâu của ảnh khác làm `mask-image`, tô bằng màu của chiếc đó, treo thẻ "No photo yet". Không có bản đồ nào thì chỉ còn chữ lớn.
- [ ] Nút mở app chat đầu tiên của trang (`siteChatButtons`) với `message` của chiếc đang chọn; WeChat mở bảng QR như `ChatDock`. Tiệm chưa bật app nào thì gọi điện; không có số thì không có nút.
- [ ] `?bike=` chọn sẵn chiếc đó khi có, sai thì bỏ qua. Không JavaScript: vẫn thấy đủ danh sách và nút của chiếc đầu.
- [ ] Ảnh sống giữ như hiện tại, chỉ một ảnh mỗi trang. Đổi chiếc báo cho trình đọc màn hình.
- [ ] Commit `feat(web): pick the very bike you want`.

### Task 5: Phần giá, thông số, xe khác

**Files:** Create `features/bikes/components/price-bars/`, `spec-numbers/`, `other-bikes/`. Modify `bike-detail-page`, `use-bike-detail.ts`. Xóa CSS cũ không còn dùng.

- [ ] Thanh giá dài theo giá mỗi ngày, bỏ gói tiệm không cho thuê. Câu "Keep it longer, pay less a day." chỉ hiện khi gói dài thật sự rẻ hơn mỗi ngày.
- [ ] Thông số: tối đa 4 số lớn, đủ mọi số A2 có; số thứ 5 trở đi thành dòng thường. Câu bằng lái theo hạng bằng của dòng xe.
- [ ] Mô tả từ CMS, khi có, đứng giữa thông số và xe khác. Các ảnh còn lại của dòng xe (không phải ảnh chính theo màu) đứng cùng mô tả.
- [ ] Hai dòng xe khác, theo thứ tự của tiệm; chỉ có một dòng xe thì bỏ phần này.
- [ ] JSON-LD: giữ đường dẫn; không thêm `Product` có biển số.
- [ ] Commit `feat(web): the bike page's prices, numbers and other bikes`.

### Task 6: Kiểm và tài liệu

- [ ] Dữ liệu mẫu e2e có dòng xe 4 chiếc (một chiếc đang thuê, một màu chưa có ảnh). `apps/web/e2e/bike-units.spec.ts`: chọn màu ở danh sách rồi sang chi tiết vẫn đúng chiếc; tin nhắn có đúng màu và biển số; bàn phím; không JavaScript; axe sáng và tối.
- [ ] So với bản vẽ ở 1440 và 390, sáng và tối, tiếng Pháp.
- [ ] `docs/phases/phase-2/F2.15-tung-chiec-xe.md`, `README.md`, §6.6.1 và §6.4 của spec chính. Lint, typecheck, test, build, `check:stylesheets`, Lighthouse trang `/en/bikes` và `/en/bikes/e2e-evo`.
