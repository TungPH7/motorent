# Phase 1b, kế hoạch 3/3: Các trang, SEO và Lighthouse — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A1 có đủ các trang của Phase 1b, có SEO, và đạt mốc Lighthouse của §4.1. Cụ thể:

- trang chủ ảnh tĩnh, danh sách xe, chi tiết dòng xe, bảng giá, chính sách bảo mật;
- title, description, canonical, hreflang, Open Graph, Twitter card, JSON-LD, sitemap;
- Lighthouse CI chặn merge khi trượt mốc;
- các việc còn treo của kế hoạch 2.

**Architecture:**

- **Dữ liệu:** vẫn đọc API công khai ở server. Bỏ `unstable_cache` để dùng bộ nhớ của tiến trình: dữ liệu quá 45 giây thì đọc lại trước khi trả trang. Một thay đổi ở A2 vì vậy lên web trong vòng 1 phút (§6.4), cả khi ít người vào.
- **Ảnh:** trình duyệt không tải ảnh thẳng từ S3. A1 có route `/photos/<key>` đọc bucket công khai, rồi bộ tối ưu ảnh của Next đổi sang WebP đúng cỡ. CSP chỉ còn `img-src 'self' data:`.
- **Trang:** server component. JS phía client vẫn chỉ có nút chat, nút sáng/tối, hộp thoại WeChat và trang lỗi. Client chỉ nhận chuỗi dịch của 4 namespace đó.
- **Kiểm tra:** Playwright trên stack có dữ liệu mẫu, rồi Lighthouse CI chạy trên cùng stack với `SITE_INDEXING=true`.

