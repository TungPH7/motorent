# Phase 1b, kế hoạch 2/3: Nền móng A1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng `apps/web` (A1) từ template SC1, gồm:

- 6 thứ tiếng có tiền tố trong đường dẫn;
- sáng/tối đúng màu từ khung hình đầu;
- font của thương hiệu;
- khung trang (thanh đầu, chân trang, trang chủ tạm);
- nút chat nổi theo §6.6.4;
- dữ liệu đọc từ API công khai của kế hoạch 1;
- image Docker, chạy trong stack và CI, vẫn đóng sau basic auth và `noindex`.

**Architecture:**

- **Nền:** Next.js 16 App Router chép từ SC1, bỏ phần demo. next-intl lo đường dẫn và chuỗi dịch; next-themes lo sáng/tối.
- **Render:** mọi trang render lúc có request. Dữ liệu A3 đọc ở server bằng `'use cache'`, đọc lại sau tối đa 45 giây, và giữ bản tốt gần nhất khi A3 lỗi.
- **Trình duyệt:** không gọi A3 bao giờ. JS phía client chỉ có nút chat, nút sáng/tối và hộp thoại WeChat.
- **Hạ tầng:** image `motorent-web` (Next standalone) chạy cạnh `api` và `admin`. Caddy của VPS chặn bằng basic auth cho tới khi đủ điều kiện ra mắt.

**Tech Stack:** Next.js, React 19, next-intl 4, next-themes, zod 4, `@t3-oss/env-nextjs`, CSS Modules và token, Vitest + Testing Library + MSW, Playwright (Chromium, WebKit, Firefox), `@axe-core/playwright`. Phiên bản lấy đúng theo SC1; phiên bản dùng chung với monorepo (zod, TypeScript) theo monorepo. Thêm `simple-icons` (CC0) cho biểu tượng app chat.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md`. Bản mẫu: `docs/superpowers/specs/2026-12-11-motorent-mockups/` (01 giao diện, 02 font, 04 nút chat, 05 sáng/tối). Kế hoạch trước: `2026-12-13-phase-1b-01-api-cong-khai.md`.

**Nguồn tham khảo (không phải spec):**

- SC1: `D:\Document\1Khoahoc\4LapTrinh\nextjs\00-tungph7-codebase1-ui-nextjs16`;
- web của private-car-v1, đã tóm tắt ở `.superpowers/notes/private-car-web-survey.md` (cách làm và các lỗi họ đã gặp).

## Vị trí trong Phase 1b

| #     | Kế hoạch                                       | Trạng thái |
| ----- | ---------------------------------------------- | ---------- |
| 1     | API công khai, kênh chat, tỷ giá, xin đánh giá | Xong       |
| **2** | **Nền móng A1** (này)                          | Đang làm   |
| 3     | Các trang, SEO và Lighthouse                   | Chưa làm   |

**Không có trong kế hoạch này** (kế hoạch 3):

- danh sách xe, trang dòng xe, bảng giá, chính sách bảo mật;
- canonical, hreflang, sitemap, JSON-LD, Open Graph;
- Lighthouse CI và đo độ mượt.

**Không có trong Phase 1b** (Phase 2): theme dịp lễ, 3D, CMS.

## Global Constraints

Mọi ràng buộc chung của các kế hoạch trước vẫn giữ: tiếng Việt cho tài liệu, code tiếng Anh; i18n; TS strict; không barrel; tách JSX/logic/style; CSS token; test cho mọi thay đổi; Conventional Commits (tiêu đề ≤ 100 ký tự, chữ đầu viết thường); dữ liệu giả; repo công khai.

Chép từ spec:

- **§4.2:** "6 thứ tiếng: en, ko, fr, zh, ja, vi. Đường dẫn dùng `zh`, còn thẻ `lang` và `hreflang` dùng `zh-Hans`." "Thêm ngôn ngữ mới chỉ là thêm dữ liệu và chuỗi dịch, không đổi lược đồ."
- **§6.6.2:**
  - "Mọi đường dẫn có tiền tố ngôn ngữ";
  - "`/` chuyển 308 tới `/en`, không đoán ngôn ngữ";
  - "Một danh sách ngôn ngữ duy nhất trong cấu hình, dùng chung cho route, sitemap, hreflang (có `x-default` là `/en`) và bộ chọn ngôn ngữ."
- **§6.6.4 (nút chat):**
  - "Các nút tròn xếp dọc ở góc phải dưới. Không có thanh ở đáy màn hình."
  - "Hiện tối đa 2 app: WhatsApp luôn có, cộng một app theo ngôn ngữ của trang."
  - "Nút "+" nằm trên 2 app. Bấm vào thì các app còn lại hiện ra kèm tên app, cùng nút Gọi điện. Nút "+" xoay thành ×, có `aria-expanded`."
  - "Tin nhắn soạn sẵn theo ngôn ngữ […] ở các app cho phép. WeChat không cho, nên bấm WeChat sẽ mở một bảng có mã QR và ID."
  - "Cuộn xuống thì ẩn, cuộn lên thì hiện. Không dùng thư viện: lắng nghe scroll ở chế độ passive, mỗi khung hình tính một lần bằng `requestAnimationFrame`; ngưỡng 8 px […]; chỉ đổi `transform` và `opacity`; ở gần đầu trang thì luôn hiện; khi ẩn thì đóng danh sách; khi khách bật giảm chuyển động thì chỉ mờ dần."
- **§6.6.5:**
  - **Màu:**
    - đỏ `#E11D2E` cho logo, nút và chữ nhấn ở chế độ sáng;
    - tối: nền `#111113`, bề mặt `#1D1D21`, chữ đỏ `#FF5A6A`; logo và nút vẫn `#E11D2E`.
  - **Font:** "Google Sans Flex: trục ROND cố định 100, độ đậm 400–900. Tự lưu file font trên web qua `next/font/local`, chỉ subset latin và vietnamese". "Chữ Hàn, Nhật, Trung dùng font sẵn có của máy, chọn theo `:lang()`."
  - **Sáng/tối:** "Lần đầu vào, trang theo cài đặt của máy khách. Nút mặt trăng/mặt trời trên thanh đầu trang để đổi, trình duyệt nhớ lựa chọn. Trang đúng màu ngay từ khung hình đầu, không chớp."
