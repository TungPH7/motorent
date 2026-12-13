# Phase 1b, kế hoạch 1/3: API công khai, kênh chat, tỷ giá, xin đánh giá — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:**

- **A1 có nguồn dữ liệu công khai:** thông tin tiệm, các dòng xe kèm giá, ảnh, thông số và trạng thái thật (§6.4), tỷ giá để hiện giá quy đổi (§6.6.5). Không cần đăng nhập.
- **Chủ tiệm cài kênh chat trong A2** (§6.10 Phase 1b): số hoặc ID từng app, bật/tắt từng app, mã QR của WeChat.
- **Nút "Xin đánh giá qua WhatsApp" khi trả xe** (§6.3.3 mục 7): mở WhatsApp của khách với tin soạn sẵn theo ngôn ngữ của khách, kèm link đánh giá Google.

**Architecture:**

- **`packages/contracts`:** quy tắc thuần mà A1 và A2 dùng chung: slug của dòng xe; trạng thái dòng xe; kênh chat (schema, link, app mặc định theo ngôn ngữ); tin xin đánh giá 6 thứ tiếng; schema công khai.
- **A3:**
  - module `public-site` với các route `@Public()`, có giới hạn lượt gọi và `Cache-Control` ngắn;
  - dòng xe có `slug`;
  - cài đặt tiệm có kênh chat và link đánh giá;
  - tỷ giá đọc từ một nguồn miễn phí, làm mới khi cũ hơn một ngày, không cần job nền.
- **A2:** mục "Kênh chat" trong Cài đặt; ô slug ở form dòng xe; nút xin đánh giá trên hợp đồng đã trả.