**Tech Stack:** như kế hoạch 2. Thêm `@lhci/cli` (dev). `next/og` để vẽ ảnh Open Graph. `sharp` (đã có, Next dùng) để tạo ảnh mẫu khi seed.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md`. Bản mẫu `01`, `05` (màu, chữ); `03` chỉ để tham khảo bố cục trang chủ, Phase 1b không có 3D. Kế hoạch trước: `2026-12-13-phase-1b-02-nen-mong-a1.md`. Báo cáo của nó: `.superpowers/bao-cao/phase-1b-02-nen-mong-a1.md` (các minor còn treo).

## Vị trí trong Phase 1b

| #     | Kế hoạch                                       | Trạng thái |
| ----- | ---------------------------------------------- | ---------- |
| 1     | API công khai, kênh chat, tỷ giá, xin đánh giá | Xong       |
| 2     | Nền móng A1                                    | Xong       |
| **3** | **Các trang, SEO và Lighthouse** (này)         | Đang làm   |

**Không có trong Phase 1b** (Phase 2): 3D và storyboard 9 khung, CMS (mô tả dòng xe, bài viết, điều khoản, hỏi đáp), bản đồ 2 km, đánh giá Google, theme dịp lễ, GA4 và banner cookie, Naver.

## Global Constraints

Mọi ràng buộc chung của các kế hoạch trước vẫn giữ: tài liệu tiếng Việt, code tiếng Anh; i18n; TS strict; không barrel; tách JSX/logic/style; CSS token; test cho mọi thay đổi; Conventional Commits (tiêu đề ≤ 100 ký tự, chữ đầu viết thường); dữ liệu giả; repo công khai. Gói npm mới phải qua `minimumReleaseAge` của pnpm (đã phát hành hơn 1 ngày).

Chép từ spec:

- **§4.1, Lighthouse 13:**

  |                | Mobile (Moto G Power, Slow 4G) | Desktop |
  | -------------- | ------------------------------ | ------- |
  | Performance    | ≥ 99                           | 100     |
  | Accessibility  | 100                            | ≥ 96    |
  | Best Practices | 100                            | 100     |
  | SEO            | 100                            | 100     |
  | FCP            | ≤ 0,9 s                        | ≤ 0,2 s |
  | LCP            | ≤ 2,0 s                        | ≤ 0,5 s |
  | TBT            | ≤ 80 ms                        | ≤ 10 ms |
  | CLS            | 0                              | ≤ 0,001 |
  | Speed Index    | ≤ 1,1 s                        | ≤ 0,4 s |

  "các mốc trên áp dụng cho mọi loại trang công khai: trang chủ, danh sách xe, chi tiết xe, một bài viết, bảng giá. Lighthouse CI chạy trong GitHub Actions và chặn merge khi trượt mốc."

- **§4.1, độ mượt khi cuộn:** "Mobile: màn hình 390×844, CPU chậm 4 lần, mạng 4G, cuộn bằng chạm. Desktop: 1440×900, cuộn bằng chuột." "100 % khung hình đúng hạn, khung chậm nhất khoảng 18 ms, không có lần khựng trên 100 ms, không có lần giật trên 50 ms."
- **§4.1, 10/10 mục SEO:** "trang không bị chặn lập chỉ mục; mã HTTP thành công; link thu thập được; `robots.txt` hợp lệ; hreflang hợp lệ; canonical hợp lệ"; "có `<title>`, có meta description, chữ của link mô tả rõ đích đến, ảnh có `alt`"; "`sitemap.xml`, `robots.txt`, canonical, Open Graph, Twitter card, và JSON-LD gồm Organization, một loại doanh nghiệp địa phương, ImageObject, PostalAddress, OpeningHoursSpecification, WebSite"; loại doanh nghiệp là `AutoRental`.
- **§6.6.1, Phase 1b:** trang chủ "Ảnh tĩnh của Evo thay cho 3D, danh sách xe, giá"; "Danh sách xe, chi tiết dòng xe: Có, kèm trạng thái thật"; "Bảng giá theo gói"; "Phase 1b cần thêm một trang chính sách bảo mật tối thiểu, vì nút chat có thể đưa khách sang app bên thứ ba."
- **§6.6.2:** "Một danh sách ngôn ngữ duy nhất trong cấu hình, dùng chung cho route, sitemap, hreflang (có `x-default` là `/en`) và bộ chọn ngôn ngữ."
- **§6.6.3:** "Tiêu đề H1 là LCP và nằm trong HTML của server." "CLS bằng 0."
- **§6.4:** ba trạng thái "Còn xe hôm nay", "Đang cho thuê, có lại từ thứ Sáu 12/12", "Đang bảo dưỡng"; câu chữ "luôn nói rõ hôm nay có xe không, và khi nào có lại"; "Web cập nhật trong vòng 1 phút sau khi nhân viên lưu".
- **§6.5:** "khi dòng xe chưa có mô tả, web dùng một câu mẫu ghép từ thông số, đã dịch sẵn 6 thứ tiếng."
- **§6.6.4:** "Tin nhắn soạn sẵn theo ngôn ngữ, có tên xe, ở các app cho phép."
- **§6.6.5:** "hiện giá VND kèm giá ước tính "≈" theo ngôn ngữ: ko KRW, ja JPY, zh CNY, fr EUR, en USD, vi không quy đổi"; "Màu trạng thái xe: xanh lá là còn xe, cam là đang cho thuê."
- **§6.6.6:** "Mỗi trang ở mỗi thứ tiếng có title, meta description, canonical, hreflang, Open Graph, Twitter card. Có sitemap kèm alternate và `robots.txt`." "JSON-LD: WebSite, Organization, `AutoRental` có PostalAddress và OpeningHoursSpecification, ImageObject. Người làm có thể thêm BreadcrumbList." Phase 1b: "Đăng ký Google Search Console và Bing Webmaster Tools …, dùng IndexNow để báo trang mới."
- **§6.6.8:** "Đạt WCAG 2.2 AA, Lighthouse Accessibility 100 trên mobile."
- **§6.9:** "không có chỗ nào viết cứng tên tiệm"; "tên miền đặt trong biến môi trường".
- **§6.10:** trước khi ra mắt A1 vẫn "có mật khẩu và `noindex`".

## Quyết định của kế hoạch này (đề xuất của Claude)

- **Đường dẫn:** đoạn sau tiền tố ngôn ngữ viết tiếng Anh, giống nhau ở mọi thứ tiếng: `/{locale}`, `/{locale}/bikes`, `/{locale}/bikes/{slug}`, `/{locale}/prices`, `/{locale}/privacy`. Slug riêng theo thứ tiếng chỉ dành cho bài viết CMS (Phase 2). Mọi đường dẫn đặt ở một chỗ: `src/config/routes.ts`.
- **Dữ liệu tươi:** `LastGoodReader` tự giữ dữ liệu trong bộ nhớ:
  - dưới 45 giây thì trả ngay;
  - quá 45 giây thì đọc lại và chờ kết quả (tối đa 2 giây). Các request cùng lúc dùng chung một lần đọc;
  - đọc lỗi thì trả bản tốt gần nhất, rồi nghỉ 30 giây.

  Web chỉ chạy một tiến trình, nên bộ nhớ của tiến trình là đủ. Sửa minor #9 của kế hoạch 2.

- **Trang chi tiết dòng xe** lấy dòng xe từ danh sách (`getBikeModels`), không gọi thêm route `/bike-models/:slug`. Slug không có trong danh sách thì trả 404.
- **Ảnh:**
  - route `GET /photos/{key}` chỉ nhận key bắt đầu bằng `bike-models/` hoặc `shop/`, không nhận `..` hay `//`;
  - route đọc `${S3_PUBLIC_BASE_URL}/{key}` và trả lại với `Cache-Control: public, max-age=31536000, immutable` (key của ảnh không bao giờ đổi nội dung);
  - `next/image` dùng `localPatterns: [{ pathname: '/photos/**' }]`, `formats: ['image/webp']`, `minimumCacheTTL` một năm. Không dùng AVIF: mã hóa tốn CPU trên VPS 1 nhân;
  - ảnh luôn nằm trong khung có tỷ lệ cố định 4:3 với `fill` và `sizes`, nên CLS bằng 0;
  - URL ảnh từ API không bắt đầu bằng `S3_PUBLIC_BASE_URL` thì bỏ qua ảnh đó.
- **Ảnh lớn ở trang chủ ("Evo"):** ảnh bìa của dòng xe điện đầu tiên có ảnh, theo thứ tự của API. Không có thì lấy dòng xe đầu tiên có ảnh. Không có ảnh nào thì trang chủ chỉ có chữ. Ảnh có `priority`, `sizes` tối đa `min(100vw, 40rem)`, chất lượng 70. Nếu Lighthouse cho thấy ảnh này thành LCP và trượt mốc, thu nhỏ khung ảnh trên mobile cho tới khi H1 là LCP.
- **Nút chat có tên xe:** `ChatDock` ra khỏi layout, mỗi trang tự đặt nó. Trang chi tiết truyền `bikeName`, nên lời nhắn là `chat.prefillBike` ("Hello! I'd like to rent the {bike}.").
- **Giá:**
  - giá bằng 0 nghĩa là tiệm không có gói đó: không hiện dòng đó;
  - "≈" chỉ hiện khi có tỷ giá và tỷ giá chưa quá 72 giờ (`RATES_MAX_DISPLAY_AGE_MS`);
  - KRW và JPY không có số lẻ; USD, EUR, CNY làm tròn tới đơn vị.