- **§6.6.6:** "Trình duyệt: Chrome, Safari, Edge, Firefox. Playwright test trên chromium, webkit và firefox."
- **§6.6.8:** "Đạt WCAG 2.2 AA".
- **§6.9:**
  - "không có chỗ nào viết cứng tên tiệm";
  - "logo nằm ở một thư mục tài sản thương hiệu duy nhất" (`packages/brand`);
  - "tên miền đặt trong biến môi trường".
- **§6.10, §6.2:** trước khi ra mắt, A1 nằm sau basic auth và có `noindex`.
- **§4.1:** các mốc Lighthouse sẽ được chặn ở kế hoạch 3. Kế hoạch này không được làm khó các mốc đó: không thêm thư viện client nặng, không tải font CJK, không gây CLS.
- **Ràng buộc từ kế hoạch 1** (ledger): A1 đọc lại dữ liệu sau tối đa 45 giây (§6.4: cập nhật trong vòng 1 phút). Máy chủ A1 chỉ là một IP với hạn mức 120 lượt/phút mỗi route, nên phải cache, và phục vụ bản tốt gần nhất khi A3 trả 429 hay 5xx.

## Quyết định của kế hoạch này (đề xuất của Claude)

- **Lấy từ SC1:**
  - Chép SC1 vào `apps/web`, rồi bỏ:
    - `.git`, `node_modules`, `.next`, `coverage`, `test-results`, `playwright-report`;
    - các file `.env*` (chỉ giữ `.env.example`), `.husky`, `.github`, `study-guide-impl`, `frontend-technical`, `docs`;
    - các file của root: `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.commitlintrc.json`, `.lintstagedrc.json`, `.nvmrc`, `.editorconfig`.
  - Bỏ các feature và route demo: `auth`, `product`, `caching-demo`, `error-demo`; các route `account`, `login`, `forbidden`, `products`, `caching`, `error-demo`, `api/auth`, `api/products`, `api/e2e`, `api/revalidate`.
  - Bỏ thư viện không còn dùng: Redux, TanStack Query, nuqs, jose, react-hook-form. Một thư viện chỉ bị bỏ khi `pnpm -F @motorent/web build` và test vẫn qua.
  - Tên package: `@motorent/web`. Phụ thuộc thêm `@motorent/contracts`, `@motorent/brand` (`workspace:*`).