**Tech Stack:** như Phase 1a. Không thêm thư viện. Gọi nguồn tỷ giá bằng `fetch` có hạn giờ.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md` (đã duyệt 2026-12-12). Kế hoạch trước: `2026-12-12-phase-1a-0{1..5}-*.md`, `2026-12-13-phase-1a-0{6,7}-*.md`.

## Vị trí trong Phase 1b

| #     | Kế hoạch                                                 | Kết quả dùng được                                                                       |
| ----- | -------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **1** | **API công khai, kênh chat, tỷ giá, xin đánh giá** (này) | A3 trả dữ liệu cho A1; chủ tiệm cài kênh chat; nhân viên xin đánh giá khi trả xe        |
| 2     | Nền móng A1                                              | Next.js 6 thứ tiếng, sáng/tối không chớp, font, khung trang, nút chat nổi, image Docker |
| 3     | Các trang, SEO và Lighthouse                             | Trang chủ ảnh tĩnh, danh sách xe, chi tiết dòng xe, bảng giá, chính sách bảo mật, SEO   |

**Không có trong Phase 1b** (§6.10, Phase 2): 3D, theme dịp lễ, CMS, đánh giá Google trên web, bản đồ 2 km, đổi app chat theo từng ngôn ngữ trong A2.

## Global Constraints

Mọi ràng buộc chung của Phase 1a vẫn giữ (tiếng Việt cho tài liệu, code tiếng Anh; i18n và `code`; TS strict; không barrel; tách JSX/logic/style; CSS token; test cho mọi thay đổi; Conventional Commits, tiêu đề ≤ 100 ký tự và chữ đầu viết thường; giờ lưu UTC, hiển thị theo `Asia/Ho_Chi_Minh`; nhật ký trong cùng transaction; migration mở rộng trước; dữ liệu giả).

Thêm cho kế hoạch này, chép từ spec:

- **§6.4:** "Tính theo dòng xe, từ lịch của các xe trong dòng: đơn giữ, hợp đồng, bảo dưỡng." Ba trạng thái: "Còn xe hôm nay"; "Đang cho thuê, có lại từ <ngày>", lấy ngày trống sớm nhất; "Đang bảo dưỡng". "Web cập nhật trong vòng 1 phút sau khi nhân viên lưu đơn giữ, hợp đồng, trả xe hoặc bảo dưỡng."
- **§6.6.4:** "Hiện tối đa 2 app: WhatsApp luôn có, cộng một app theo ngôn ngữ của trang": en, fr → Messenger; ko → KakaoTalk; ja → LINE; zh → WeChat; vi → Zalo. "Chủ tiệm đổi được trong A2, và bật/tắt từng kênh, nhập số hoặc ID." "Tin nhắn soạn sẵn theo ngôn ngữ, có tên xe, ở các app cho phép. WeChat không cho, nên bấm WeChat sẽ mở một bảng có mã QR và ID."
- **§6.10 Phase 1b, A2:** "cài đặt kênh chat: số hoặc ID, bật/tắt từng kênh. App theo ngôn ngữ dùng bảng mặc định ở mục 6.6.4."
- **§6.6.5:** "Giá quy đổi: hiện giá VND kèm giá ước tính "≈" theo ngôn ngữ: ko KRW, ja JPY, zh CNY, fr EUR, en USD, vi không quy đổi. Tỷ giá cập nhật mỗi ngày." §7: nguồn tỷ giá "phải có chi phí gần bằng 0 ở quy mô này và tuân điều khoản của nhà cung cấp".
- **§6.3.3 mục 7:** "khi trả xe có nút mở WhatsApp với tin soạn sẵn xin khách đánh giá trên Google".
- **§6.8:** ảnh xe ở bucket công khai; ảnh giấy tờ không bao giờ lộ qua api công khai.
- **§6.9:** không viết cứng tên tiệm; tên, số điện thoại, địa chỉ sửa trong A2.

## Quyết định của kế hoạch này (đề xuất của Claude, spec không nói)

- **Route công khai** (A3, tiền tố `/api/v1/public/`):
  - đánh dấu `@Public()`, giới hạn 120 lượt mỗi phút mỗi IP, trả `Cache-Control: public, max-age=30`;
  - chỉ trả dữ liệu cho web: không có khách, hợp đồng, biển số, giá vốn hay người dùng.
  - `GET /public/site` → `publicSiteSchema`: tên tiệm, tên ngắn, điện thoại, địa chỉ, email, giờ mở cửa, quy tắc phí giao, các kênh chat **đang bật** (app, handle, theo thứ tự cố định), URL ảnh QR WeChat (nếu có), tỷ giá (`null` khi chưa có).
  - `GET /public/bike-models` → các dòng xe đang dùng và có ít nhất một xe đang dùng, mỗi dòng `publicBikeModelSchema`: `slug`, tên, loại, hạng bằng, thông số, 4 mức giá, tiền cọc, ảnh (URL công khai), trạng thái.
  - `GET /public/bike-models/:slug` → một dòng; không có thì `404`.
  - "Cập nhật trong 1 phút" (§6.4): A1 đọc lại mỗi 60 giây (ISR, kế hoạch 2), cộng `max-age=30` ở đây: dưới 1,5 phút trong trường hợp xấu nhất. Không cần webhook.
- **Trạng thái dòng xe** (`modelAvailability`, thuần, trong `packages/contracts/src/availability.ts`):
  - chỉ xét các xe đang dùng; xe `IN_MAINTENANCE` không cho thuê được;
  - mọi xe đang dùng đều bảo dưỡng → `MAINTENANCE`;
  - với mỗi xe còn lại, **lúc trống sớm nhất** = thời điểm đầu tiên ≥ bây giờ không nằm trong khoảng bận nào. Khoảng bận gồm các đoạn hợp đồng trên xe đó (trễ hạn thì bận tới bây giờ) và đơn giữ `HELD`, nửa mở `[từ, đến)`;
  - lúc trống sớm nhất của một xe nào đó trước 24:00 hôm nay (giờ tiệm) → `AVAILABLE_TODAY`; nếu không → `BACK_ON` kèm `availableFrom` = ngày (giờ tiệm) của lúc trống sớm nhất trong các xe.
- **Slug của dòng xe:**
  - cột `bike_models.slug`, duy nhất. Migration điền từ tên bằng `slugify` (bỏ dấu, chữ thường, ký tự khác chữ số thành `-`), trùng thì thêm `-2`, `-3`;
  - A2 tự điền slug từ tên khi tạo, cho sửa. Quy tắc: `^[a-z0-9]+(-[a-z0-9]+)*$`, tối đa 60 ký tự. Trùng thì `409 CONFLICT_SLUG_TAKEN`.
- **Kênh chat** (`packages/contracts/src/chat.ts`):
  - `CHAT_APPS = ['WHATSAPP', 'MESSENGER', 'KAKAOTALK', 'LINE', 'WECHAT', 'ZALO']`;
  - `DEFAULT_SECOND_APP` theo ngôn ngữ, đúng bảng §6.6.4;
  - cài đặt là mảng `{ app, handle, enabled }`, đủ 6 app.
  - **Handle theo app:**
    - WhatsApp và Zalo: số điện thoại dạng quốc tế, chỉ chữ số, 8–15 số;
    - Messenger: tên trang (`[A-Za-z0-9.]{5,50}`);
    - KakaoTalk: link `https://open.kakao.com/...`;
    - LINE: ID (`@` tùy chọn, `[A-Za-z0-9._-]{4,20}`);
    - WeChat: ID (`[A-Za-z][A-Za-z0-9_-]{5,19}`).
  - App bật thì handle phải hợp lệ (`422`, lỗi ở đúng dòng).
  - **Link** (`chatLink(app, handle, text)`):
    - WhatsApp: `https://wa.me/<số>?text=`;
    - Messenger: `https://m.me/<tên>?text=`;
    - KakaoTalk: link đã nhập;
    - LINE: `https://line.me/R/ti/p/<@id>`;
    - Zalo: `https://zalo.me/<số>`;
    - WeChat: `null` (A1 mở bảng QR).
  - **Điện thoại** không phải một app: A1 dùng `phone` của tiệm cho nút Gọi.
