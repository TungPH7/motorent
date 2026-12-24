# Phase 2, kế hoạch 6: Đo lường, banner cookie và Naver — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:**

- A1 gửi lượt xem trang và lượt chuyển đổi về GA4 và Google Ads. Một lượt chuyển đổi là một lần bấm nút chat hoặc nút gọi.
- Theo Google Consent Mode v2:
  - khách ở EEA, Anh và Thụy Sĩ mặc định bị từ chối, và thấy một banner nhỏ xin đồng ý;
  - khách ở nơi khác mặc định được đồng ý.
- Naver Search Advisor xác minh được web bằng thẻ meta.
- Chủ tiệm nhập mọi mã trong A2. Code lên VPS ở trạng thái tắt, và chỉ bật khi có mã.

**Architecture:**

- **A3:** lưu 5 mã cạnh cài đặt tiệm. `/public/site` trả các mã đó, vì chúng vốn công khai trong mã nguồn trang.
- **A1:**
  - một client component nhỏ tải `gtag.js` sau tương tác đầu tiên, hoặc sau 4 giây rảnh kể từ lúc trang tải xong, tùy cái nào tới trước. Nhờ vậy task của gtag không rơi vào lúc tải trang;
  - mặc định của Consent Mode theo vùng do Google xác định (tham số `region`);
  - banner hiện theo múi giờ của máy khách;
  - nút chat và nút gọi đẩy sự kiện vào `dataLayer`, để sự kiện không mất dù gtag chưa tải.

**Tech Stack:** như các kế hoạch trước. Không thêm thư viện: `gtag.js` tải từ Google, không gói vào bundle.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md`:

- §6.6.7: GA4 và Ads, chuyển đổi là lần bấm chat hoặc gọi, Consent Mode v2, banner không gây CLS và không che nút chat, TBT trong mốc §4.1, trang xem thử, A2 và địa chỉ tạm không gửi dữ liệu;
- §6.6.6: Naver Search Advisor ở Phase 2;
- §4.1: TBT mobile ≤ 120 ms (chủ tiệm nâng ngày 24/12/2026);
- §8 mục 9: chỉ khách ở EEA, Anh và Thụy Sĩ thấy banner.

**Quyết định của chủ tiệm (24/12/2026):** làm code trước, chủ tiệm nhập mã sau khi có tài khoản.

## Global Constraints

Mọi ràng buộc chung của các kế hoạch trước vẫn giữ:

- **Ngôn ngữ:** tài liệu tiếng Việt, code tiếng Anh. i18n ở cả ba app; api trả `code`.
- **Code:** TypeScript strict, không `any`, không `eslint-disable`, không barrel. Tách `thing.tsx` / `use-thing.ts` / `thing.module.css`. CSS thuần với token.
- **Xong là:** có test; qua lint, typecheck, test và build.
- **Commit:** Conventional Commits.
- **Repo và dữ liệu:** LF; migration chỉ mở rộng; nhật ký thao tác ghi trong cùng transaction.
- **Ổ C: dưới 5 GB trống:** không chạy e2e của api hay build ở máy; để CI chạy.
- **Hiệu năng (§4.1):** TBT mobile ≤ 120 ms và CLS 0 khi đã bật mã. Không gói gtag vào bundle; script của mình nhỏ.
- **Quyền riêng tư:**
  - chưa đồng ý thì không đặt cookie quảng cáo hay phân tích; Consent Mode tự xử lý việc này;
  - không gửi dữ liệu cá nhân (tên, số điện thoại, nội dung chat) vào sự kiện.

## Quyết định của kế hoạch này (đề xuất của Claude)

- **Mã lưu trong A2** (cột cho phép null ở `shop_settings`, kiểm định dạng):

  | Mã                               | Định dạng                   |
  | -------------------------------- | --------------------------- |
  | GA4 measurement ID               | `G-` + 4–16 chữ hoa hoặc số |
  | Google Ads ID                    | `AW-` + 6–14 số             |
  | Nhãn chuyển đổi Ads cho nút chat | 4–40 ký tự `[A-Za-z0-9_-]`  |
  | Nhãn chuyển đổi Ads cho nút gọi  | 4–40 ký tự `[A-Za-z0-9_-]`  |
  | Mã xác minh Naver                | 10–80 ký tự `[A-Za-z0-9_-]` |

  Để trống tức là tắt.

- **Khi nào A1 gửi dữ liệu:** chỉ khi đủ cả ba điều:
  - `SITE_INDEXING=true` (web chạy ở địa chỉ chính thức; địa chỉ tạm không gửi);
  - không ở chế độ xem thử (`draftMode`);
  - có ít nhất GA4 ID hoặc Ads ID.
- **Consent Mode v2:** hai lệnh `gtag('consent', 'default', …)` chạy trước mọi lệnh khác.
  - Lệnh 1: từ chối `ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage` cho `region: EEA_UK_CH` (32 mã: 27 nước EU, IS, LI, NO, GB, CH), kèm `wait_for_update: 500`.
  - Lệnh 2: đồng ý cả 4 cho nơi khác.
  - Google xác định vùng qua IP. Nhờ vậy, một khách châu Âu đang ở Việt Nam, máy để múi giờ Việt Nam, vẫn bị từ chối mặc định và không bị theo dõi.
- **Banner:** hiện khi múi giờ của máy (`Intl.DateTimeFormat().resolvedOptions().timeZone`) bắt đầu bằng `Europe/`, hoặc nằm trong `Atlantic/Reykjavik`, `Atlantic/Canary`, `Atlantic/Madeira`, `Atlantic/Azores`, `Arctic/Longyearbyen`, và khách chưa chọn.
  - Hai nút ngang nhau: "Đồng ý" và "Từ chối"; kèm link tới trang chính sách bảo mật.
  - Lựa chọn lưu trong `localStorage` dưới khóa `consent` (`granted` hoặc `denied`, kèm ngày). Chọn xong thì `gtag('consent', 'update', …)` với cả 4 mục.
  - Trên điện thoại banner nằm đáy màn hình nhưng không che nút chat; trên desktop là thẻ ở góc trái dưới.
  - Banner là lớp `position: fixed` nên không đổi bố cục.
  - Khách đổi ý được qua link "Cài đặt cookie" ở chân trang. Link này mở lại banner, và luôn hiện khi đo lường đang bật.
- **Tải gtag:** chèn `https://www.googletagmanager.com/gtag/js?id=<GA4 hoặc Ads ID>` khi có tương tác đầu tiên (`pointerdown`, `keydown`, `scroll`, `touchstart`), hoặc sau `load` cộng 4 giây (`requestIdleCallback`, `timeout` 4 000 ms), tùy cái nào tới trước.
  - Sau đó `gtag('config', GA4)` và `gtag('config', ADS)` cho mã nào có.
  - Lượt xem khi đổi trang trong app dùng "enhanced measurement" của GA4 (theo history), không tự gửi thêm.
  - **Đánh đổi:** khách rời trang trong 4 giây đầu mà không tương tác thì không được tính. Ghi điều này trong F2.08.