- **Danh sách ngôn ngữ duy nhất:** `SITE_LOCALES` của `@motorent/contracts/locales`. `apps/web/src/config/i18n.ts` thêm `localeSettings: Record<SiteLocale, { languageTag; ogLocale; nativeName }>`, trong đó `zh` là `{ 'zh-Hans', 'zh_CN', '简体中文' }`.
- **Đường dẫn** (`src/proxy.ts`, tên của Next 16):
  - `/` → 308 `/en`, giữ query;
  - đoạn đầu không phải ngôn ngữ → rewrite sang `/en/<path>` để ra 404 tiếng Anh thật;
  - còn lại qua middleware của next-intl, với `localeDetection: false`, `localeCookie: false`, `alternateLinks: false`.
  - Layout gốc là `app/[locale]/layout.tsx`; `app/[locale]/[...rest]/page.tsx` gọi `notFound()`.
  - Bộ chọn ngôn ngữ dùng thẻ `<a hrefLang lang>` để tải lại cả trang: private-car-v1 thấy `router.replace` làm mất `data-mode`.
- **Chuỗi dịch:**
  - `apps/web/messages/{en,ko,fr,zh,ja,vi}.json`; `global.d.ts` import `en.json` ở đầu file.
  - Test đối chiếu: cùng bộ khóa; không chuỗi rỗng; NFC; mọi khóa format được; bản khác `en` phải khác chuỗi tiếng Anh, trừ các khóa trong danh sách miễn (tên app chat). Claude viết bản dịch cho 5 thứ tiếng; chủ tiệm có thể nhờ người bản xứ rà sau.
- **Dữ liệu từ A3** (`src/lib/api/*`, `server-only`):
  - `getSite(): Promise<PublicSite>` và `getBikeModels(): Promise<PublicBikeModel[]>` gọi `${API_URL}/api/v1/public/...`, parse bằng schema của contracts, `AbortSignal.timeout(2000)`.
  - Cache: `'use cache'`, `cacheTag('site' | 'bike-models')`, `cacheLife({ revalidate: 45, expire: 300 })`.
  - Khi lỗi (mạng, 429, 5xx, schema sai): trả bản tốt gần nhất trong bộ nhớ của process. Chưa có bản nào thì trả giá trị an toàn: tiệm không tên, không kênh chat, danh sách xe rỗng. Lỗi được cache `cacheLife({ revalidate: 30, expire: 30 })`, rồi `logger.warn`.
  - Trang không bao giờ ra 500 vì A3.
- **Biến môi trường** (`src/config/env/server.ts`, `createEnv`; không có `NEXT_PUBLIC_*`, một image cho mọi môi trường):

  | Biến            | Quy tắc                                                          |
  | --------------- | ---------------------------------------------------------------- |
  | `API_URL`       | URL, ví dụ `http://motorent-api:3000`                            |
  | `SITE_URL`      | URL `https?`, chỉ giữ origin, ví dụ `https://motorent.t2g.io.vn` |
  | `SITE_INDEXING` | chỉ `"true"` mới cho Google lập chỉ mục                          |

  `instrumentation.ts` gọi `process.exit(1)` khi biến sai: server standalone không đọc `next.config.ts`.

- **Tên tiệm:** lấy `shortName || shopName` từ `getSite()`; chưa có thì dùng tên hiển thị trung tính trong chuỗi dịch (`site.fallbackName`, ví dụ "Motorbike rental"). Logo là `@motorent/brand/logo/logo-mark.svg`, chép thành `app/icon.svg` lúc build bằng script `prebuild`, không chép tay vào repo.
- **Sáng/tối:**
  - next-themes `attribute="data-mode"`, `storageKey="theme"`, `defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange`.
  - `suppressHydrationWarning` trên `<html>` và `<body>`.
  - Thêm `ThemeFirstFrame`: script `applyStoredTheme` chèn vào `<head>` bằng `useServerInsertedHTML`, cho trang 404 mà next-themes không có script.
  - Nút trên thanh đầu đổi giữa sáng và tối. Biểu tượng đổi bằng CSS (`:root[data-mode='dark']`), nên khung hình đầu đã đúng.
- **Token** (`src/styles/tokens.css`, `@layer reset, tokens, base, components, utilities`):

  | Token                | Sáng      | Tối       |
  | -------------------- | --------- | --------- |
  | `--color-brand`      | `#E11D2E` | `#E11D2E` |
  | `--color-brand-text` | `#E11D2E` | `#FF5A6A` |
  | `--color-bg`         | `#FFFFFF` | `#111113` |
  | `--color-surface`    | `#F4F4F5` | `#1D1D21` |
  | `--color-ink`        | `#18181B` | `#F4F4F5` |
  | `--color-muted`      | `#6B6B73` | `#A1A1AA` |
  | `--color-line`       | `#E4E4E7` | `#2B2B31` |
  | `--color-on-brand`   | `#FFFFFF` | `#FFFFFF` |

  Màu của từng app chat lấy theo bản mẫu 04 (`#25D366` WhatsApp, `#0068FF` Zalo…), mỗi màu một token. Cỡ, khoảng cách, bo góc và thời lượng đều là token. Test `css-values.test.ts` như A2.