- **Mã QR WeChat:** ảnh thuộc chủ tiệm, đi qua hàng chờ ảnh có sẵn (loại chủ `SHOP`, loại ảnh `WECHAT_QR`), nằm ở **bucket công khai** như ảnh dòng xe. Chỉ chủ tiệm tải lên. A1 nhận URL công khai.
- **Link đánh giá Google:** trường `googleReviewUrl` trong cài đặt tiệm (`https://` hoặc rỗng). Rỗng thì không có nút xin đánh giá.
- **Tin xin đánh giá** (`packages/contracts/src/review-request.ts`):
  - `guestLocale(nationality)`:
    - KR → `ko`; JP → `ja`; CN, TW, HK, MO → `zh`;
    - FR, BE, LU, MC → `fr`; VN → `vi`;
    - còn lại, kể cả không rõ → `en`.
  - `reviewRequestText(locale, { name, shop, link })`: một câu cảm ơn, mời đánh giá và link, viết sẵn 6 thứ tiếng trong file đó. Đây là nội dung gửi khách, không phải chuỗi giao diện của A2.
  - **Nút ở A2:** trang hợp đồng **đã trả**, khi có link đánh giá và khách có số điện thoại, hiện "Xin đánh giá qua WhatsApp". Nút là link `https://wa.me/<số của khách>?text=…`, mở tab mới. Không ghi gì vào A3.
- **Tỷ giá:**
  - **Nguồn:** `https://open.er-api.com/v6/latest/VND` (ExchangeRate-API, bản mở: miễn phí, không cần key, cập nhật mỗi ngày, có VND). Điều khoản bắt buộc ghi nguồn: A1 hiện "Rates by Exchange Rate API" kèm link (kế hoạch 3).
  - **Đơn vị lấy:** USD, EUR, KRW, JPY, CNY. Lưu trong bảng `exchange_rates` (`currency` khóa chính, `per_vnd` decimal, `fetched_at`).
  - **Làm mới lười:** đọc `/public/site` thì trả số đang có ngay. Nếu số cũ hơn 24 giờ hoặc chưa có, A3 gọi nguồn ở nền, mỗi lúc một lần, hạn 5 giây. Lỗi thì giữ số cũ và ghi log cảnh báo.
  - Nguồn đặt bằng `EXCHANGE_RATES_URL`. Test dùng một `RatesSource` giả qua DI, không gọi mạng.