- **Màu trạng thái:** thêm token `--color-status-available` (xanh lá) và `--color-status-busy` (cam) cho cả hai chế độ. Chữ trạng thái luôn có, màu chỉ để nhấn. Test tương phản của kế hoạch 2 kiểm tra cả hai màu này.
- **Câu mô tả mẫu** (§6.5): ICU `select` theo loại xe, chỉ nêu thông số có giá trị. Ví dụ: "Honda Lead: a 125 cc scooter with 37 L of storage, seat at 760 mm." "VinFast Evo: an electric scooter, 2,000 W motor, about 200 km per charge."
- **Chính sách bảo mật:** chữ nằm trong code (next-intl), 6 thứ tiếng. Nội dung gồm:
  - web không có tài khoản, không có form, không có cookie đo lường;
  - trình duyệt nhớ lựa chọn sáng/tối;
  - log kỹ thuật giữ ngắn hạn;
  - bấm nút chat là sang app bên thứ ba, với chính sách riêng của app đó;
  - liên hệ: email và số điện thoại lấy từ A2.

  Câu chữ phải được kiểm trước khi ra mắt (§9), ghi vào F1b.04.

- **Ảnh Open Graph:** `opengraph-image.tsx` dùng `next/og`, khổ 1200×630, gồm logo, tên tiệm và một câu theo ngôn ngữ.
  - Satori không đọc được woff2, nên `packages/brand` thêm `google-sans-flex-og.ttf`: một instance tĩnh `wght=800`, subset latin và vietnamese, dựng bằng `scripts/build-fonts.py` từ TTF gốc của google/fonts (OFL).
  - Trang chi tiết dùng ảnh bìa của dòng xe làm ảnh Open Graph.
- **JSON-LD:** layout đặt một `@graph` chung cho mọi trang, gồm `WebSite`, `Organization` và `AutoRental` (có `PostalAddress`, `OpeningHoursSpecification`, `ImageObject`). Trang chi tiết thêm `BreadcrumbList`. Hằng số của tiệm (`addressLocality: 'Da Nang'`, `addressCountry: 'VN'`) đặt ở `src/config/shop.ts`.
- **IndexNow:** route `GET /api/indexnow-key` trả `INDEXNOW_KEY` (biến môi trường, không bắt buộc; thiếu thì 404). Script `apps/web/scripts/indexnow.mjs` gửi mọi URL của sitemap. Người dùng chạy script sau khi ra mắt (runbook).
- **Lighthouse CI:**
  - chạy trong job stack e2e, sau Playwright của A1, nên stack đã có dữ liệu mẫu;
  - container web được khởi động lại với `SITE_INDEXING=true`, vì trang `noindex` trượt mục SEO;
  - mỗi trang đo 3 lượt, lấy trung vị, cho 5 trang: `/en`, `/en/bikes`, `/en/bikes/e2e-evo`, `/en/prices`, `/vi`;
  - hai preset mobile và desktop, ngưỡng đúng bảng §4.1.
- **Dữ liệu mẫu:** global setup của Playwright tạo (bỏ qua nếu đã có) hai dòng xe qua API bằng phiên của chủ tiệm:
  - `e2e-evo`: xe điện, có ảnh và một xe sẵn sàng;
  - `e2e-lead`: tay ga, có một xe đang bảo dưỡng.

  Ảnh là JPEG đỏ 1600×1200 tạo bằng `sharp` lúc chạy, không commit file nhị phân. Dữ liệu này ở lại DB của stack.

## Review Focus

1. **Dòng xe thiếu dữ liệu** (Task 2, Task 3): không ảnh; mọi thông số `null`; giá tuần, tháng hay giờ bằng 0; tên rất dài; không có xe nào. Mong đợi:
   - trang không hiện chữ "null", "NaN" hay "0 ₫", không vỡ khung, và vẫn nói rõ hôm nay có xe không;
   - dòng xe không có xe nào thì API trả `MAINTENANCE` (`modelAvailability` của contracts), nên web ghi "Đang bảo dưỡng".
2. **A3 chết lúc khởi động hoặc giữa chừng** (Task 1, Task 3): trang chủ và danh sách vẫn 200, có câu "chưa có xe để hiện" và nút chat. Chi tiết dòng xe trả 404 chỉ khi chưa từng có dữ liệu. Sitemap vẫn hợp lệ, chỉ thiếu các dòng xe. Không có 500, không chờ quá 2 giây.
3. **Tỷ giá** (Task 2): `rates` là `null`; tỷ giá cũ hơn 72 giờ; trang `vi`; KRW và JPY không có số lẻ. Mong đợi: "≈" ẩn khi không chắc, và không bao giờ sai đơn vị.
4. **Màn hình 375 px với chữ dài** (Task 3, Task 4): tên xe dài, chữ tiếng Việt và tiếng Hàn. Bảng giá cuộn ngang trong khung riêng, trang không cuộn ngang. Thẻ xe giữ tỷ lệ ảnh.
5. **SEO theo từng thứ tiếng** (Task 5): canonical trỏ chính trang đó, URL tuyệt đối từ `SITE_URL`; hreflang đủ 6 thứ tiếng cộng `x-default` = `/en…`; tiếng Trung là `zh-Hans`; `noindex` khi `SITE_INDEXING` không phải `true`. Tên tiệm có `</script>` không làm vỡ JSON-LD.