- **Font:**
  - Gọi `next/font/local` hai lần trên hai file woff2 của `packages/brand`:
    - latin: `preload: true`;
    - vietnamese: `preload: false`, có `declarations: [{ prop: 'unicode-range', value: … }]` lấy từ `google-sans-flex.css`.
  - Cả hai: `weight: '400 900'`, `display: 'swap'`, `adjustFontFallback: 'Arial'`.
  - Stack `--font-sans: var(--font-gsf-latin), var(--font-gsf-vi), …`. Ký tự tiếng Việt không có trong file latin sẽ lấy từ file thứ hai.
  - Chữ Hàn, Nhật, Trung theo `:lang()` như private-car-v1 (Apple SD Gothic Neo / Malgun Gothic…). `ko` thêm `word-break: keep-all`; `ja` và `zh` thêm `line-break: strict`.
  - Không tải font CJK.
- **Nút chat nổi** (`src/features/chat/`, client component nhỏ):
  - **Thứ tự** (`src/lib/chat/chat-buttons.ts`, thuần):
    - `mainApps(locale, enabled)` gồm WhatsApp (nếu bật), rồi `DEFAULT_SECOND_APP[locale]` (nếu bật). Thiếu app nào thì lấy app bật kế tiếp theo `CHAT_ORDER = ['WHATSAPP','ZALO','KAKAOTALK','LINE','WECHAT','MESSENGER']` (thứ tự của bản mẫu), tối đa 2.
    - `moreApps` là các app bật còn lại, theo `CHAT_ORDER`.
    - Nút "+" chỉ hiện khi `moreApps` không rỗng hoặc tiệm có số điện thoại (nút Gọi điện nằm trong danh sách "+").
    - Không có app nào bật và không có số: không hiện gì.
  - **Link:** `chatLink(app, handle, text)` của contracts, với `text` là chuỗi `chat.prefill` theo ngôn ngữ.
    - LINE: chuyển sang `https://line.me/R/oaMessage/@<id>/?<text>` (theo tài liệu LINE URL scheme) khi có text. Sửa `chatLink` ở Task 1, kèm test.
    - Gọi điện: `tel:` với số của tiệm, chỉ giữ chữ số và `+`.
    - Link mở tab mới, `rel="noopener noreferrer"`; `tel:` thì không.
  - **WeChat:** nút mở `<dialog>` có mã QR (`wechatQrUrl`, có thì hiện) và WeChat ID; đóng bằng nút × và Esc.
  - **Ẩn khi cuộn** (`use-hide-on-scroll.ts`): listener passive; một `requestAnimationFrame` mỗi khung; `SCROLL_THRESHOLD_PX = 8`; `TOP_ZONE_PX = 40`. Ẩn bằng `transform` và `opacity`; ẩn thì đóng danh sách. Giảm chuyển động thì chỉ đổi `opacity`. Ẩn thì thêm `inert`, để không tab vào nút đang ẩn.
  - **Truy cập:**
    - mỗi nút có `aria-label` là tên app;
    - nút "+" có `aria-expanded` và `aria-controls`, nhãn "Thêm cách liên hệ" / "Đóng";
    - Esc đóng danh sách và trả focus về "+";
    - vùng bấm 48 px, nút "+" 36 px kèm vùng đệm đủ 44 px (WCAG 2.5.8 cần tối thiểu 24 px).
  - **Biểu tượng:** path SVG từ `simple-icons` (CC0), render ở server rồi truyền xuống dưới dạng prop. Nút Gọi điện dùng biểu tượng tự vẽ.
- **Khung trang:**
  - **Thanh đầu:** logo và tên tiệm (link về trang chủ của ngôn ngữ đó), bộ chọn ngôn ngữ (`<details>`, không cần JS), nút sáng/tối.
  - **Chân trang:** địa chỉ, điện thoại, giờ mở cửa (format theo ngôn ngữ bằng `Intl`, ngày theo thứ tự của `WEEKDAYS`), bộ chọn ngôn ngữ, năm và tên tiệm.
  - **Trang chủ tạm:** H1 và một câu từ chuỗi dịch, cộng thông tin liên hệ. Kế hoạch 3 thay bằng trang thật.
  - **Trang 404:** có `lang` đúng, sáng/tối đúng, kèm link về trang chủ.