- **Màn hình A2:** "Kênh chat" là một mục trong trang Cài đặt (`ADM-SET05`, chỉ chủ tiệm). Mỗi app một dòng: công tắc, ô handle, gợi ý định dạng. Dòng WeChat có nút chụp hoặc tải mã QR. Cuối mục là ô link đánh giá Google.

## Review Focus

1. **Trạng thái dòng xe ở biên giờ** (Task 1, Task 4):
   - xe trả lúc 23:30 hôm nay → "Còn xe hôm nay";
   - xe trả 00:00 ngày mai → `BACK_ON` ngày mai;
   - hợp đồng trễ hạn → bận tới bây giờ, nên `AVAILABLE_TODAY` nếu không có gì sau đó;
   - đơn giữ đã hủy hay đã thành hợp đồng không làm bận;
   - một xe bảo dưỡng và một xe trống → `AVAILABLE_TODAY`;
   - đổi xe: chỉ đoạn của từng xe làm bận xe đó.
2. **Không lộ dữ liệu riêng qua route công khai** (Task 4): không có tên khách, biển số, id xe, ảnh giấy tờ; dòng xe ngừng dùng hay không còn xe đang dùng không xuất hiện; slug lạ trả `404`, không `500`.
3. **Handle sai định dạng** (Task 1, Task 3): số WhatsApp có `+`, dấu cách, gạch → được chuẩn hóa thành chỉ chữ số; app bật mà handle rỗng hay sai → `422` ở đúng dòng; app tắt thì handle rỗng vẫn lưu được.
4. **Nguồn tỷ giá hỏng** (Task 5): nguồn trả lỗi, JSON sai, chậm quá 5 giây → `/public/site` vẫn trả `200` với số cũ (hoặc `rates: null`), không treo, không gọi nguồn hai lần cùng lúc.
5. **Tin xin đánh giá đúng ngôn ngữ và an toàn trong URL** (Task 1, Task 7): tên khách có dấu, có `&` hay `#` → được mã hóa trong `text=`; quốc tịch không có trong bảng → tiếng Anh; số khách có `+84` → `wa.me/84…`.

## Cấu trúc file

```
packages/contracts/src/
  slug.ts (+ .test)              slugify, quy tắc slug
  availability.ts (+ .test)      modelAvailability
  chat.ts (+ .test)              CHAT_APPS, DEFAULT_SECOND_APP, schema kênh, chatLink, chuẩn hóa handle
  review-request.ts (+ .test)    guestLocale, reviewRequestText (6 thứ tiếng)
  public-site.ts                 publicSiteSchema, publicBikeModelSchema, ratesSchema
apps/api/prisma/migrations/
  …_bike_model_slug/  …_chat_and_review_settings/  …_exchange_rates/
apps/api/src/modules/
  public-site/                   controller, service (đọc tiệm, dòng xe, trạng thái)
  exchange-rates/                rates.service, rates-source (fetch), RATES_SOURCE token
apps/admin/src/features/settings/components/chat-settings/   mục Kênh chat
apps/admin/src/features/contracts/components/review-request/ nút xin đánh giá
docs/phases/phase-1b/            README, F1b.01, F1b.02
```

---

### Task 1: Quy tắc thuần và schema

**Files:**

- Create: `packages/contracts/src/{locales.ts, slug.ts, availability.ts, chat.ts, review-request.ts, public-site.ts}` và test của slug, availability, chat, review-request.
- Modify: `packages/contracts/package.json` (exports, nếu repo khai báo từng entry), `packages/contracts/tsup.config.ts` (entry).