## Cấu trúc file

```text
apps/web/src/
  config/routes.ts                 đường dẫn các trang
  config/shop.ts                   hằng số của tiệm cho JSON-LD
  lib/api/last-good-reader.ts      bộ nhớ có hạn 45 s (sửa)
  lib/api/site-data.ts             bỏ unstable_cache (sửa)
  lib/photos/photo-path.ts         URL S3 → /photos/<key>
  app/photos/[...key]/route.ts     đọc ảnh từ bucket công khai
  lib/format/money.ts              VND và "≈"
  lib/format/availability.ts       câu trạng thái và tông màu
  lib/bikes/model-summary.ts       câu mô tả mẫu
  lib/bikes/hero-model.ts          chọn ảnh lớn của trang chủ
  components/bikes/model-card/*    thẻ dòng xe
  components/bikes/price-table/*   bảng giá theo gói
  components/layout/site-nav/*     link Xe, Bảng giá ở thanh đầu
  features/site/components/home-page/*
  features/bikes/components/{bike-list-page, bike-detail-page}/*
  features/site/components/{prices-page, privacy-page}/*
  app/[locale]/{page, bikes/page, bikes/[slug]/page, prices/page, privacy/page}.tsx
  app/[locale]/opengraph-image.tsx, app/[locale]/bikes/[slug]/opengraph-image.tsx
  lib/seo/{page-metadata, structured-data}.ts
  components/seo/json-ld.tsx
  app/{sitemap, robots}.ts, app/api/indexnow-key/route.ts
  lib/i18n/client-messages.ts      các namespace gửi xuống client
apps/web/e2e/{pages, seo}.spec.ts, e2e/support/seed.ts
apps/web/lighthouserc.cjs, apps/web/scripts/indexnow.mjs
packages/brand/fonts/google-sans-flex-og.ttf, packages/brand/scripts/build-fonts.py
infra/compose.yaml, infra/compose.local.yaml   biến S3_PUBLIC_BASE_URL của web
.github/workflows/ci.yml                         Lighthouse CI
docs/phases/phase-1b/{README.md, F1b.04-trang-seo.md}, docs/runbook/vps-setup.md
```

---

### Task 1: Dữ liệu tươi, ảnh qua A1, cổng dev

**Files:** `src/lib/api/{last-good-reader,site-data}.ts` (+ test), `src/lib/photos/photo-path.ts` (+ test), `src/app/photos/[...key]/route.ts` (+ test), `src/config/env/server-env.ts` (+ test), `src/config/security-headers.ts` (+ test), `next.config.ts`, `package.json` (`dev`), `.env.example`, `README.md`, `infra/compose.yaml`, `infra/compose.local.yaml`, `infra/scripts/tests/check-compose-web.mjs`.

**Interfaces:**

- `new LastGoodReader<T>({ label, read, fallback, freshForMs, retryAfterMs, now?, warn? })`, `get(): Promise<T>`. `FRESH_FOR_MS = 45_000`, `RETRY_AFTER_MS = 30_000`.
- `photoPath(url: string, publicBaseUrl: string | undefined): string | null`.
- `PHOTO_KEY_PREFIXES = ['bike-models/', 'shop/']`.
- `serverEnv().S3_PUBLIC_BASE_URL: string | undefined` (URL https hoặc http). `PHOTO_ORIGINS` bỏ khỏi web.
- `securityHeaders({ https, dev })`: `img-src 'self' data:`.

- [ ] **Step 1: Viết test.**
  - `last-good-reader.test.ts`:
    - **"answers from memory for 45 s without reading again"**;
    - **"reads again once the answer is older than 45 s, and the page waits for it"**;
    - **"shares one read between requests that arrive together"**;
    - **"keeps the last good answer and leaves the api alone 30 s after a failure"**;
    - **"falls back to the safe value before any good answer"**.
  - `photo-path.test.ts`: **"maps a public bucket URL to /photos/<key>"**. Trả `null` khi: URL của origin khác; key ngoài hai prefix; có `..`; base rỗng.
  - `route.test.ts` (`// @vitest-environment node`, MSW):
    - **"streams the photo with a year-long immutable cache"**;
    - **"answers 404 for a key outside the public prefixes, without asking S3"**;
    - **"answers 404 when S3 has no such photo"**;
    - **"answers 404 when the site has no S3_PUBLIC_BASE_URL"**.
  - `server-env.test.ts`, `security-headers.test.ts`: sửa theo interface mới.
  - `check-compose-web.mjs`: web có `S3_PUBLIC_BASE_URL`, không còn `PHOTO_ORIGINS`.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
  - `site-data.ts` dùng `LastGoodReader` mới, không còn `next/cache`.
  - `next.config.ts`: `images: { localPatterns: [{ pathname: '/photos/**' }], formats: ['image/webp'], minimumCacheTTL: 31_536_000 }`.
  - `dev`: `next dev -p 3001`. `.env.example`: `API_URL=http://127.0.0.1:3000` (api dev), `SITE_URL=http://127.0.0.1:3001`, `S3_PUBLIC_BASE_URL=http://127.0.0.1:9095/motorent-public` (S3Mock của `docker compose up -d` ở gốc repo). README ghi lại.
  - Compose: web nhận `S3_PUBLIC_BASE_URL: ${S3_PUBLIC_BASE_URL:-}`; `compose.local.yaml` đặt `http://s3mock:9090/motorent-public`.