- **SEO tối thiểu** (phần còn lại ở kế hoạch 3):
  - `metadataBase = SITE_URL`;
  - `title.template` theo tên tiệm;
  - `robots: { index: false, follow: false }` khi `SITE_INDEXING !== 'true'`;
  - `app/robots.ts` trả `Disallow: /` khi không lập chỉ mục.
- **Bảo mật** (`next.config.ts` `headers()`):
  - CSP tĩnh, không nonce: `script-src 'self' 'unsafe-inline'` (script chống chớp của next-themes cần), `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: <S3 công khai>`, `connect-src 'self'`, `frame-ancestors 'none'`;
  - `upgrade-insecure-requests` chỉ ở production: private-car-v1 thấy WebKit hỏng trên `http://localhost`;
  - HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
  - Origin của ảnh S3 lấy từ biến `PHOTO_ORIGINS`, như A2.
- **Docker và hạ tầng:**
  - `apps/web/Dockerfile`: dựng như `apps/admin` và private-car-v1, `output: 'standalone'`, `USER node`, `CMD node apps/web/server.js`, healthcheck `GET /en`.
  - Compose: service `web` với `API_URL=http://motorent-api:3000`, `SITE_URL`, `SITE_INDEXING`, alias `motorent-web`, `mem_limit: 256m`. `compose.local.yaml` mở `127.0.0.1:3000`.
  - Caddy: site `motorent.t2g.io.vn` có `basic_auth`, `X-Robots-Tag "noindex, nofollow"` và `reverse_proxy motorent-web:3000`.
  - Deploy: `deploy.sh` kéo và chạy `web` cùng `api admin`. `smoke.sh` kiểm `GET /en` trả 200 và chứa `lang="en"`.
  - CI: job images build `web`; job stack e2e chạy Playwright của `apps/web`; `deploy.yml` đẩy image `web`.

## Review Focus

1. **Khung hình đầu ở chế độ tối** (Task 4, Task 8): máy để tối, hoặc khách đã chọn tối, thì trang tối ngay từ khung đầu, kể cả trang 404 và sau khi đổi ngôn ngữ. Không có khung trắng nào.
2. **A3 chậm, lỗi hoặc 429 lúc render** (Task 3): trang vẫn 200 với bản tốt gần nhất, hoặc giá trị an toàn khi chưa có bản nào. Không có 500, không treo quá 2 giây. Không có kênh chat thì không hiện nút chat.
3. **Đường dẫn lạ** (Task 2):
   - `/` giữ query khi chuyển (`?utm_source=x`);
   - `/de`, `/de/x`, `/EN`, `/en/khong-co` đều ra 404 có `lang` đúng;
   - `/zh` có `lang="zh-Hans"`.
4. **Nút chat ở các tổ hợp cài đặt** (Task 6):
   - app thứ hai đang tắt;
   - chỉ bật WhatsApp, không có số tiệm (không có nút "+");
   - WeChat không có mã QR;
   - tay rung dưới 8 px;
   - giảm chuyển động;
   - bàn phím: Tab, Enter, Esc, focus;
   - danh sách tự đóng khi nút ẩn.
5. **Chữ Việt và chữ CJK** (Task 4): chữ có dấu lấy đúng font tiếng Việt, tải file vietnamese chỉ khi cần; trang `ko`, `ja`, `zh` dùng font của máy theo `:lang()`, không tải thêm font.

## Cấu trúc file

```
apps/web/                         từ SC1
  messages/{en,ko,fr,zh,ja,vi}.json
  src/proxy.ts  src/instrumentation.ts
  src/app/[locale]/{layout,page,not-found}.tsx  src/app/[locale]/[...rest]/page.tsx
  src/app/robots.ts  src/app/global-error.tsx
  src/config/{i18n.ts, theme.ts, fonts.ts, env/*}
  src/i18n/{routing,request,navigation}.ts  src/i18n/messages.test.ts
  src/lib/api/{public-api.ts, get-site.ts, get-bike-models.ts} (+ test)
  src/lib/chat/chat-buttons.ts (+ test)
  src/components/layout/{site-header,site-footer,language-picker,theme-toggle}/…
  src/components/theme/{theme-provider,theme-first-frame,theme-script}.tsx|ts
  src/features/chat/components/{chat-dock,wechat-dialog}/…  src/features/chat/model/use-hide-on-scroll.ts
  src/styles/{tokens.css, base.css, css-values.test.ts}
  e2e/*.spec.ts  playwright.config.ts  Dockerfile
infra/compose.yaml  infra/compose.local.yaml  infra/caddy/motorent.caddy.example
infra/scripts/{deploy.sh, smoke.sh}  infra/scripts/tests/*  .github/workflows/{ci.yml, deploy.yml}
docs/phases/phase-1b/F1b.03-nen-mong-a1.md  docs/runbook/vps-setup.md
```