**Interfaces:**

- `slugify(text: string): string`; `SLUG_MAX = 60`; `slugSchema`.
- `modelAvailability(input: { vehicles: { technicalStatus: TechnicalStatus; busy: { from: Date; until: Date }[] }[]; now: Date }): { status: 'AVAILABLE_TODAY' | 'BACK_ON' | 'MAINTENANCE'; availableFrom: string | null }`. Ngày theo `shopDateOf` và `shopDayStart` của `shop-time.ts`.
- `CHAT_APPS`, `ChatApp`, `DEFAULT_SECOND_APP: Record<SiteLocale, ChatApp>`, `chatChannelSchema`, `chatChannelsSchema` (đủ 6 app, mỗi app một lần), `normalizeHandle(app, raw): string`, `chatLink(app: ChatApp, handle: string, text?: string): string | null`.
- `locales.ts`: `SITE_LOCALES = ['en', 'ko', 'fr', 'zh', 'ja', 'vi'] as const` (dùng chung với A1), `SiteLocale`, `siteLocaleSchema`.
- `guestLocale(nationality: CountryCode | null): SiteLocale`, `reviewRequestText(locale: SiteLocale, values: { name: string; shop: string; link: string }): string`.
- `publicSiteSchema`, `publicBikeModelSchema`, `publicBikeModelListSchema`, `ratesSchema` (`{ base: 'VND', perVnd: Record<'USD'|'EUR'|'KRW'|'JPY'|'CNY', number>, fetchedAt }`).