- **Sự kiện chuyển đổi:**
  - **Bấm nút chat** (dock và khối `chatButtons` trong bài): `gtag('event', 'generate_lead', { method: <app> })`.
  - **Bấm nút gọi:** như trên với `method: 'call'`.
  - **Có Ads ID:** thêm `gtag('event', 'conversion', { send_to: 'AW-…/<nhãn chat hoặc gọi>' })`.
  - **Gtag chưa tải:** `window.gtag` là một hàm stub đẩy vào `dataLayer`, được tạo ngay khi đo lường bật. Sự kiện không mất.
- **Naver:** `<meta name="naver-site-verification" content="…">` qua `metadata.verification.other` của layout, chỉ khi có mã. Gửi sitemap trên Naver Search Advisor là việc ngoài code.
- **CSP:** thêm các domain Google ghi trong tài liệu "Content Security Policy" của GA4 và Google Ads:
  - `script-src`: `https://*.googletagmanager.com`;
  - `img-src` và `connect-src`: `https://*.google-analytics.com`, `https://*.analytics.google.com`, `https://*.googletagmanager.com`, `https://*.g.doubleclick.net`, `https://*.google.com`;
  - `frame-src`: `https://td.doubleclick.net`.

  Thêm luôn, kể cả khi chưa có mã; đây chỉ là danh sách cho phép.

## Review Focus