- [ ] **Step 4: Chạy lại** vitest, test shell, rồi build. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): data at most 45 s old, photos through the site as webp`

---

### Task 2: Khối dựng: tiền, "≈", trạng thái, câu mô tả, thẻ dòng xe, chuỗi dịch

**Files:** `src/lib/format/{money,availability}.ts` (+ test), `src/lib/bikes/{model-summary,hero-model}.ts` (+ test), `src/components/bikes/model-card/*` (+ test), `src/config/routes.ts`, `src/styles/tokens.css`, `src/styles/tokens-contrast.test.ts`, `messages/*.json`.

**Interfaces:**

- `formatVnd(vnd: number, locale: Locale): string`.
- `formatEstimate(vnd: number, locale: Locale, rates: Rates | null, now: Date): string | null`. Trả về dạng "≈ $6", hoặc `null`. `RATES_MAX_DISPLAY_AGE_MS = 72 * 3_600_000`.
- `availabilityView(availability: ModelAvailability, locale: Locale): { tone: 'available' | 'busy' | 'maintenance'; key: 'availableToday' | 'backOn' | 'maintenance'; values: { date?: string } }`. Ngày theo `SHOP_TIME_ZONE`, dạng "thứ Sáu 12/12" của từng thứ tiếng: `Intl` với `{ weekday: 'long', day: 'numeric', month: 'numeric' }`.
- `modelSummaryValues(model: PublicBikeModel): Record<string, string | number>` cho message `bikes.summary` (ICU `select` theo `type`, phần nào thông số `null` thì bỏ).
- `heroModel(models: PublicBikeModel[]): PublicBikeModel | null`.
- `ROUTES = { home: '/', bikes: '/bikes', bike: (slug: string) => \`/bikes/${slug}\`, prices: '/prices', privacy: '/privacy' }`.
- `<ModelCard model locale rates now headingLevel />` là server component: ảnh 4:3, tên, loại xe, nhãn trạng thái (chữ, có tông màu), "từ X / ngày" kèm "≈". Cả thẻ là một link tới trang chi tiết. Ảnh trong thẻ có `alt=""`, vì tên xe đã nằm ngay cạnh; ảnh ở trang chi tiết có `alt` là `bikes.photoAlt` ("{model}, ảnh {n} / {count}").
- Namespace mới, đủ 6 thứ tiếng: `nav`, `home`, `bikes`, `prices`, `privacy`, `seo`, cùng `chat.prefillBike`. Test các file messages giống nhau đã có từ kế hoạch 2.

- [ ] **Step 1: Viết test.**
  - `money.test.ts`:
    - **"writes VND the way each language does"** (en, vi, ko);
    - **"estimates in the page language's currency, whole units, KRW and JPY without decimals"**;
    - **"shows no estimate in Vietnamese, without rates, or with rates older than 72 hours"**.
  - `availability.test.ts`:
    - **"says today's bikes are available"**;
    - **"says when a rented model is back, as Friday 12/12 in the shop's time zone"** (en, vi, ja);
    - **"says a model is in maintenance"**.
  - `model-summary.test.ts`:
    - **"describes a scooter by its engine, storage and seat"**;
    - **"describes an electric bike by its motor and range"**;
    - **"leaves out what is missing and never prints null"** (Review Focus 1).
  - `hero-model.test.ts`: **"prefers the first electric model with a photo, then any model with a photo, else none"**.
  - `model-card.test.tsx`:
    - **"links to the model and shows its status in words"**;
    - **"shows the day price with the estimate"**;
    - **"keeps the 4:3 frame without a photo"** (Review Focus 1).
  - `tokens-contrast.test.ts`: thêm `color-status-available` và `color-status-busy` trên `color-bg` và `color-surface`, cả hai chế độ.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Chuỗi dịch giữ quy tắc của §6.4: câu "đang cho thuê" luôn nói ngày có lại. Tiếng Pháp dùng khoảng trắng không ngắt (NBSP) như kế hoạch 2.
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): prices with estimates, status in words, model summaries and cards`

---

### Task 3: Trang chủ, danh sách xe, chi tiết dòng xe

**Files:** `src/components/layout/site-nav/*` (+ test), `src/components/layout/site-header/*`, `src/app/[locale]/layout.tsx`, `src/app/[locale]/page.tsx`, `src/app/[locale]/bikes/page.tsx`, `src/app/[locale]/bikes/[slug]/page.tsx`, `src/features/site/components/home-page/*`, `src/features/bikes/components/{bike-list-page,bike-detail-page}/*` (+ test), `src/features/chat/components/chat-dock/chat-dock.tsx` (+ test).

**Interfaces:**

- `ChatDock({ site, shopName, locale, bikeName? })`: có `bikeName` thì lời nhắn là `chat.prefillBike`. Layout không còn đặt `ChatDock`; mọi trang tự đặt, kể cả `not-found.tsx`.
- `SiteNav`: link "Bikes" và "Prices" ở thanh đầu, đánh dấu trang hiện tại bằng `aria-current="page"`. Màn hẹp thì xuống hàng thứ hai.
- Trang chủ: H1 `home.title` (LCP), câu dẫn, nút tới danh sách xe, ảnh lớn của `heroModel`, lưới thẻ dòng xe, khối "giá từ … / ngày, giao miễn phí trong … km" kèm link tới bảng giá.
- Danh sách xe: H1, lưới thẻ, câu `bikes.empty` khi chưa có xe.
- Chi tiết: H1 là tên xe, dãy ảnh cuộn ngang (`scroll-snap`, ảnh đầu có `priority`), trạng thái, bảng giá các gói có giá > 0, tiền cọc, bảng thông số (bỏ thông số `null`), câu mô tả mẫu, `ChatDock` có `bikeName`. Slug lạ thì `notFound()`.

- [ ] **Step 1: Viết test.**
  - `site-nav.test.tsx`: **"links to the bikes and the prices, marking the current page"**.
  - `chat-dock.test.tsx`: **"names the bike in the ready message on a model page"**.
  - `bike-detail-page.test.tsx`:
    - **"shows only the plans the shop offers"** (giá 0 không hiện, Review Focus 1);
    - **"lists only the specs that are known"**;
    - **"says today's status in words"**.
  - `bike-list-page.test.tsx`: **"shows a friendly empty state, with the chat buttons, when there are no bikes"** (Review Focus 2).
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Lưới thẻ dùng `repeat(auto-fill, minmax(min(100%, var(--size-card)), 1fr))`. Thẻ ở trang chủ có `headingLevel` 3, ở danh sách là 2.
- [ ] **Step 4: Chạy lại**, rồi build và `next start` với stack. Kiểm tra tay ở 375 px và 1440 px rằng `/en`, `/en/bikes` và trang chi tiết không cuộn ngang. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): home with a still of the bikes, the bike list and each model's page`

---

### Task 4: Bảng giá và chính sách bảo mật

**Files:** `src/components/bikes/price-table/*` (+ test), `src/app/[locale]/{prices,privacy}/page.tsx`, `src/features/site/components/{prices-page,privacy-page}/*` (+ test).

**Interfaces:**

- `<PriceTable models locale rates now />`:
  - cột: dòng xe, giờ, ngày, tuần, tháng, tiền cọc;
  - ô có giá 0 hiện "—" kèm chữ ẩn `prices.notOffered` cho trình đọc màn hình;
  - `<caption>` mô tả bảng;
  - bảng nằm trong khung `overflow-x: auto` có `tabIndex={0}` và `role="region"` kèm nhãn.
- `deliveryRuleValues(delivery: DeliveryRule)`: `{ freeKm, perKm }` cho câu `prices.delivery`, kèm câu làm tròn phần dư từ 500 m (đúng `deliveryFee` của contracts).
- Câu trả xe trễ `prices.late`, đúng `lateFee`: "dưới 1 giờ miễn phí; sau đó mỗi giờ bắt đầu tính giá giờ; mỗi ngày trễ tối đa bằng giá một ngày của gói đang thuê".
- Trang bảo mật: các mục theo "Quyết định" ở trên. Tên tiệm, email và số điện thoại lấy từ `getSite()`. Ngày cập nhật là hằng số `PRIVACY_UPDATED_ON`, format bằng `Intl`.

- [ ] **Step 1: Viết test.**
  - `price-table.test.tsx`:
    - **"lists every model's plans and deposit"**;
    - **"marks a plan the shop does not offer, in words for screen readers"**;
    - **"scrolls inside its own frame, reachable by keyboard"** (Review Focus 4: kiểm `role`, nhãn và `tabIndex`).
  - `prices-page.test.tsx`: **"explains the delivery fee with the shop's numbers"** (2 000 m và 15 000 ₫/km → "free within 2 km", "15,000 ₫ per km") và **"explains the late return rule"**.
  - `privacy-page.test.tsx`: **"names the shop and how to reach it, from the api"** và **"says the theme choice stays in the browser and chat apps have their own policies"**.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): price table by plan, delivery and late rules, a minimal privacy policy`

---

### Task 5: SEO: metadata, JSON-LD, sitemap, robots, ảnh Open Graph, IndexNow

**Files:** `src/lib/seo/{page-metadata,structured-data}.ts` (+ test), `src/components/seo/json-ld.tsx` (+ test), các `page.tsx` (`generateMetadata`), `src/app/[locale]/layout.tsx`, `src/app/{sitemap,robots}.ts` (+ test), `src/app/[locale]/opengraph-image.tsx`, `src/app/[locale]/bikes/[slug]/opengraph-image.tsx`, `src/app/api/indexnow-key/route.ts` (+ test), `scripts/indexnow.mjs`, `packages/brand/scripts/build-fonts.py`, `packages/brand/fonts/google-sans-flex-og.ttf`, `packages/brand/README.md`, `src/config/shop.ts`.

**Interfaces:**

- `pageMetadata({ locale, path, title, description, siteUrl, image? }): Metadata`. Trả về:
  - `alternates.canonical` = `${siteUrl}/${locale}${path}`;
  - `alternates.languages`: 6 khóa theo `languageTag` (`zh-Hans`) cộng `'x-default'` → bản `/en`;
  - `openGraph`: `{ type: 'website', url, title, description, siteName, locale: ogLocale, alternateLocale, images }`;
  - `twitter`: `{ card: 'summary_large_image' }`.
- `siteGraph({ site, locale, siteUrl, logoUrl, image? }): object`: `@context` và `@graph` gồm `WebSite`, `Organization`, `AutoRental`.
  - `AutoRental` có `address` (`PostalAddress`), `openingHoursSpecification` (bỏ ngày nghỉ) và `image` (`ImageObject`).
  - Trường nào trống thì bỏ.
- `breadcrumbs(items: { name: string; url: string }[]): object`.
- `<JsonLd data />` ghi `<script type="application/ld+json">`, thay mọi `<` bằng `<`.
- `sitemap()`:
  - mọi trang × 6 thứ tiếng, cộng mỗi dòng xe;
  - mỗi mục có `alternates.languages` như trên;
  - URL tuyệt đối từ `SITE_URL`.
- `robots()`: khi lập chỉ mục thì `allow: '/'` và `sitemap: ${SITE_URL}/sitemap.xml`.
- `GET /api/indexnow-key`: trả `INDEXNOW_KEY` dạng `text/plain`; thiếu biến thì 404.

- [ ] **Step 1: Viết test.**
  - `page-metadata.test.ts` (Review Focus 5):
    - **"points the canonical at the page itself, absolute"**;
    - **"lists the six languages and x-default, with zh-Hans"**;
    - **"describes the page for Open Graph and Twitter in its language"**.
  - `structured-data.test.ts`:
    - **"describes the shop as an AutoRental with address and opening hours"**;
    - **"leaves closed days and empty fields out"**;
    - **"names the website and the organisation"**.
  - `json-ld.test.tsx`: **"cannot be broken out of by a shop name with </script>"** (Review Focus 5).
  - `sitemap.test.ts`:
    - **"lists every page and model in every language, with alternates"**;
    - **"still lists the pages when the api has no models"** (Review Focus 2).
  - `robots.test.ts`: **"points crawlers at the sitemap once indexing is on"**.
  - `route.test.ts` (indexnow): **"serves the key only when one is set"**.
  - Mỗi `page.tsx` có một test gọi `generateMetadata` và kiểm title theo `title.template` cùng description của trang.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Dựng TTF cho Open Graph như README của `packages/brand`, với tham số mới `--og` (instance tĩnh `wght=800`, subset latin và vietnamese). Ảnh Open Graph:
  - đọc TTF bằng `readFile(new URL(…, import.meta.url))` để file tracing chép theo vào image Docker;
  - là PNG 1200×630, cache theo request;
  - kiểm tra tay bằng `curl -o` rồi mở ảnh.
- [ ] **Step 4: Chạy lại**, build, `next start`. Mở `/en/opengraph-image` và `/sitemap.xml`. Chạy công cụ kiểm dữ liệu cấu trúc của schema.org trên HTML đã lưu. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): page metadata, hreflang, JSON-LD, sitemap, Open Graph images and IndexNow`

---

### Task 6: Hiệu năng và các việc còn treo của kế hoạch 2

**Files:** `src/lib/i18n/client-messages.ts` (+ test), `src/app/[locale]/layout.tsx`, `src/app/global-not-found.tsx` hoặc cách tương đương (xem bước 3), `next.config.ts` (header tĩnh), `src/components/layout/language-picker/*` (+ test), `e2e/support/global-setup.ts`, `vitest.config.mts`, `messages/*.json`, `packages/contracts/src/chat.ts` (nếu cần, + test).

**Interfaces:**

- `CLIENT_NAMESPACES = ['theme', 'language', 'chat', 'error'] as const`; `clientMessages(messages)` trả về đúng các namespace đó. Layout truyền kết quả vào `NextIntlClientProvider`.
- Header tĩnh trong `next.config.ts` `headers()` cho `/:path*`: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`. Đường dẫn proxy bỏ qua (`/api…`, đường dẫn có dấu chấm) vì vậy vẫn có header bảo mật (minor #8).

- [ ] **Step 1: Viết test.**
  - `client-messages.test.ts`: **"sends the client only what its components translate"**.
  - `language-picker.test.tsx`: **"closes the language menu on Esc and on a click outside, focus back on its button"** (minor #12a).
  - Thêm vào `security-headers` hoặc `routing.spec.ts`: **"a path the proxy skips still answers 404 with nosniff and no framing"** (curl tới `/de/x.html`).
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
  - Next 16.4.6 có `global-not-found` (cờ `experimental.globalNotFound` nếu vẫn còn thử nghiệm) thì dùng nó cho trang 404 tiếng Anh có giao diện của web. Không có thì giữ 404 của Next kèm header tĩnh, và ghi ruling.
  - Global setup của e2e bọc mọi bước ghi trong `try`: lỗi giữa chừng thì ghi lại cài đặt cũ rồi mới ném lỗi (minor #13).
  - Xóa key không dùng (`nav.mainLabel`, `language.label`); đổi `vitest.config.ts` thành `.mts`; kích thước logo lấy từ hằng số thay cho `36` (minor #16).
  - **`m.me?text=`:** đọc tài liệu m.me links của Meta.
    - Meta không hỗ trợ lời nhắn soạn sẵn: `chatLink('MESSENGER')` bỏ `?text=`, có test, và F1b.04 ghi lại.
    - Có hỗ trợ: giữ nguyên, ghi nguồn vào F1b.04.
- [ ] **Step 4: Chạy lại**, build, đo kích thước JS của `/en` trước và sau (`.next/static/chunks`, ghi số vào ledger). Expected: PASS, JS giảm.
- [ ] **Step 5: Commit** — `perf(web): only client strings reach the browser; static headers, menu Esc, e2e restore`

---

### Task 7: Dữ liệu mẫu, Playwright cho các trang và SEO

**Files:** `e2e/support/seed.ts`, `e2e/support/global-setup.ts`, `e2e/{pages,seo}.spec.ts`, `e2e/{a11y,chat}.spec.ts`.

**Interfaces:** `seedModels(api: APIRequestContext): Promise<void>` tạo `e2e-evo` và `e2e-lead` như ở "Quyết định", bỏ qua nếu slug đã có.

- Request dùng đúng `createBikeModelRequestSchema` và `createVehicleRequestSchema`.
- Ảnh gửi multipart tới `POST /api/v1/photos` như `photosApi.upload` của A2.
- Biển số giả, theo `plateSchema`.

- [ ] **Step 1: Viết test Playwright.**
  - `pages.spec.ts`:
    - trang chủ có H1, ảnh lớn của `e2e-evo` (đi qua `/_next/image?url=/photos/…`), thẻ `e2e-lead` ghi "In maintenance";
    - link thẻ tới trang chi tiết;
    - trang chi tiết có giá, thông số, câu mô tả;
    - slug lạ trả 404;
    - `/en/prices` có bảng và câu phí giao;
    - `/en/privacy` có tên tiệm;
    - ở 375 px, `document.documentElement.scrollWidth` bằng chiều rộng màn hình trên mọi trang (Review Focus 4).
  - `seo.spec.ts`:
    - mỗi trang có đúng một canonical tuyệt đối, 7 `hreflang` (có `x-default` và `zh-Hans`), `og:title`, `og:image`, `twitter:card`;
    - JSON-LD đọc được bằng `JSON.parse`, có `AutoRental`;
    - `/sitemap.xml` có `/vi/bikes/e2e-evo`;
    - stack chạy với `SITE_INDEXING=false` nên có `noindex`.
  - `chat.spec.ts`: trang chi tiết `e2e-evo` có link WhatsApp với lời nhắn chứa "e2e Evo".
  - `a11y.spec.ts`: thêm `/en/bikes`, `/en/bikes/e2e-evo`, `/en/prices`, `/en/privacy`, `/ko/bikes`, ở cả sáng lẫn tối.
- [ ] **Step 2: Chạy trên stack** (build lại image web). Expected: các spec mới FAIL trước khi seed và dữ liệu có, rồi PASS.
- [ ] **Step 3: Sửa** những gì test tìm ra, mỗi lỗi một test đỏ trước.
- [ ] **Step 4: Chạy 2 lượt liên tiếp.** Expected: PASS ở Chromium, WebKit, Firefox; cài đặt của tiệm được trả lại.
- [ ] **Step 5: Commit** — `test(web): pages and SEO end to end on seeded stack data`

---

### Task 8: Lighthouse CI, độ mượt khi cuộn, tài liệu

**Files:** `apps/web/package.json` (`@lhci/cli`, script `lhci`), `apps/web/lighthouserc.cjs`, `.github/workflows/ci.yml`, `docs/phases/phase-1b/{README.md, F1b.04-trang-seo.md}`, `docs/phases/README.md`, `docs/runbook/vps-setup.md`.

**Interfaces:** `pnpm --filter @motorent/web lhci` đọc `LHCI_BASE_URL` (mặc định `http://127.0.0.1:3000`), rồi chạy hai lượt `lhci autorun`:

- lượt mobile mặc định;
- lượt `--preset=desktop`.

Ngưỡng `assert` lấy từ bảng §4.1:

- điểm: `categories:*` dùng `minScore`;
- chỉ số: `first-contentful-paint`, `largest-contentful-paint`, `total-blocking-time`, `cumulative-layout-shift`, `speed-index` dùng `maxNumericValue`.

- [ ] **Step 1: Viết cấu hình và chạy ở máy** trên stack, với web khởi động lại bằng `SITE_INDEXING=true` (`SITE_INDEXING=true $DC up -d --wait web`). Expected lần đầu: có thể trượt. Mỗi trang trượt mốc là một lỗi phải tìm nguyên nhân (`superpowers:systematic-debugging`), không hạ ngưỡng.
- [ ] **Step 2: Sửa cho tới khi qua** mọi mốc ở cả mobile và desktop. Ghi điểm từng trang vào ledger. Chạy lại Playwright sau mỗi sửa đổi có ảnh hưởng tới giao diện.
- [ ] **Step 3: CI:** job stack e2e, sau bước Playwright (A1):
  1. `SITE_INDEXING=true $COMPOSE up -d --wait web`;
  2. `pnpm --filter @motorent/web lhci`;
  3. tải báo cáo lên artifact khi lỗi.
- [ ] **Step 4: Đo độ mượt khi cuộn bằng Chrome DevTools**, trên `/en` và `/en/bikes/e2e-evo`, theo §4.1:
  - mobile: 390×844, CPU chậm 4 lần, mạng 4G, cuộn bằng chạm;
  - desktop: 1440×900, cuộn bằng chuột.

  Ghi khung chậm nhất và số lần khựng vào F1b.04. Cùng lúc thử tay 375 px và 1440 px, sáng và tối, ở `/en`, `/vi`, `/ko`. Đóng trình duyệt khi xong.

- [ ] **Step 5: Tài liệu.**
  - F1b.04 "Xong", có checklist, ghi:
    - điểm Lighthouse;
    - kết quả đo cuộn;
    - câu chữ bảo mật cần luật sư xem (§9);
    - kết quả kiểm `m.me?text=`.
  - README Phase 1b: kế hoạch 3 "Xong". Bảng Phase ở `docs/phases/README.md` vẫn "Đang làm" (còn các điều kiện ra mắt).
  - Runbook:
    - biến `S3_PUBLIC_BASE_URL` của web;
    - `INDEXNOW_KEY` và lệnh chạy `scripts/indexnow.mjs` sau khi ra mắt;
    - đăng ký Google Search Console và Bing Webmaster Tools;
    - ngày ra mắt: bỏ basic auth, đặt `SITE_INDEXING=true`.
- [ ] **Step 6: Commit** — `ci(web): Lighthouse gates on every public page type; track F1b.04`