- [ ] **Step 1: Viết test**:
  - **slug:**
    - "Honda Lead 125" → `honda-lead-125`;
    - "VinFast Evo Lite Neo" → `vinfast-evo-lite-neo`;
    - "Xe điện Đà Nẵng" → `xe-dien-da-nang`;
    - " --A " → `a`;
    - dài hơn 60 ký tự thì cắt, không để `-` ở cuối.
  - **availability (Review Focus 1):** đủ 6 tình huống ở Review Focus 1. Thêm: không có khoảng bận nào → `AVAILABLE_TODAY`; hai xe cùng bận tới thứ Sáu và thứ Bảy → `BACK_ON` thứ Sáu.
  - **chat:**
    - `normalizeHandle('WHATSAPP', '+84 91-234 5678')` → `84912345678`;
    - `chatLink('WHATSAPP', '84912345678', 'Xin chào & cảm ơn')` mã hóa `&` thành `%26`;
    - `chatLink('WECHAT', 'wxid_shop', 'x')` → `null`;
    - `chatLink('LINE', 'shopline', '')` → `https://line.me/R/ti/p/@shopline`;
    - schema từ chối KakaoTalk bật mà không phải link `open.kakao.com`;
    - schema nhận app tắt với handle rỗng;
    - `DEFAULT_SECOND_APP` đúng bảng §6.6.4.
  - **review request:**
    - `guestLocale('KR')` → `ko`, `guestLocale('TW')` → `zh`, `guestLocale(null)` → `en`, `guestLocale('DE')` → `en`;
    - mỗi thứ tiếng chứa tên, tên tiệm và link;
    - không còn `{` hay `}` chưa thay.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/contracts test`. Expected: FAIL (không tìm thấy module).
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `pnpm --filter @motorent/contracts lint && pnpm --filter @motorent/contracts test && pnpm --filter @motorent/contracts build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(contracts): model slugs, availability, chat channels, review request, public schemas`

---

### Task 2: A3 và A2 — Slug của dòng xe

**Files:**

- Create: migration `…_bike_model_slug`.
- Modify:
  - `apps/api/prisma/schema.prisma`, module fleet (create/update dòng xe), `packages/contracts/src/fleet.ts` (schema dòng xe có `slug`);
  - form dòng xe ở A2;
  - `vi.json`.
- Test: `apps/api/test/fleet.e2e-spec.ts`, test form dòng xe ở A2.

**Interfaces:**

- `BikeModel.slug String @unique`.
- **Migration:**
  1. thêm cột cho phép null;
  2. điền bằng SQL (`lower`, `translate` bỏ dấu tiếng Việt, `regexp_replace` ký tự khác chữ số thành `-`, rồi thêm hậu tố cho bản trùng qua `row_number()`);
  3. đặt `NOT NULL` và `UNIQUE`.
- `createBikeModelRequestSchema` và `updateBikeModelRequestSchema` có `slug`. A2 điền sẵn `slugify(tên)` khi tạo; người dùng sửa thì giữ.
- Trùng slug: `409 CONFLICT_SLUG_TAKEN`, lỗi ở trường `slug`.

- [ ] **Step 1: Viết test**:
  - e2e: **"gives each model a unique slug"**: tạo với slug `honda-lead` → `201`; tạo dòng thứ hai cùng slug → `409 CONFLICT_SLUG_TAKEN`; slug `Honda Lead` → `400`;
  - A2: **"fills the slug from the name and keeps one typed"**.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Migration theo cách của dự án (`migrate diff`, thêm SQL điền dữ liệu, `migrate deploy`, `generate`). Mọi chỗ tạo dòng xe trong test và Playwright (`addBike`) gửi slug.
- [ ] **Step 4: Chạy lại.** Lệnh: `pnpm --filter @motorent/contracts build && cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build && cd ../admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(fleet): a slug per bike model for the public site`

---

### Task 3: A3 — Kênh chat, link đánh giá, mã QR WeChat

**Files:**

- Create: migration `…_chat_and_review_settings`.
- Modify:
  - `apps/api/prisma/schema.prisma` (`ShopSettings.chatChannels Json?`, `googleReviewUrl String @default("")`; `PhotoOwnerType` thêm `SHOP`; `PhotoKind` thêm `WECHAT_QR`);
  - module settings, module photos (loại chủ `SHOP` vào bucket công khai, chỉ chủ tiệm), `packages/contracts/src/{settings.ts, photos.ts}`.
- Test: `apps/api/test/settings.e2e-spec.ts`, `apps/api/test/photos.e2e-spec.ts`.

**Interfaces:**

- `shopSettingsSchema` (trả qua `GET /settings`) có thêm `chatChannels: ChatChannel[]` (khi chưa lưu: 6 app tắt, handle rỗng) và `googleReviewUrl`.
- `PUT /settings` giữ nguyên thân cũ (không đổi `updateShopSettingsRequestSchema`, để tab A2 cũ vẫn lưu được).
- Route mới `PUT /settings/chat` (chỉ chủ tiệm), thân `updateChatSettingsRequestSchema = { chatChannels, googleReviewUrl }`. Handle được chuẩn hóa trước khi lưu. Nhật ký `SETTINGS_UPDATED` như cũ.
- Ảnh `SHOP/WECHAT_QR`:
  - `ownerId` cố định `shop`; mỗi lần chỉ giữ một ảnh, tải ảnh mới thì ẩn ảnh cũ;
  - bucket công khai, khóa `shop/wechat-qr/<id>.jpg`;
  - nhân viên nhận `403`.

- [ ] **Step 1: Viết test e2e:**
  - **"saves the chat channels, normalising numbers, and refuses a channel on without a valid handle"** (Review Focus 3);
  - **"keeps a Google review link, https only"**;
  - **"takes one WeChat QR from the owner into the public bucket; staff cannot"**.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại** (như Task 2, phần api và contracts). Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): chat channels, Google review link and the WeChat QR in shop settings`

---

### Task 4: A3 — Route công khai cho A1

**Files:**

- Create: `apps/api/src/modules/public-site/{public-site.module.ts, public-site.controller.ts, public-site.service.ts}`.
- Modify: `apps/api/src/app.module.ts`.
- Test: `apps/api/test/public-site.e2e-spec.ts`.

**Interfaces:**