---

### Task 1: `apps/web` từ SC1, bỏ phần demo; LINE có tin soạn sẵn

**Files:**

- Create: `apps/web/` (chép SC1 theo phần Quyết định).
- Modify: `pnpm-workspace.yaml` (nếu cần `allowBuilds` cho `sharp` hoặc `@parcel/watcher`), `pnpm-lock.yaml`, `packages/contracts/src/chat.ts` và `chat.test.ts`.

**Interfaces:**

- `@motorent/web` có các script `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `e2e`. Root `pnpm lint/typecheck/test/build` tự chạy vì dùng `-r --if-present`.
- `chatLink('LINE', id, text)`: có text thì trả `https://line.me/R/oaMessage/@<id>/?<encoded text>`, không có thì như cũ.

- [ ] **Step 1: Viết test**:
  - contracts: **"opens a LINE official account with the message ready"**;
  - web: một smoke test `src/app/[locale]/page.test.tsx` render trang chủ tạm, có heading cấp 1.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Chép SC1 rồi bỏ demo. Sửa `tsconfig` cho khớp monorepo, giữ alias `~`. Dùng chung cấu hình eslint và prettier của SC1. Xóa mọi chỗ còn tham chiếu tới demo.
- [ ] **Step 4: Chạy lại.** Lệnh: `pnpm install && pnpm --filter @motorent/contracts test && pnpm --filter @motorent/contracts build && pnpm --filter @motorent/web lint && pnpm --filter @motorent/web typecheck && pnpm --filter @motorent/web test && pnpm --filter @motorent/web build`. Expected: PASS, không cảnh báo.
- [ ] **Step 5: Commit** — `feat(web): public site app from the SC1 template, demos removed`

---

### Task 2: 6 thứ tiếng và đường dẫn

**Files:** `src/config/i18n.ts`, `src/i18n/{routing,request,navigation}.ts`, `src/proxy.ts`, `src/app/[locale]/layout.tsx`, `src/app/[locale]/[...rest]/page.tsx`, `src/app/[locale]/not-found.tsx`, `src/app/global-error.tsx`, `messages/*.json`, `global.d.ts`.

**Interfaces:**

- `localeSettings`, `isSiteLocale(value): value is SiteLocale` (dùng `siteLocaleSchema`).
- Chuỗi dịch có các nhóm `site`, `nav`, `theme`, `language`, `chat`, `footer`, `home`, `notFound`, `error`.

- [ ] **Step 1: Viết test**:
  - `proxy.test.ts`:
    - **"redirects / to /en with 308, keeping the query"**;
    - **"rewrites an unknown first segment to an English 404"**;
    - **"lets /zh/… through"**.
  - `messages.test.ts`: **"every locale has the same keys, all filled, NFC, formatting, translated"**.
  - `layout.test.tsx`: **"writes lang zh-Hans for zh"**.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Viết đủ 6 file chuỗi dịch.