1. **Trang xem thử, địa chỉ tạm, hay mã trống mà vẫn gửi dữ liệu:** không chèn script, không có `dataLayer`. Test ở Task 4.
2. **Khách EEA chưa chọn mà vẫn bị đặt cookie:** lệnh mặc định từ chối phải chạy trước `config`; thứ tự lệnh trong `dataLayer` được kiểm. Test ở Task 3 và Task 4.
3. **Bấm chat trước khi gtag tải:** sự kiện vẫn nằm trong `dataLayer`, đúng thứ tự, sau lệnh consent. Test ở Task 4.
4. **Banner che nút chat hay gây CLS** ở 320 px và desktop; banner bấm được bằng bàn phím và có nhãn. Test ở Task 3 và Task 7.
5. **TBT khi đã bật mã:** Lighthouse có mã thử vẫn ≤ 120 ms. Test ở Task 7.

## File structure

```
packages/contracts/src/
  measurement.ts (+ test): schema mã, EEA_UK_CH_REGIONS, CONSENT_BANNER_TIME_ZONES
  settings.ts / public-site.ts: measurement trong ShopSettings và PublicSite
apps/api/
  prisma: 5 cột; migration …_measurement_ids
  settings: PUT /settings/measurement; public-site: measurement
apps/admin/src/features/settings/components/measurement-page/* (+ use-measurement-page.ts)
apps/web/src/
  lib/measurement/{consent.ts, gtag.ts, load-gtag.ts} (+ test)
  features/measurement/components/{measurement.tsx, consent-banner/*}
  features/chat: gọi trackContact khi bấm
  app/[locale]/layout.tsx: <Measurement>, verification.other
  config/security-headers.ts; messages/*.json (consent.*, privacy.*)
docs/phases/phase-2/{README.md, F2.09-do-luong-naver.md}
```

---

### Task 1: Mã đo lường trong contracts và A3

**Files:**

- Create:
  - `packages/contracts/src/measurement.ts` (+ test);
  - migration `apps/api/prisma/migrations/20261225100000_measurement_ids/`.
- Modify:
  - `packages/contracts/src/{settings.ts hay nơi có shopSettingsSchema, public-site.ts, audit.ts}`;
  - `apps/api/prisma/schema.prisma`;
  - `apps/api/src/modules/settings/*`, module public-site;
  - fixture của A1/A2 tạo `PublicSite`/`ShopSettings`; `SAFE_SITE` của A1;
  - `apps/admin/src/i18n/messages/vi.json` (action nhật ký).
- Test: `apps/api/test/settings.e2e-spec.ts`, `apps/api/test/public-site.e2e-spec.ts`. Nếu ổ C: dưới 5 GB thì viết test nhưng để CI chạy.

**Interfaces:**

- **`measurement.ts`:**
  - `ga4IdSchema`, `adsIdSchema`, `adsLabelSchema`, `naverVerificationSchema`: theo bảng định dạng ở trên. Mỗi schema `.trim()`, chuỗi rỗng thành `null`, và có `params.key` riêng cho lỗi;
  - `measurementSettingsSchema = z.strictObject({ ga4Id, adsId, adsChatLabel, adsCallLabel, naverVerification })`, mỗi trường `… | null`;
  - `DEFAULT_MEASUREMENT_SETTINGS`: tất cả `null`;
  - `EEA_UK_CH_REGIONS`: 32 mã ISO 3166-1 alpha-2;
  - `CONSENT_BANNER_TIME_ZONE_PREFIX = 'Europe/'`, `CONSENT_BANNER_TIME_ZONES` (danh sách Atlantic/Arctic ở trên);
  - `needsConsentBanner(timeZone: string): boolean`.
- **`ShopSettings.measurement: MeasurementSettings`.**
- **`PublicSite.measurement`:** `{ ga4Id, adsId, adsChatLabel, adsCallLabel } | null` (`null` khi cả GA4 ID và Ads ID đều trống), và `naverVerification: string | null`.
- **`PUT /api/v1/settings/measurement`:** chỉ chủ tiệm; ghi trong một transaction, kèm nhật ký `SETTINGS_MEASUREMENT_UPDATED`.

- [ ] **Step 1: Viết test.**
  - **contracts:**
    - `G-AB12CD34` hợp lệ, `g-ab12` thì lỗi;
    - `AW-123456789` hợp lệ, `AW-12a` thì lỗi;
    - chuỗi rỗng thành `null`;
    - `needsConsentBanner('Europe/Berlin')` là true, `'Asia/Ho_Chi_Minh'` là false, `'Atlantic/Reykjavik'` là true;
    - `EEA_UK_CH_REGIONS` có đúng 32 mã, gồm `GB` và `CH`.
  - **e2e:**
    - `GET /settings` trả mặc định là các `null`;
    - lưu được; nhân viên nhận `403`; mã sai nhận `400` kèm ô lỗi;
    - `/public/site` trả `measurement: null` khi trống, và trả đủ các mã khi đã có.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Migration chỉ thêm 5 cột `TEXT` cho phép null.