- Như phần Quyết định.
- **Trạng thái:** đọc mọi xe đang dùng của các dòng đang dùng, các đoạn hợp đồng chưa kết thúc (`rentalSegments`, `contractBusyUntil`) và đơn giữ `HELD` có `returnAt` > bây giờ, rồi gọi `modelAvailability`. Một lần đọc cho cả danh sách, không truy vấn theo từng dòng xe.
- **Ảnh:** ảnh `BIKE_MODEL` chưa ẩn, URL từ `storage.publicUrl`, xếp theo lúc tải lên.
- `Cache-Control: public, max-age=30` trên cả 3 route. Throttle 120/phút.

- [ ] **Step 1: Viết test e2e** (không đăng nhập):
  - **"tells a model free today, one back on a later date, and one in maintenance"**: ba dòng xe, mỗi dòng một xe; một xe có hợp đồng tới thứ Sáu tuần sau, một xe bảo dưỡng.
  - **"lists only models in use with a bike in use, and nothing private"** (Review Focus 2): dòng ngừng dùng không có; JSON không chứa biển số, id xe, tên khách, `storageKey` của ảnh riêng tư.
  - **"answers 404 for an unknown slug"**.
  - **"shows only the chat channels switched on, with the WeChat QR"**.
  - **"sends a short public cache header"**.