- [ ] **Step 4: Chạy lại** (lint, typecheck, test, build của web). Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): six languages with prefixed paths, / to /en, English 404 for unknown paths`

---

### Task 3: Dữ liệu từ A3, biến môi trường

**Files:** `src/config/env/*`, `src/instrumentation.ts`, `src/lib/api/{public-api.ts, get-site.ts, get-bike-models.ts}` và test, `.env.example`, `src/testing/msw/*`.

**Interfaces:**

- `getSite(): Promise<PublicSite>`, `getBikeModels(): Promise<PublicBikeModel[]>`.
- `SAFE_SITE: PublicSite` (không tên, không kênh, `rates: null`), `REFRESH_SECONDS = 45`, `API_TIMEOUT_MS = 2000`.

- [ ] **Step 1: Viết test** (MSW, gọi thẳng hàm fetch bên trong `'use cache'`):
  - **"reads the site and the bike models through the contracts' schemas"**;
  - **"keeps the last good answer when the api fails, answers 429, or sends a bad body"**;
  - **"falls back to a safe site before any good answer"**;
  - **"gives up after two seconds"** (dùng fake timer);
  - env: **"refuses a missing API_URL and indexes only when SITE_INDEXING is true"**.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Tách phần gọi và parse (`fetchPublic(path, schema)`, test được) khỏi lớp cache `'use cache'`.
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): read the public api on the server, cached 45 s, last good answer on failure`

---

### Task 4: Token, font, sáng/tối không chớp

**Files:** `src/styles/{tokens.css, base.css, css-values.test.ts}`, `src/config/{fonts.ts, theme.ts}`, `src/components/theme/*`, `src/components/layout/theme-toggle/*`.

**Interfaces:** `THEME_ATTRIBUTE='data-mode'`, `THEME_STORAGE_KEY='theme'`; `ThemeToggle` (client, `aria-label` theo chế độ, chỉ sau hydrate).

- [ ] **Step 1: Viết test**:
  - `css-values.test.ts` (như A2);
  - `theme-script.test.ts`: **"applies the stored choice, else the device's, before paint"** (chạy `applyStoredTheme` với `localStorage` và `matchMedia` giả);
  - `theme-toggle.test.tsx`: **"switches between light and dark and says which"**;
  - `fonts.test.ts`: **"preloads only the latin face and limits the Vietnamese one to its range"** (kiểm cấu hình của `localFont`).
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Màu theo bảng token. Font theo phần Quyết định. `:lang()` như private-car-v1.
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): brand tokens, self-hosted font, light and dark from the first frame`

---

### Task 5: Khung trang

**Files:** `src/components/layout/{site-header, site-footer, language-picker}/*`, `src/app/[locale]/{layout,page,not-found}.tsx`, `src/app/robots.ts`, `src/lib/seo/site-metadata.ts`, `src/lib/format/opening-hours.ts` (+ test).

**Interfaces:** `formatOpeningHours(hours: OpeningHours, locale): { day: string; text: string }[]` (dùng `Intl`; ngày đóng cửa ghi chữ "Closed" lấy từ chuỗi dịch).

- [ ] **Step 1: Viết test**:
  - **"names the shop from the api, never a hard-coded name"**: tên từ `getSite()`; không có thì `site.fallbackName`.
  - **"lists the six languages as plain links to the same page"**: `hrefLang` dùng `languageTag`.
  - **"shows the opening hours in the page's language, closed days in words"**.
  - **"keeps search engines out until SITE_INDEXING is true"**: metadata `robots` và `robots.ts`.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Màn hình 375 px và 1440 px. Thanh đầu không che nội dung (sticky, không fixed chồng lên).
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): header, footer and a placeholder home with the shop's details`

---

### Task 6: Nút chat nổi

**Files:** `src/lib/chat/chat-buttons.ts` (+ test), `src/features/chat/components/{chat-dock, wechat-dialog}/*`, `src/features/chat/model/use-hide-on-scroll.ts` (+ test), `package.json` (`simple-icons`).

**Interfaces:**

- `chatButtons(locale, site): { main: ChatButton[]; more: ChatButton[]; call: string | null; wechat: { id: string; qrUrl: string | null } | null }`.
- `ChatButton = { app; label; href: string | null }`; `href` là null cho WeChat.

- [ ] **Step 1: Viết test**:
  - `chat-buttons.test.ts` (Review Focus 4):
    - **"shows WhatsApp and the language's app"**, cho cả 6 thứ tiếng;
    - **"fills in the next app switched on when the language's app is off"**;
    - **"has no plus without other apps or a phone"**;
    - **"hides everything with nothing switched on and no phone"**.
  - `use-hide-on-scroll.test.ts`:
    - **"hides on a scroll down past 8 px and shows on a scroll up"**;
    - **"ignores a jitter under 8 px"**;
    - **"always shows near the top"**;
    - **"reads the scroll once per frame"**.
  - `chat-dock.test.tsx`:
    - **"opens and closes the list, with aria-expanded, and Esc returns focus to plus"**;
    - **"closes the list when the dock hides, and makes it inert"**;
    - **"opens the WeChat sheet with the id, and the QR when there is one"**;
    - **"puts the ready message of the page's language in each link"**.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
  - Dock đặt trong layout, nhận dữ liệu từ `getSite()` qua props.
  - CSS: `position: fixed`, `inset-inline-end` và `bottom` có `env(safe-area-inset-bottom)`.
  - Chuyển động dùng token; dùng `prefers-reduced-motion`.
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): floating chat buttons, WhatsApp plus the language's app, hidden while scrolling down`

---

### Task 7: Docker, stack, Caddy, deploy, CI

**Files:** `apps/web/Dockerfile`, `next.config.ts` (output standalone, headers), `infra/compose.yaml`, `infra/compose.local.yaml`, `infra/caddy/motorent.caddy.example`, `infra/scripts/{deploy.sh, smoke.sh}`, `infra/scripts/tests/*`, `infra/env.*.example`, `.github/workflows/{ci.yml, deploy.yml}`.

**Interfaces:** image `${IMAGE_REGISTRY}/motorent-web:${IMAGE_TAG}`; service `web`, alias `motorent-web`, cổng 3000.

- [ ] **Step 1: Viết test**:
  - `deploy.test.sh`: **"pulls and starts web with api and admin, and rolls web back too"**.
  - `compose.test.sh`: **"web has logging, a memory limit, a healthcheck and the api url"**.
  - `smoke.sh`: thêm kiểm `http://motorent-web:3000/en` trả 200 và chứa `lang="en"`.
  - `security-headers.test.ts`: **"sends the CSP, frame-ancestors none, and upgrade-insecure-requests only in production"**.
- [ ] **Step 2: Chạy** test shell (WSL) và vitest. Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Trước khi build stack, kiểm `C:` còn ít nhất 10 GB trống.
- [ ] **Step 4: Chạy lại:** test shell, shellcheck (Docker), vitest, rồi build stack (`--profile tools build`, `run --rm migrate`, `up -d --wait`). Thêm: `curl -sI http://127.0.0.1:3000/` ra 308 tới `/en`; `curl -s http://127.0.0.1:3000/en` chứa `lang="en"`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(infra): web image in the stack, behind basic auth on the VPS, built and deployed by CI`

---

### Task 8: Playwright cho A1, thử tay, tài liệu

**Files:** `apps/web/playwright.config.ts`, `apps/web/e2e/{routing,theme,chat,a11y}.spec.ts`, `.github/workflows/ci.yml` (cài firefox, chạy e2e của web), `docs/phases/phase-1b/{README.md, F1b.03-nen-mong-a1.md}`, `docs/runbook/vps-setup.md` (site Caddy, biến môi trường của web).

**Interfaces:** Playwright chạy trên stack ở `http://127.0.0.1:3000`, gồm 3 project `chromium`, `webkit`, `firefox`. Spec cài kênh chat qua A2 (`http://127.0.0.1:8080`, như `site-settings.spec` của admin) hoặc gọi thẳng `PUT /api/v1/settings/chat` bằng phiên của chủ tiệm.

- [ ] **Step 1: Viết test Playwright**:
  - `routing.spec.ts` (Review Focus 3): 308 kèm query; 404 có `lang`; `/zh` có `zh-Hans`; bộ chọn ngôn ngữ giữ đúng trang.
  - `theme.spec.ts` (Review Focus 1): `colorScheme: 'dark'`, và `data-mode` đã là `dark` khi `<header>` vào DOM (dùng MutationObserver như private-car-v1); chọn sáng thì tải lại vẫn sáng; trang 404 cũng vậy.
  - `chat.spec.ts` (Review Focus 4):
    - `/ko` hiện WhatsApp và KakaoTalk;
    - "+" mở danh sách kèm Gọi điện;
    - cuộn xuống thì ẩn, cuộn lên thì hiện;
    - WeChat mở bảng;
    - link WhatsApp có `?text=`.
  - `a11y.spec.ts`: axe (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) không có vi phạm ở `/en` và `/vi`, cả sáng lẫn tối.
- [ ] **Step 2: Chạy trên stack** (2 lượt). Expected: PASS ở cả 3 trình duyệt.
- [ ] **Step 3: Thử tay bằng Chrome DevTools:**
  - 375 px sáng và 1440 px tối, ở `/en`, `/vi`, `/ko`;
  - chữ có dấu đúng font;
  - tab Network: `/en` không tải file font vietnamese, `/vi` có tải;
  - một lượt với giảm chuyển động.
  - Lỗi tìm thấy: viết test đỏ trước, rồi sửa.
- [ ] **Step 4: Tài liệu:**
  - F1b.03 "Xong", có checklist;
  - README của Phase 1b: kế hoạch 2 "Xong";
  - `vps-setup.md`: site Caddy của A1 và các biến `API_URL`, `SITE_URL`, `SITE_INDEXING`.
- [ ] **Step 5: Commit** — `test(web): routing, theme, chat buttons and accessibility end to end; track F1b.03`