- [ ] **Step 4: Chạy lại.** Lint, typecheck, test, build của contracts, api, admin, web. E2e của api chạy khi ổ C: đủ chỗ. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): measurement ids and naver verification in the shop settings`

---

### Task 2: A2 — màn hình "Đo lường và tìm kiếm"

**Files:**

- Create: `apps/admin/src/features/settings/components/measurement-page/{measurement-page.tsx, use-measurement-page.ts, measurement-page.module.css}` (+ test).
- Modify: `app-routes.tsx` (route `settings/measurement`, chủ tiệm), trang Cài đặt (thêm link), `lib/settings/*`, `vi.json`.

**Interfaces:**

- **Năm ô:**
  - "GA4 measurement ID";
  - "Google Ads ID";
  - "Nhãn chuyển đổi: bấm nút chat";
  - "Nhãn chuyển đổi: bấm nút gọi";
  - "Mã xác minh Naver".

  Mỗi ô có dòng gợi ý chỉ chỗ lấy mã. Ví dụ: "Trong GA4: Quản trị → Luồng dữ liệu → Mã đo lường (bắt đầu bằng G-)".

- **Hộp thông tin:** "Web chỉ gửi dữ liệu khi chạy ở địa chỉ chính thức. Trang xem thử và A2 không gửi."
- **Lưu và lỗi:** lưu cả 5 ô một lần; ô trống là tắt; lỗi định dạng hiện dưới ô, cả lúc nhập và từ api.

- [ ] **Step 1: Viết test (MSW).**
  - Lưu `G-AB12CD34`: body `PUT` có `ga4Id`, các ô khác là `null`.
  - Nhập `AW-12a`: lỗi dưới ô, không có request.
  - Nhân viên mở route: bị chặn.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** Lint, typecheck, test của admin; build nếu ổ C: đủ chỗ. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): the owner enters the measurement and naver ids`

---

### Task 3: A1 — Consent Mode và banner cookie

**Files:**

- Create:
  - `apps/web/src/lib/measurement/consent.ts` (+ test);
  - `apps/web/src/features/measurement/components/consent-banner/{consent-banner.tsx, use-consent-banner.ts, consent-banner.module.css}` (+ test).
- Modify: `apps/web/messages/{vi,en,ko,zh,ja,fr}.json` (nhóm `consent`), danh sách namespace phía client (`client-messages.ts`).

**Interfaces:**

- **`consent.ts`:**
  - `CONSENT_STORAGE_KEY = 'consent'`;
  - `readConsent(storage): 'granted' | 'denied' | null`, `writeConsent(storage, choice, now)`; dữ liệu hỏng thì coi như chưa chọn; storage bị chặn thì không ném lỗi;
  - `defaultConsentCommands(): GtagCommand[]`: hai lệnh `consent default` như mục Quyết định;
  - `updateConsentCommand(choice): GtagCommand`.
- **`ConsentBanner({ privacyHref })`:**
  - chỉ hiện khi `needsConsentBanner(timeZone)` và chưa chọn;
  - `role="region"` có `aria-label`;
  - hai nút ngang hàng, kèm link chính sách;
  - bấm một nút thì ghi lựa chọn, gọi `gtag` update và ẩn banner;
  - nhận sự kiện "mở lại" từ link "Cài đặt cookie" ở chân trang;
  - CSS bằng token; `position: fixed`; không che nút chat (đặt `inset-block-end` trên dock ở điện thoại, góc trái ở desktop).
- **Câu chữ (vi và en):**
  - tiêu đề "Cookie" / "Cookies";
  - nội dung "Chúng tôi dùng cookie của Google để đo lượt truy cập và hiệu quả quảng cáo. Bạn đồng ý không?" / "We use Google cookies to measure visits and ad performance. Do you agree?";
  - nút "Đồng ý" / "Accept" và "Từ chối" / "Decline";
  - link "Chính sách bảo mật" / "Privacy policy".

  ko, zh, ja, fr cùng ý, là bản nháp chờ người bản ngữ duyệt.

- [ ] **Step 1: Viết test.**
  - **`consent.ts`:**
    - thứ tự và nội dung hai lệnh mặc định: lệnh cho EEA có đủ 32 vùng và `wait_for_update`;
    - đọc và ghi được; JSON hỏng thì trả `null`; storage ném lỗi thì không ném ra ngoài.
  - **Banner:**
    - múi giờ `Europe/Paris` và chưa chọn: hiện;
    - `Asia/Seoul`: không hiện;
    - đã chọn: không hiện;
    - bấm "Từ chối": `gtag` nhận `consent update` với `denied`, `localStorage` có `denied`, banner ẩn;
    - bấm được bằng bàn phím (Tab rồi Enter).
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** `cd apps/web && pnpm lint && pnpm typecheck && pnpm test`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): consent mode defaults by region and a cookie banner for europe`

---

### Task 4: A1 — tải gtag, đếm lượt chuyển đổi

**Files:**

- Create:
  - `apps/web/src/lib/measurement/{gtag.ts, load-gtag.ts}` (+ test);
  - `apps/web/src/features/measurement/components/measurement.tsx` (+ test).
- Modify:
  - `apps/web/src/app/[locale]/layout.tsx`: đặt `<Measurement>` khi đủ điều kiện;
  - chat dock (`chat-button-link.tsx`, `chat-dock-view.tsx`: nút gọi) và khối `chatButtons` của bài: gọi `trackContact`;
  - `apps/web/src/config/security-headers.ts` (+ test);
  - link "Cài đặt cookie" ở chân trang.

**Interfaces:**

- **`gtag.ts`:**
  - `ensureGtagStub(win)`: tạo `win.dataLayer` và `win.gtag = function () { dataLayer.push(arguments) }`, đúng cách Google ghi;
  - `trackContact(method: ChatAppKey | 'call', config: { adsId, adsChatLabel, adsCallLabel } | null)`:
    - đẩy `generate_lead` với `method`;
    - nếu có Ads ID và nhãn phù hợp, đẩy thêm `conversion` với `send_to`;
    - không làm gì khi đo lường tắt (`config === null` hoặc không có stub).
- **`loadGtagWhenIdle(win, id, { idleTimeoutMs: 4000 })`:**
  - chèn script `async` khi có tương tác đầu tiên hoặc sau `load` cộng rảnh, tùy cái nào tới trước;
  - chèn đúng một lần;
  - gỡ các listener sau khi chèn.
- **`Measurement({ ids, privacyHref })`:** client component, render `ConsentBanner`. Khi mount, theo thứ tự:
  1. `ensureGtagStub`;
  2. hai lệnh `consent default`;
  3. nếu khách đã chọn trước đó, `consent update`;
  4. `gtag('js', new Date())`;
  5. `config` cho từng ID (GA4 kèm `send_page_view: true`);
  6. `loadGtagWhenIdle`.

  Không render gì khi `ids === null`.

- **Layout:** truyền `ids` chỉ khi `env.SITE_INDEXING`, không `draftMode().isEnabled`, và `site.measurement !== null`. Ngược lại không render `<Measurement>`.
- **CSP:** như mục Quyết định; test của `security-headers` kiểm các domain.

- [ ] **Step 1: Viết test.**
  - `loadGtagWhenIdle`: không chèn trước tương tác hay lúc hết giờ rảnh; chèn đúng một lần khi có `pointerdown`; chèn khi hết giờ rảnh (fake timers).
  - Thứ tự trong `dataLayer` sau khi mount: `consent default` ×2, rồi `js`, rồi `config`.
  - `trackContact('whatsapp', …)` khi gtag chưa tải: `dataLayer` có `generate_lead` với `method: 'whatsapp'` và `conversion` với `send_to: 'AW-123456789/chatLabel'`. Với `'call'` thì dùng nhãn gọi.
  - Layout:
    - `SITE_INDEXING=false`: không có `<Measurement>`;
    - `draftMode` bật: không có;
    - `measurement: null`: không có;
    - đủ điều kiện: có.
  - Bấm một nút chat trong dock gọi `trackContact` với đúng app.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** Lint, typecheck, test của web; build nếu ổ C: đủ chỗ. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): load gtag after the first interaction and count chat and call clicks`

---

### Task 5: A1 — thẻ xác minh Naver

**Files:**

- Modify: `apps/web/src/app/[locale]/layout.tsx` (`generateMetadata`) (+ test).

**Interfaces:**

- **Có `site.naverVerification`:** `metadata.verification.other['naver-site-verification']` là mã đó.
- **Không có:** không có thẻ.
- **Địa chỉ tạm (`SITE_INDEXING=false`):** vẫn có thẻ. Chủ tiệm có thể xác minh trước ngày ra mắt; trang vẫn có `noindex`.

- [ ] **Step 1: Viết test.** Có mã thì metadata có thẻ; không có mã thì không có.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** Lint, typecheck, test của web. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): naver site verification from the shop settings`

---

### Task 6: Trang chính sách bảo mật nói về đo lường

**Files:**

- Modify:
  - `apps/web/messages/*.json` (nhóm `privacy`): thêm mục "Đo lường và cookie";
  - `apps/web/src/features/site/components/privacy-page/*` (+ test);
  - hằng số `PRIVACY_UPDATED_ON`.

**Interfaces:**

- Mục mới nói:
  - web dùng Google Analytics 4 và Google Ads để đo lượt truy cập và hiệu quả quảng cáo;
  - khách ở EEA, Anh và Thụy Sĩ được hỏi trước;
  - dữ liệu gửi cho Google;
  - khách đổi ý qua "Cài đặt cookie";
  - web không gửi tên, số điện thoại hay nội dung chat.
- Viết đủ 6 thứ tiếng. Đây là bản nháp chờ luật sư và người bản ngữ duyệt.
- Cập nhật ngày sửa trang.

- [ ] **Step 1: Viết test.** Trang có tiêu đề mục mới ở `en` và `vi`; các thứ tiếng có đủ khóa (test có sẵn).
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Viết nội dung.**
- [ ] **Step 4: Chạy lại.** Lint, typecheck, test của web. Expected: PASS.
- [ ] **Step 5: Commit** — `docs(web): the privacy page explains measurement and cookies`

---

### Task 7: E2e, Lighthouse có mã thử, và tài liệu

**Files:**

- Modify:
  - `apps/web/e2e/*` (spec mới `measurement.spec.ts`);
  - `apps/admin/e2e/*`: lưu mã trong A2, rồi trả về như cũ;
  - bước Lighthouse trong CI (`.github/workflows/*` hoặc `apps/web/scripts/lighthouse.mjs`): trước khi đo, đặt mã thử `G-TEST1234` và `AW-123456789` qua api, rồi trả lại sau khi đo;
  - `docs/phases/phase-2/README.md`: hàng 6 "Đang làm", thêm F2.09, sửa hàng F2.08 trong bảng tính năng thành "Xong";
  - "Ngoài code":
    - tạo tài khoản GA4, Ads, Naver và nhập mã;
    - gửi sitemap lên Naver;
    - luật sư và người bản ngữ duyệt câu chữ cookie và chính sách.
- Create: `docs/phases/phase-2/F2.09-do-luong-naver.md`.

**Interfaces:**

- **E2e A1**, với stack có `SITE_INDEXING=true` (stack Lighthouse) hoặc spec tự bật đo lường qua api. Spec chặn request tới `googletagmanager.com` và trả một script giả, để không gửi gì ra ngoài.
  - Múi giờ `Europe/Berlin`: banner hiện. Bấm "Đồng ý": `dataLayer` có `consent update` với `granted`, tải lại trang không thấy banner.
  - Múi giờ `Asia/Ho_Chi_Minh`: không có banner.
  - Bấm nút WhatsApp: `dataLayer` có `generate_lead`.
  - Mã trống: trang không có request nào tới Google.
  - Banner không che nút chat ở 320 px: hai hộp không giao nhau.
- **Lighthouse:** với mã thử đã bật, cả 7 trang vẫn đạt mốc §4.1 (TBT mobile ≤ 120 ms).
- **F2.09:** route, màn hình, quy tắc, cách tải, đánh đổi 4 giây, checklist. Trạng thái "Xong" chỉ sau khi CI xanh.

- [ ] **Step 1: Viết test e2e và bước Lighthouse.**
- [ ] **Step 2: Chạy.** Ổ C: không đủ chỗ thì để CI chạy.
- [ ] **Step 3: Viết tài liệu.**
- [ ] **Step 4: Chạy lại.** `pnpm lint && pnpm typecheck && pnpm test` ở gốc. Expected: PASS.
- [ ] **Step 5: Commit** — `test(e2e): measurement stays off without ids and follows consent; docs for plan 6`