- [ ] **Step 2: Chạy.** Expected: FAIL (404).
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): public routes for the site: shop, bike models with live availability`

---

### Task 5: A3 — Tỷ giá

**Files:**

- Create:
  - migration `…_exchange_rates`;
  - `apps/api/src/modules/exchange-rates/{exchange-rates.module.ts, exchange-rates.service.ts, rates-source.ts}`;
  - `apps/api/src/modules/exchange-rates/exchange-rates.service.spec.ts`.
- Modify: `apps/api/src/config/*` (`EXCHANGE_RATES_URL`, mặc định nguồn ở trên), `infra/env.*.example`, `public-site.service.ts`.
- Test: unit spec trên; một dòng trong `public-site.e2e-spec.ts` (tỷ giá có trong `/public/site`).

**Interfaces:**

- `RatesSource { fetchPerVnd(): Promise<Record<RateCurrency, number>> }`, token `RATES_SOURCE`. Bản thật dùng `fetch(url, { signal: AbortSignal.timeout(5000) })`, đọc `rates` của JSON bằng zod; sai thì ném lỗi.
- `ExchangeRatesService.current(): Promise<Rates | null>`: trả số đang lưu; nếu cũ hơn `RATES_MAX_AGE_MS = 24h` thì gọi `refresh()` ở nền (không `await`), một lần mỗi lúc (giữ một promise).
- `refresh()`: lỗi thì `logger.warn` và giữ số cũ.

- [ ] **Step 1: Viết test** (`Clock` và `RatesSource` giả):
  - **"returns the stored rates at once and refreshes them once when a day old"**;
  - **"keeps the old rates when the source fails or answers garbage"**;
  - **"starts one refresh when two reads find old rates"**;
  - **"answers null before the first rates arrive, then the rates"**.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** e2e cung cấp `RATES_SOURCE` giả trong `createTestApp` (hoặc biến môi trường trỏ về chỗ không có mạng mà vẫn qua, nếu cách đó đơn giản hơn; ghi Ruling).
- [ ] **Step 4: Chạy lại** (như Task 4). Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): daily exchange rates from a free source, refreshed lazily`

---

### Task 6: A2 — Mục "Kênh chat" trong Cài đặt

**Files:**

- Create: `apps/admin/src/features/settings/components/chat-settings/{chat-settings.tsx, use-chat-settings.ts, chat-settings.module.css, chat-settings.test.tsx}`.
- Modify: trang Cài đặt (thêm mục, chỉ chủ tiệm), `vi.json`.

**Interfaces:**

- Một form riêng (react-hook-form + zod như các form cài đặt khác), lưu bằng `PUT /settings/chat`.
- Mỗi app: `SwitchField` "Bật <app>", `TextField` handle với gợi ý định dạng, lỗi `422` hiện ở đúng ô.
- WeChat có thêm `PhotoButton` (`SHOP`, `WECHAT_QR`, `ownerId` `shop`) và ảnh QR hiện tại.
- Tên app không dịch (WhatsApp, Messenger, KakaoTalk, LINE, WeChat, Zalo), nhưng vẫn lấy từ i18n: `chat.apps.<APP>`.

- [ ] **Step 1: Viết test**:
  - **"saves the channels switched on with their handles"**;
  - **"shows the api's refusal at the channel's own field"**;
  - **"hides the section from staff"**.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): chat channel settings with the WeChat QR and the Google review link`

---

### Task 7: A2 — Nút xin đánh giá khi trả xe

**Files:**

- Create: `apps/admin/src/features/contracts/components/review-request/{review-request.tsx, use-review-request.ts, review-request.test.tsx}`.
- Modify: trang hợp đồng (hiện nút khi `RETURNED`), `vi.json`.

**Interfaces:**

- `useReviewRequest(contract)`: đọc cài đặt tiệm (query có sẵn) và trả `href: string | null`.
  - `href` là `null` khi chưa trả xe, khi `googleReviewUrl` rỗng, hoặc khi khách không có số.
  - Có thì `href` = `chatLink('WHATSAPP', normalizeHandle('WHATSAPP', khách.phone), reviewRequestText(guestLocale(khách.nationality), { name, shop: shortName || shopName, link }))`.
- Nút là `ButtonLink` mở tab mới (`target="_blank"`, `rel="noopener noreferrer"`), chữ `contracts.page.askReview`: "Xin đánh giá qua WhatsApp".

- [ ] **Step 1: Viết test**:
  - **"offers a WhatsApp review request in the guest's language once the bike is back"**: khách `KR`, phone `+82 10-1234-5678` → `href` bắt đầu bằng `https://wa.me/821012345678?text=`, và text giải mã ra câu tiếng Hàn có link;
  - **"offers nothing while the bike is out or without a review link"**.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại** (như Task 6). Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): ask for a Google review on WhatsApp when the bike is back`

---

### Task 8: Thử trên stack Docker và tài liệu

**Files:**

- Create:
  - `apps/admin/e2e/site-settings.spec.ts`;
  - `docs/phases/phase-1b/{README.md, F1b.01-api-cong-khai.md, F1b.02-kenh-chat-danh-gia.md}`.
- Modify: `docs/phases/README.md` (Phase 1b "Đang làm"), `apps/admin/e2e/support/rental.ts` (`addBike` gửi slug nếu form cần).

**Interfaces:** Consumes mọi task trước. Kiểm `C:` còn ít nhất 10 GB trống trước khi build stack.

- [ ] **Step 1: Viết test Playwright** **"the owner sets the chat channels; a returned rental offers a review request; the public api shows the bike"**:
  - chủ tiệm bật WhatsApp (số giả) và Zalo, nhập link đánh giá, lưu;
  - `page.request.get('/api/v1/public/site')` có 2 kênh;
  - lập và trả một hợp đồng (dùng hàm có sẵn);
  - trang hợp đồng có link "Xin đánh giá qua WhatsApp" bắt đầu bằng `https://wa.me/`;
  - `GET /api/v1/public/bike-models` có dòng xe vừa thêm, trạng thái `AVAILABLE_TODAY`.
- [ ] **Step 2: Build lại stack, migrate, chạy Playwright** (2 lượt). Expected: PASS trên Chromium và WebKit. Xong thì xóa image `<none>` của motorent.
- [ ] **Step 3: Tài liệu:**
  - `phase-1b/README.md`: mục tiêu, 3 kế hoạch, điều kiện ra mắt (§6.10);
  - F1b.01, F1b.02 trạng thái "Xong", có checklist;
  - `docs/phases/README.md`: 1b "Đang làm".
- [ ] **Step 4: Commit** — `test(admin): end-to-end chat settings and review request; track Phase 1b`
