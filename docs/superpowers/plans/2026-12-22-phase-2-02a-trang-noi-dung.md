# Phase 2, kế hoạch 2a: Các trang nội dung — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:**

- **Chủ tiệm và người viết soạn trong A2** 5 trang cố định (giới thiệu, liên hệ, hỏi đáp, điều khoản thuê xe, chính sách bảo mật) và mô tả của từng dòng xe. Dùng cùng trình soạn, cùng cách xem thử, đăng, phiên bản và nhãn bản dịch như cẩm nang.
- **A1 có thêm `/about`, `/contact`, `/faq`, `/terms`.** Mỗi trang chỉ có ở thứ tiếng đã đăng.
- **Trang `/privacy`** lấy bài từ CMS. Thứ tiếng chưa đăng thì giữ trang tối thiểu đang có, không bao giờ trả 404.
- **Trang dòng xe** hiện mô tả từ CMS. Chưa có mô tả thì dùng câu ghép từ thông số như hiện nay.
- **Chủ tiệm chọn app chat thứ hai cho từng ngôn ngữ** trong A2 (§6.10).
- **Hai việc còn nợ từ kế hoạch 1:**
  - `articleBodySchema` chỉ được mở rộng, và có test giữ quy tắc này;
  - A2 mở được bài có thân bài đã lưu không còn khớp schema.

**Architecture:**

- **Mỗi bài có một "đích" (`ArticleTarget`):**
  - cẩm nang (`GUIDE`, nhiều bài, có slug);
  - một trong 5 trang (`PAGE`, mỗi trang một bài, không slug);
  - mô tả một dòng xe (`MODEL`, mỗi dòng xe một bài, không slug).
- **Lưu trữ:** A3 giữ đích trong hai cột mới của `articles`, `page` và `model_id`, mỗi cột duy nhất. Route công khai trả kèm `page` và `modelSlug`.
- **A1:** đọc một danh sách cho mọi loại bài, rồi tìm bài theo trang hoặc theo dòng xe.
- **App chat thứ hai:** nằm trong cài đặt tiệm, đi ra A1 qua `/public/site`.

**Tech Stack:** như kế hoạch 1. Không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md`:

- §6.5: CMS, các loại nội dung, xe mới lên web ngay;
- §6.6.1: các trang;
- §6.6.2: đường dẫn;
- §6.6.4: nút chat;
- §6.6.6: SEO, FAQPage;
- §6.10: đổi app chat theo ngôn ngữ;
- §4.1: các mốc.

Kế hoạch trước: `docs/superpowers/plans/2026-12-21-phase-2-01-cms-loi.md`. Kế hoạch này giữ nguyên mọi quyết định của nó, trừ những chỗ ghi rõ là đổi.

## Vị trí trong Phase 2

Kế hoạch 2 cũ được tách làm hai, vì nửa sau cần chọn nguồn bản đồ, mà chọn nguồn bản đồ thì cần chủ dự án.

| #      | Kế hoạch                                      | Kết quả dùng được                                                                          |
| ------ | --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1      | CMS lõi và cẩm nang trên A1                   | Xong                                                                                       |
| **2a** | **Các trang nội dung** (này)                  | 5 trang cố định và mô tả dòng xe từ CMS; app chat thứ hai theo ngôn ngữ                    |
| 2b     | Video, bản đồ và đánh giá Google              | Khối video, bản đồ, nút chat trong bài; bản đồ vùng 2 km ở trang giá; điểm đánh giá Google |
| 3–6    | Agent viết bài, theme, trang chủ 3D, đo lường | Như cũ                                                                                     |

**Không có trong kế hoạch này:**

- khối video, bản đồ và nút chat trong bài (kế hoạch 2b);
- bản đồ 2 km và đánh giá Google (2b);
- trang "bằng lái" và "điểm đi chơi": đây là cẩm nang, viết bằng CMS đã có;
- xóa bài;
- trang mới trên menu chính (chỉ thêm ở chân trang).

## Global Constraints

Mọi ràng buộc chung của Phase 1 và kế hoạch 1 vẫn giữ:

- **Ngôn ngữ:** tài liệu tiếng Việt, code tiếng Anh. i18n ở cả A1, A2 và A3: api trả `code`, giao diện dịch.
- **TypeScript:** strict, không `any`, không `eslint-disable`.
- **Cấu trúc code:**
  - không barrel;
  - tách `thing.tsx`, `use-thing.ts`, `thing.module.css`;
  - CSS thuần với token.
- **Xong là:** có test cho mọi thay đổi; một task chỉ xong khi qua lint, typecheck, test và build.
- **Commit:** Conventional Commits; tiêu đề ≤ 100 ký tự, chữ đầu viết thường; mỗi dòng body ≤ 100 ký tự.
- **Dữ liệu:**
  - nhật ký thao tác ghi trong cùng transaction;
  - migration chỉ mở rộng;
  - chỉ dùng dữ liệu giả;
  - ghim chính xác phiên bản phụ thuộc.

Chép từ spec:

- **§6.5:** "Loại nội dung trong CMS: cẩm nang (…), hỏi đáp, điều khoản thuê xe 6 thứ tiếng (có ghi bản ký là bản Việt–Anh), giới thiệu, chính sách bảo mật, mô tả dòng xe."
- **§6.5:** "Xe mới lên web ngay: khi dòng xe chưa có mô tả, web dùng một câu mẫu ghép từ thông số, đã dịch sẵn 6 thứ tiếng." Câu này đã có: `apps/web/src/lib/bikes/model-summary.ts`.
- **§6.5:** "Bản dịch thiếu: trang chỉ có ở các thứ tiếng đã đăng. Thứ tiếng chưa có thì trả 404 và không có trong sitemap hay hreflang."
- **§6.5:** quyền: chủ tiệm viết, sửa và đăng mọi thứ tiếng; người viết chỉ làm bản nháp.
- **§6.6.1:** "Hỏi đáp, cẩm nang, giới thiệu, liên hệ, chính sách bảo mật: Từ CMS"; "Điều khoản thuê xe: 6 thứ tiếng"; "Chi tiết dòng xe: Thêm mô tả từ CMS".
- **§6.6.2:** mọi đường dẫn có tiền tố ngôn ngữ. Ngoài cẩm nang, mọi trang có cùng đoạn đường dẫn tiếng Anh ở mọi thứ tiếng (`apps/web/src/config/routes.ts`).
- **§6.6.4:** "Hiện tối đa 2 app: WhatsApp luôn có, cộng một app theo ngôn ngữ của trang (…). Chủ tiệm đổi được trong A2, và bật/tắt từng kênh."
- **§6.6.6:** mỗi trang có title, meta description, canonical, hreflang, Open Graph, Twitter card. Sitemap có alternate. "Người làm có thể thêm BreadcrumbList và FAQPage."
- **§6.6.8:** WCAG 2.2 AA; Lighthouse Accessibility 100 trên mobile.
- **§4.1:** mọi loại trang công khai đạt mốc; Lighthouse CI chặn merge khi trượt.
- **§6.7:** A2 ưu tiên điện thoại 375 px.

## Quyết định của kế hoạch này (đề xuất của Claude, spec không nói)

- **Thân bài chỉ được mở rộng:**
  - mỗi đợt phát hành có một file mẫu thân bài trong `packages/contracts/src/testing/`, chứa mọi loại khối và định dạng có ở đợt đó;
  - test bắt mọi file mẫu phải parse được, và parse xong giữ nguyên;
  - không bao giờ sửa hay xóa một file mẫu.
- **Thân bài đã lưu không còn khớp schema:**
  - A3 trả `body: null` cho tab đó, thay vì 500;
  - A2 mở tab với thân bài trống, kèm một dòng cảnh báo;
  - lưu thì thay thân bài; gỡ khỏi web vẫn làm được.
- **Đích của bài:**
  - `kind` có thêm `PAGE` và `MODEL`;
  - `SITE_PAGES = ['ABOUT', 'CONTACT', 'FAQ', 'TERMS', 'PRIVACY']`;
  - `PAGE` cần `page`; `MODEL` cần `modelId`;
  - mỗi trang và mỗi dòng xe có tối đa một bài. Tạo bài thứ hai thì A3 trả `409 CONFLICT_ARTICLE_EXISTS`.
- **Quy tắc theo loại** (`ARTICLE_KIND_RULES`):

  | Loại    | Slug  | Tiêu đề khi đăng | Ghi chú                                      |
  | ------- | ----- | ---------------- | -------------------------------------------- |
  | `GUIDE` | cần   | cần              | như kế hoạch 1                               |
  | `PAGE`  | không | cần              | tiêu đề là H1 của trang                      |
  | `MODEL` | không | không            | H1 là tên dòng xe; A2 ẩn ô tiêu đề và ô slug |

  Lưu một tab không slug mà gửi slug khác rỗng thì `400`, lỗi ở ô `slug`. Phiên bản của bài không slug lưu `slug = ''`.

- **Hỏi đáp:**
  - mỗi tiêu đề cấp 2 là một câu hỏi; câu trả lời là mọi khối sau nó, cho tới tiêu đề cấp 2 kế tiếp;
  - các khối đứng trước câu hỏi đầu tiên là đoạn mở đầu;
  - đăng trang FAQ khi chưa có tiêu đề cấp 2 nào thì báo `QUESTION_REQUIRED` ở ô `body`.
  - Trên A1, mỗi câu là một `<details>`, mở tại chỗ, không cần JS. Trang có JSON-LD `FAQPage`, bỏ qua câu có trả lời rỗng.
- **Liên hệ:**
  - bài CMS hiện trước;
  - sau đó A1 tự hiện thông tin của tiệm lấy từ `/public/site`: địa chỉ, link "Mở trong Google Maps", điện thoại, email, giờ mở cửa và các app chat đang bật;
  - nhờ vậy bài viết không phải chép lại số điện thoại hay địa chỉ;
  - link bản đồ là `https://www.google.com/maps/search/?api=1&query=<địa chỉ>`, không cần khóa API.
- **Điều khoản:** trên thân bài có một dòng cố định, dịch sẵn 6 thứ tiếng: "Bản bạn ký tại tiệm là bản song ngữ Việt–Anh."
- **Bảo mật:** bài CMS nếu đã đăng ở thứ tiếng đó. Không có thì dùng trang tối thiểu có sẵn (`features/site/components/privacy-page`). Sitemap luôn có `/privacy` ở cả 6 thứ tiếng.
- **Mô tả dòng xe:**
  - có mô tả thì đoạn dẫn của trang là trường "mô tả cho Google" của bài, và thân bài nằm trong mục "Giới thiệu" dưới bảng giá;
  - chưa có thì giữ câu ghép từ thông số;
  - A3 tìm dòng xe theo `modelId`, nên đổi slug của dòng xe không làm mất mô tả.
- **Chân trang** có link tới 5 trang. Mỗi link chỉ hiện ở thứ tiếng đã đăng trang đó; `/privacy` luôn hiện.
- **Bộ chọn ngôn ngữ:** đổi sang thứ tiếng chưa có trang đó thì về trang chủ (trừ `/privacy`).
- **A2:**
  - trang Nội dung (`ADM-CMS01`) có 3 mục theo thứ tự: Trang, Cẩm nang, Mô tả dòng xe. Mục Trang luôn có 5 dòng; mục Mô tả dòng xe có một dòng cho mỗi dòng xe đang dùng, cộng các dòng xe đã ngừng mà có bài;
  - dòng chưa có bài thì mở `/content/new?page=ABOUT` hay `/content/new?model=<id>`.
- **App chat thứ hai:**
  - cài đặt `secondApps: Record<SiteLocale, ChatApp>`, không được là WhatsApp;
  - chưa cài thì theo bảng §6.6.4 (`DEFAULT_SECOND_APP`);
  - app chọn mà đang tắt thì web lấy app bật kế tiếp, như hiện nay.

## Review Focus

1. **Trang đã đăng tiếng Việt nhưng chưa đăng tiếng Anh:**
   - `/en/about` trả 404;
   - chân trang tiếng Anh không có link "About";
   - từ `/vi/about` đổi sang tiếng Anh thì về `/en`;
   - sitemap và hreflang không có `/en/about`.
2. **Chủ tiệm gỡ bài bảo mật của một thứ tiếng:** `/privacy` của thứ tiếng đó hiện trang tối thiểu, không bao giờ 404.
3. **Hai người cùng bấm "Viết" cho trang Giới thiệu:**
   - người sau nhận `409 CONFLICT_ARTICLE_EXISTS`;
   - A2 báo lỗi đã dịch và tải lại danh sách;
   - DB không có hai bài.
4. **Hỏi đáp có đoạn mở đầu, có tiêu đề cấp 3 trong câu trả lời, và có câu hỏi trả lời rỗng:**
   - đoạn mở đầu nằm trên danh sách câu hỏi;
   - tiêu đề cấp 3 vẫn nằm trong câu trả lời;
   - câu trả lời rỗng vẫn hiện câu hỏi, nhưng không có trong JSON-LD.
5. **App thứ hai của tiếng Hàn đổi sang LINE trong khi LINE đang tắt:** trang `/ko` hiện WhatsApp và app bật kế tiếp, không có nút trống.

Mỗi dòng có test ở task sở hữu nó: dòng 1 và 2 ở Task 6, dòng 3 ở Task 2 và Task 4, dòng 4 ở Task 6, dòng 5 ở Task 8.

## File structure

```
packages/contracts/src/
  articles.ts (đích, quy tắc theo loại, trang, publishProblems theo đích)
  article-body.ts (bodyHasQuestion), public-articles.ts (page, modelSlug), errors.ts
  chat.ts (SECOND_APP_CHOICES, secondAppsSchema, resolveSecondApps), settings.ts, public-site.ts
  testing/article-body-2026-12.json, article-body.compat.test.ts
apps/api/prisma/
  schema.prisma; migrations …_article_kinds, …_article_targets, …_chat_second_apps
apps/api/src/modules/
  articles/{articles.rules.ts, articles.service.ts, articles.controller.ts,
    article-publishing.service.ts, public-articles.service.ts}
  settings/settings.service.ts, public-site/public-site.service.ts
apps/admin/src/features/
  content/model/{use-article-targets.ts, target-from-search.ts (+ .test), use-article-editor.ts}
  content/components/content-page/{content-page.tsx, target-rows.tsx, …}
  content/components/translation-tab/translation-tab.tsx, article-editor-page/*
  settings/components/chat-settings-page/second-app-fields.tsx, settings/model/use-chat-settings-form.ts
apps/web/src/
  config/routes.ts
  lib/api/articles-data.ts, lib/articles/{faq-sections.ts, preview-path.ts, plain-text.ts}
  lib/i18n/language-targets.ts, lib/seo/{structured-data.ts, page-paths.ts}, lib/site/maps-link.ts
  app/[locale]/{about,contact,faq,terms,privacy}/page.tsx, app/api/preview/route.ts, app/sitemap.ts
  features/articles/components/{site-article-page, faq-body, shop-contact}/
  features/bikes/components/bike-detail-page/*, components/layout/site-footer/*
  lib/chat/chat-buttons.ts
docs/phases/phase-2/{README.md, F2.03-trang-noi-dung.md, F2.04-app-chat-theo-ngon-ngu.md}
```

---

### Task 1: Thân bài chỉ mở rộng, và A2 mở được thân bài hỏng

**Files:**

- Create:
  - `packages/contracts/src/testing/article-body-2026-12.json`;
  - `packages/contracts/src/article-body.compat.test.ts`.
- Modify:
  - `packages/contracts/src/article-body.ts` (comment quy tắc ở đầu `articleBodySchema`);
  - `packages/contracts/src/articles.ts`: `articleTranslationSchema.body` thành `articleBodySchema.nullable()`;
  - `apps/api/src/modules/articles/articles.rules.ts` (`toTranslation`);
  - `apps/admin/src/features/content/model/{editor-values.ts, use-article-editor.ts}`;
  - `apps/admin/src/features/content/components/translation-tab/translation-tab.tsx`;
  - `apps/admin/src/i18n/messages/vi.json`.
- Test:
  - `apps/api/test/articles.e2e-spec.ts`;
  - `apps/admin/src/features/content/components/article-editor-page/article-editor-page.test.tsx`.

**Interfaces:**

- **File mẫu:**
  - `article-body-2026-12.json` là một doc có mọi khối của kế hoạch 1:
    - đoạn văn, tiêu đề cấp 2 và 3;
    - danh sách chấm và số lồng 3 cấp, có `start`;
    - ô lưu ý `info` và `warning`, có ảnh bên trong;
    - ảnh có chú thích, và ảnh có `alt` rỗng;
    - chữ đậm, chữ nghiêng, link `https`, `mailto:`, `tel:` và `/`;
    - xuống dòng;
    - `shopValue` của một khóa `MODEL_*` và của `OPENING_HOURS`.
  - Đầu `articleBodySchema` có comment: "Only add to this schema; stored drafts and versions must keep parsing. Each release adds a body under testing/; never edit or delete one."
- **`toTranslation`:** đọc thân bài bằng `parseStoredBody(row.body)`. Khi kết quả là `null`, gọi `Logger.warn` kèm id bài và ngôn ngữ, không kèm nội dung.
- **A2, tab có `body: null`:**
  - giá trị đầu của form là `EMPTY_ARTICLE_BODY`;
  - trên trình soạn có `role="alert"` với `content.bodyUnreadable`;
  - nút "Xem thử" và "Đăng" vẫn hiện như mọi tab. A3 tự trả `422` cho tới khi lưu.

- [ ] **Step 1: Viết test:**
  - **contracts, "every released body still parses unchanged":** với mỗi file `testing/article-body-*.json`, `articleBodySchema.parse(file)` bằng đúng `file` (`toEqual`).
  - **e2e, "opens and unpublishes an article whose stored body no longer parses":**
    - đăng tab `en` của một bài;
    - ghi thẳng `{ type: 'doc', content: [{ type: 'codeBlock' }] }` vào cột `body` của tab đó bằng Prisma;
    - `GET /articles/:id` → `200`, tab `en` có `body: null`;
    - `POST …/en/unpublish` → `200`;
    - `PUT …/en` với thân bài hợp lệ → `200`, và `GET` lại thấy thân bài mới.
  - **A2, "starts an unreadable body empty and says so":**
    - MSW trả một tab `body: null`;
    - trang hiện alert `bodyUnreadable`;
    - gõ một đoạn rồi lưu thì request `PUT` mang thân bài mới.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/contracts test`, rồi e2e của api và test của admin. Expected: test contracts PASS ngay (file mẫu khớp schema hiện tại); e2e và A2 FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces. Không đổi đường khôi phục phiên bản (`restorableBody`).
- [ ] **Step 4: Chạy lại.** Lệnh:

  ```bash
  pnpm --filter @motorent/contracts lint && pnpm --filter @motorent/contracts typecheck \
    && pnpm --filter @motorent/contracts test && pnpm --filter @motorent/contracts build
  cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build
  cd ../admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build
  ```

  Expected: PASS.

- [ ] **Step 5: Commit** — `fix(content): open a tab whose stored body no longer parses, pin bodies as expand-only`

---

### Task 2: Đích của bài trong contracts, DB và A3 (tạo, đọc, lưu)

**Files:**

- Modify:
  - `packages/contracts/src/{articles.ts, errors.ts}` (+ `articles.test.ts`);
  - `apps/api/prisma/schema.prisma`;
  - `apps/api/src/modules/articles/{articles.rules.ts, articles.service.ts, articles.controller.ts}`;
  - `apps/admin/src/features/content/model/{use-article-editor.ts, articles-query.ts}`, `content-page/use-content-page.ts` (chỉ để A2 vẫn build: gửi `target: { kind: 'GUIDE' }`, đọc `target` thay cho `kind`).
- Create:
  - migration `20261222100000_article_kinds`;
  - migration `20261222100100_article_targets`.
- Test: `apps/api/test/articles.e2e-spec.ts`, `apps/api/test/writer.e2e-spec.ts`.

**Interfaces:**

- **contracts `articles.ts`:**
  - `ARTICLE_KINDS = ['GUIDE', 'PAGE', 'MODEL'] as const`;
  - `SITE_PAGES = ['ABOUT', 'CONTACT', 'FAQ', 'TERMS', 'PRIVACY'] as const`, `SitePage`, `sitePageSchema`;
  - `ARTICLE_KIND_RULES: Record<ArticleKind, { slug: boolean; title: boolean }>` theo bảng ở trên;
  - `articleTargetSchema = z.discriminatedUnion('kind', [{ kind: 'GUIDE' }, { kind: 'PAGE', page }, { kind: 'MODEL', modelId: entityId }])`, `ArticleTarget`;
  - `createArticleRequestSchema = { target: ArticleTarget, locale, draft }` (bỏ `kind`);
  - `articleSchema` và `articleListItemSchema`: thay `kind` bằng `target: ArticleTarget`, thêm `modelName: string | null` (tên dòng xe khi đích là `MODEL`);
  - `articleTargetsSchema = { pages: { page, articleId: string | null }[], models: { modelId, name, retired: boolean, articleId: string | null }[] }`. `pages` theo thứ tự `SITE_PAGES`; `models` theo tên.
- **contracts `errors.ts`:** `CONFLICT_ARTICLE_EXISTS`.
- **Nhật ký:** `after` của `ARTICLE_CREATED` ghi `target` thay cho `kind`.
- **Prisma:**
  - `enum ArticleKind { GUIDE PAGE MODEL }`; `enum SitePage { ABOUT CONTACT FAQ TERMS PRIVACY }`;
  - `Article.page SitePage? @unique`;
  - `Article.modelId String? @unique @map("model_id")`, quan hệ tới `BikeModel` với `onDelete: Restrict`.
- **Migration:**
  - migration thứ nhất chỉ có hai lệnh `ALTER TYPE "ArticleKind" ADD VALUE`, vì Postgres không cho dùng giá trị enum mới trong cùng transaction;
  - migration thứ hai tạo enum `SitePage`, hai cột, hai unique index, khóa ngoại, và ràng buộc `articles_target_check`:

    ```sql
    CHECK ((kind = 'PAGE') = (page IS NOT NULL) AND (kind = 'MODEL') = (model_id IS NOT NULL))
    ```

- **A3:**
  - `ArticlesService.create(actorId, input)` ghi `page` và `modelId` theo đích. Khi đích là `MODEL`: dòng xe không có thì trả `404 NOT_FOUND`.
  - Lỗi `P2002` khi đích là `PAGE` hay `MODEL` là `409 CONFLICT_ARTICLE_EXISTS` (bản nháp của loại không slug thì không có slug để trùng). Khi đích là `GUIDE` thì vẫn là `CONFLICT_SLUG_TAKEN`.
  - `ArticlesService.targets(): Promise<ArticleTargets>`, route `GET /api/v1/articles/targets`, cùng quyền đọc `Article`. Khai báo route này trước `GET :id`.
  - `saveDraftIn`: loại không slug mà nhận `slug !== ''` thì trả `400` với lỗi ở ô `slug`; slug lưu `null`.
  - `toArticle` và `toListItem` trả `target` và `modelName`.

- [ ] **Step 1: Viết test:**
  - **contracts:**
    - `articleTargetSchema`: `{ kind: 'PAGE' }` thiếu `page` → lỗi; `{ kind: 'MODEL', modelId }` → được;
    - `ARTICLE_KIND_RULES.MODEL` là `{ slug: false, title: false }`.
  - **e2e:**
    - **"creates one article per page and per model"**: tạo `PAGE/ABOUT` → `201`; tạo lần hai → `409 CONFLICT_ARTICLE_EXISTS`; tạo `MODEL` cho một dòng xe → `201`; `MODEL` với id không có → `404`.
    - **"refuses two articles for one page at once"**: gửi hai request tạo `PAGE/FAQ` cùng lúc (`Promise.all`) → một `201` và một `409`; DB còn đúng một bài có `page = 'FAQ'`.
    - **"keeps pages and model descriptions without a slug"**: lưu tab `vi` của `PAGE/ABOUT` với `slug: 'about'` → `400`, ô `slug`; với `slug: ''` → `200`.
    - **"lists the targets"**: `GET /articles/targets` → 5 trang theo `SITE_PAGES`, `ABOUT` có `articleId`; dòng xe đã ngừng chỉ có mặt khi đã có bài.
    - **writer:** người viết tạo được `PAGE/TERMS` và đọc được `GET /articles/targets`; nhân viên nhận `403`.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
  - Tạo migration bằng `prisma migrate diff`, rồi tách tay thành hai file như trên. Thêm `CHECK` bằng tay.
  - A2 chỉ sửa đủ để build và để các test hiện có qua.
- [ ] **Step 4: Chạy lại.** Lệnh như Step 4 của Task 1. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): pages and model descriptions as article targets`

---

### Task 3: A3 — đăng, xem thử và route công khai theo đích

**Files:**

- Modify:
  - `packages/contracts/src/{articles.ts, article-body.ts, public-articles.ts}` (+ test);
  - `apps/api/src/modules/articles/{article-publishing.service.ts, public-articles.service.ts}`.
- Test: `apps/api/test/articles.e2e-spec.ts`, `apps/api/test/public-articles.e2e-spec.ts`.

**Interfaces:**

- `bodyHasQuestion(body: ArticleBody): boolean`: có ít nhất một `heading` cấp 2 ở cấp ngoài cùng.
- **`PUBLISH_PROBLEM_CODES` có thêm `QUESTION_REQUIRED`.**
- **`publishProblems(draft, target: ArticleTarget): PublishProblem[]`:**
  - chỉ đòi slug khi `ARTICLE_KIND_RULES[kind].slug`;
  - chỉ đòi tiêu đề khi `.title`;
  - đích `PAGE/FAQ` không có câu hỏi thì thêm `{ field: 'body', code: 'QUESTION_REQUIRED' }`.
- **Đăng:** chỉ kiểm slug trùng khi đích là `GUIDE`. Phiên bản của bài không slug lưu `slug: ''`.
- **Xem thử:** chỉ đòi slug khi đích là `GUIDE`. Thiếu tiêu đề chỉ là lỗi khi `.title`.
- **`publicArticleEntrySchema`:**
  - thêm `page: SitePage | null` và `modelSlug: string | null` (slug hiện tại của dòng xe);
  - `slug` là `''` với bài không slug;
  - `formerSlugs` là `[]`.
- **`GET /public/articles`** không có `kind` thì trả mọi loại. Không trả mô tả của dòng xe đã ngừng hay đã ẩn khỏi web; dùng cùng điều kiện "lên web" với `/public/bike-models`.
- **Xem thử** (`GET /public/article-previews/:token`): trả kèm `page` và `modelSlug`.

- [ ] **Step 1: Viết test:**
  - **contracts:**
    - `publishProblems` của bản nháp `MODEL` thiếu tiêu đề và slug → `[]` (khi mô tả và thân bài đủ);
    - `PAGE/FAQ` chỉ có đoạn văn → có `QUESTION_REQUIRED`;
    - `PAGE/FAQ` có một tiêu đề cấp 2 → không có.
  - **e2e:**
    - **"publishes a page without a slug"**: đăng tab `en` của `PAGE/ABOUT` → `200`. `GET /public/articles` có mục `{ page: 'ABOUT', slug: '', modelSlug: null }`, và `GET /public/articles/:id/en` → `200`.
    - **"publishes a model description and follows the model's slug"**:
      - đăng mô tả `MODEL` → mục có `modelSlug` bằng slug của dòng xe;
      - đổi slug dòng xe → mục có slug mới;
      - cho dòng xe ngừng → mục biến mất.
    - **"asks a FAQ for a question"**: đăng `PAGE/FAQ` chỉ có đoạn văn → `422`, có `QUESTION_REQUIRED`.
    - **"previews a page without a slug"**: `POST …/vi/preview` cho `PAGE/TERMS` có tiêu đề → `200`; đọc token → `page: 'TERMS'`.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: contracts và api như Step 4 của Task 1. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): publish, preview and list pages and model descriptions`

---

### Task 4: A2 — trang Nội dung theo mục, trình soạn theo đích

**Files:**

- Create:
  - `apps/admin/src/features/content/model/use-article-targets.ts`;
  - `apps/admin/src/features/content/model/target-from-search.ts` (+ `.test.ts`);
  - `apps/admin/src/features/content/components/content-page/target-rows.tsx`.
- Modify:
  - `apps/admin/src/features/content/api/articles-api.ts`;
  - `apps/admin/src/features/content/model/{articles-query.ts, use-article-editor.ts, use-translation-form.ts, publish-problems.ts}`;
  - `apps/admin/src/features/content/components/{content-page/*, translation-tab/*, article-editor-page/*}`;
  - `apps/admin/src/testing/{article-fixtures.ts, msw/handlers.ts}`, `apps/admin/src/i18n/messages/vi.json`.
- Test: `content-page.test.tsx`, `article-editor-page.test.tsx`, `target-from-search.test.ts`.

**Interfaces:**

- `articlesApi.targets(): Promise<ArticleTargets>`; `ARTICLE_TARGETS_KEY = ['articles', 'targets']`; `useArticleTargets()`.
- **Danh sách bài:** `articleListKey()` không theo loại; `useArticleList()` đọc `GET /articles`.
- **`targetFromSearch(search: URLSearchParams): ArticleTarget | null`:**
  - không có tham số → `{ kind: 'GUIDE' }`;
  - `page=ABOUT` → `PAGE`;
  - `model=<id>` → `MODEL`;
  - trang lạ, có cả `page` lẫn `model`, hay `model` rỗng → `null`, và trang soạn hiện màn "không tìm thấy" có sẵn.
- **Trang Nội dung có 3 mục:**
  - **Trang:** 5 dòng theo `SITE_PAGES`, mỗi dòng có tên trang và chip từng thứ tiếng, hoặc chữ "Chưa viết";
  - **Cẩm nang:** danh sách hiện có, nút "Viết cẩm nang";
  - **Mô tả dòng xe:** tên dòng xe và chip; dòng xe đã ngừng có nhãn "Đã ngừng".
  - Dòng đã có bài mở `/content/:id`; dòng chưa có bài mở `/content/new?…`.
- **Trình soạn:**
  - đọc đích từ bài, hoặc từ `targetFromSearch` khi tạo mới;
  - tiêu đề trang soạn là tên trang hay tên dòng xe;
  - ẩn ô slug khi `!ARTICLE_KIND_RULES[kind].slug`, ẩn ô tiêu đề khi `!.title`;
  - trang FAQ có gợi ý dưới ô thân bài: `content.faqHint`;
  - `409 CONFLICT_ARTICLE_EXISTS` khi tạo: hiện lỗi đã dịch, làm mới `ARTICLE_TARGETS_KEY` và danh sách, rồi về `/content`.
- **`vi.json`:**
  - `content.sections.{pages, guides, models}`;
  - `content.pages.{ABOUT, CONTACT, FAQ, TERMS, PRIVACY}`;
  - `content.notWritten`, `content.writeGuide`, `content.retired`, `content.faqHint`;
  - lỗi `CONFLICT_ARTICLE_EXISTS`; lỗi đăng `QUESTION_REQUIRED`.
  - Test phủ tiếng Việt có sẵn (`vi-coverage.test.ts`) phải qua.

- [ ] **Step 1: Viết test:**
  - **`target-from-search`:** đủ 5 trường hợp ở Interfaces.
  - **content-page, "shows the three sections":** MSW trả targets có `ABOUT` đã viết và 1 dòng xe chưa viết. Kiểm:
    - 5 dòng trang, theo thứ tự;
    - `ABOUT` link tới `/content/<id>`, `CONTACT` link tới `/content/new?page=CONTACT`;
    - dòng xe link tới `/content/new?model=<id>`.
  - **editor:**
    - **"hides slug and title for a model description"**: mở `/content/new?model=m1` → không có ô slug, không có ô tiêu đề; tiêu đề trang soạn là tên dòng xe;
    - **"creates a page with its target"**: `/content/new?page=TERMS`, gõ rồi lưu → body của `POST /articles` có `target: { kind: 'PAGE', page: 'TERMS' }`;
    - **"sends the second writer back to the list"**: `POST` trả `409 CONFLICT_ARTICLE_EXISTS` → hiện lỗi đã dịch và về `/content`;
    - **"translates a FAQ without questions"**: đăng trả `422` có `QUESTION_REQUIRED` → lỗi hiện ở ô thân bài.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/admin test`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces. Mục Cẩm nang giữ nguyên giao diện hiện có. Điện thoại 375 px: mỗi dòng xuống hàng như thẻ hiện nay.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): write the site's pages and model descriptions`

---

### Task 5: A1 — đọc mọi loại bài, xem thử theo đích

**Files:**

- Create:
  - `apps/web/src/lib/articles/preview-path.ts` (+ `.test.ts`);
  - `apps/web/src/lib/seo/page-paths.ts`.
- Modify:
  - `apps/web/src/config/routes.ts`;
  - `apps/web/src/lib/api/articles-data.ts` (+ `.test.ts`);
  - `apps/web/src/app/api/preview/route.ts` (+ `.test.ts`);
  - `apps/web/src/testing/msw/public-api.ts`.

**Interfaces:**

- **`ROUTES`** có thêm `about: '/about'`, `contact: '/contact'`, `faq: '/faq'`, `terms: '/terms'`; `PAGE_PATHS: Record<SitePage, string>` lấy từ `ROUTES`.
- **`articles-data.ts`:**
  - `getArticleEntries(): Promise<PublicArticleEntry[]>`: một `LastGoodReader` đọc `/articles`, thay cho reader chỉ đọc cẩm nang;
  - `getGuideEntries()` và `getGuideEntriesOrThrow()` giữ tên, chỉ lọc `kind === 'GUIDE'`;
  - `getArticleEntriesOrThrow()`;
  - `getArticle` giữ (`retain`) khóa của mọi loại bài.
  - `findPageEntry(entries, page: SitePage, locale): PublicArticleEntry | undefined`.
  - `loadPage(page, locale): Promise<PublicArticle | null>`:
    - trả `null` khi trang chưa đăng ở thứ tiếng đó, hay A3 trả 404;
    - ném lỗi khi A3 chưa từng trả lời (trang lỗi);
    - riêng `PRIVACY`: chưa từng đọc được thì trả `null` (trang tối thiểu), không ném lỗi.
  - `loadPageOrPreview(page, locale)`: như `loadGuideOrPreview`. Bản nháp được dùng khi `draft.page === page` và đúng thứ tiếng.
  - `loadModelDescription(modelSlug, locale): Promise<PublicArticle | null>`: không bao giờ ném lỗi. A3 hỏng hay chưa từng trả lời thì trả `null` và ghi một dòng `console.warn`, vì trang dòng xe vẫn có câu ghép từ thông số. Trong chế độ nháp, bản nháp có `modelSlug` trùng thì được dùng.
- **`previewPath(article: PublicArticle): string | null`:**
  - `GUIDE` → `ROUTES.guide(slug)`;
  - `PAGE` → `PAGE_PATHS[page]`;
  - `MODEL` → `ROUTES.bike(modelSlug)`; `modelSlug` là `null` thì trả `null`.
  - `/api/preview` chuyển tới `/${locale}${path}`. Khi `null` thì trả `404` với câu đã dịch, như token hỏng.
- **`pageLanguagePaths(entries, page): LanguagePaths`:** mỗi thứ tiếng đã đăng → `PAGE_PATHS[page]`.

- [ ] **Step 1: Viết test:**
  - **articles-data:**
    - **"finds a page in the list of every kind"**: MSW trả mục `ABOUT/vi` và một cẩm nang → `loadPage('ABOUT', 'vi')` trả bài, `loadPage('ABOUT', 'en')` trả `null` mà không gọi `/articles/:id/en`;
    - `getGuideEntries()` không có mục `ABOUT`;
    - **"falls back for privacy when the api never answered"**: `/articles` trả 503 → `loadPage('PRIVACY', 'en')` trả `null`, `loadPage('ABOUT', 'en')` ném lỗi;
    - **"never breaks a model page"**: `/articles` trả 503 → `loadModelDescription('e2e-evo', 'en')` trả `null`.
  - **preview-path:** đủ 3 loại, và `MODEL` có `modelSlug: null`.
  - **route xem thử:** token của `PAGE/TERMS` tiếng Pháp → chuyển tới `/fr/terms`.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/web test`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/web && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): read every kind of article and preview pages and model descriptions`

---

### Task 6: A1 — trang giới thiệu, liên hệ, hỏi đáp, điều khoản và bảo mật

**Files:**

- Create:
  - `apps/web/src/app/[locale]/{about,contact,faq,terms}/page.tsx` (+ test cho `faq` và `terms`);
  - `apps/web/src/features/articles/components/site-article-page/{site-article-page.tsx, site-article-page.module.css}` (+ test);
  - `apps/web/src/features/articles/components/faq-body/{faq-body.tsx, faq-body.module.css}` (+ test);
  - `apps/web/src/features/articles/components/shop-contact/{shop-contact.tsx, shop-contact.module.css}` (+ test);
  - `apps/web/src/lib/articles/faq-sections.ts` (+ test);
  - `apps/web/src/lib/articles/plain-text.ts` (+ test);
  - `apps/web/src/lib/site/maps-link.ts` (+ test).
- Modify:
  - `apps/web/src/app/[locale]/privacy/page.tsx`, `apps/web/src/app/[locale]/layout.tsx`;
  - `apps/web/src/app/sitemap.ts` (+ test);
  - `apps/web/src/components/layout/site-footer/*`;
  - `apps/web/src/lib/i18n/language-targets.ts`, `components/layout/language-picker/*` (+ test);
  - `apps/web/src/lib/seo/structured-data.ts` (+ test);
  - `apps/web/messages/{en,vi,ko,zh,ja,fr}.json`.

**Interfaces:**

- **`SiteArticlePage({ article, photos, locale, children? })`:**
  - H1 là `article.title`;
  - thân bài dùng `ArticleBody` có sẵn;
  - `children` nằm sau thân bài;
  - có `PreviewBanner` khi `article.preview`.
- **`faqSections(body: ArticleBody): { intro: ArticleBlock[]; items: { question: string; answer: ArticleBlock[] }[] }`:**
  - tách theo tiêu đề cấp 2 ở cấp ngoài cùng;
  - `question` là chữ của tiêu đề (bỏ định dạng; `shopValue` trong tiêu đề hiện bằng chữ đã định dạng).
- **`plainText(blocks, values: (ref: ShopValueRef) => string): string`:** nối chữ của đoạn văn, danh sách và ô lưu ý, mỗi khối một dòng; bỏ ảnh.
- **`FaqBody`:**
  - đoạn mở đầu render bằng `ArticleBody`;
  - mỗi mục là `<details>` với `<summary>` chứa câu hỏi (ở dạng `h2`), và câu trả lời render bằng `ArticleBody`.
- **`faqPage(items: { question: string; answer: string }[])`** trong `structured-data.ts`: trả `FAQPage` với `mainEntity` là các `Question` có `acceptedAnswer.text`; bỏ mục có `answer` rỗng.
- **`ShopContact({ site, locale })`:**
  - địa chỉ, kèm link `mapsSearchUrl(site.address)` mở tab mới với `rel="noopener noreferrer"`;
  - điện thoại `tel:`, email `mailto:`, giờ mở cửa;
  - các app chat đang bật, theo `chatButtons`.
  - Phần nào trống thì bỏ. Tách phần hiển thị giờ mở cửa và liên hệ đang có trong `site-footer` thành component dùng chung, không chép lại.
- **`mapsSearchUrl(address: string): string`:** `https://www.google.com/maps/search/?api=1&query=` + `encodeURIComponent(address)`.
- **Trang `about`, `contact`, `faq`, `terms`:**
  - đọc bằng `loadPageOrPreview`; `null` thì `notFound()`;
  - metadata qua `sitePageMetadata` với `languagePaths` từ `pageLanguagePaths`; bản nháp có `noindex` như cẩm nang;
  - có `BreadcrumbList` (Trang chủ → trang);
  - `terms` có `pages.terms.signedNote` trên thân bài;
  - `contact` có `ShopContact` sau thân bài;
  - `faq` dùng `FaqBody` và có JSON-LD `faqPage`.
- **`privacy`:** `loadPageOrPreview('PRIVACY', locale)`. Có bài thì `SiteArticlePage`; `null` thì `PrivacyPage` hiện có. Metadata theo nguồn đang dùng.
- **Chân trang:** `SiteFooter` nhận `livePages: SitePage[]` từ layout. Link theo thứ tự `SITE_PAGES`; `PRIVACY` luôn có. Nhãn là `nav.pages.<PAGE>`.
- **Bộ chọn ngôn ngữ:**
  - `LanguageTargets.pageLocales: Record<SitePage, Locale[]>`;
  - `pathInLanguage` với đường dẫn của một trang: thứ tiếng đích không có trang thì về `ROUTES.home`, trừ `/privacy`.
- **Sitemap:**
  - `/privacy` ở mọi thứ tiếng như cũ;
  - 4 trang còn lại chỉ ở thứ tiếng đã đăng, kèm alternate của những thứ tiếng đó.
- **Messages 6 thứ tiếng:** `nav.pages.{ABOUT, CONTACT, FAQ, TERMS, PRIVACY}`, `pages.terms.signedNote`, `pages.contact.{openMap, chatHeading}`. Câu mới nằm trong danh sách nhờ người bản ngữ đọc (F2.03).

- [ ] **Step 1: Viết test:**
  - **faq-sections, "splits questions and keeps the rest":**
    - một đoạn mở đầu, H2 "Q1" + đoạn + H3 + đoạn, H2 "Q2" không có gì, H2 "Q3" + danh sách;
    - kết quả: `intro` dài 1;
    - `items[0].answer` có H3;
    - `items[1].answer` là `[]`;
    - có 3 mục.
  - **structured-data:** `faqPage` của 3 mục, trong đó một mục trả lời rỗng → `mainEntity` dài 2.
  - **faq-body:** render đủ 3 `<details>`, câu trả lời của Q1 có `h3`.
  - **maps-link:** địa chỉ có dấu và ký tự `&` được mã hóa đúng.
  - **shop-contact:** thiếu email và giờ mở cửa → không có hai dòng đó; link bản đồ có `target="_blank"`.
  - **site-footer:** `livePages = ['ABOUT']` → có link About và Privacy, không có link Contact.
  - **language-targets:** `pathInLanguage('/about', 'en', targets)` khi `ABOUT` chỉ có `vi` → `/`; `pathInLanguage('/privacy', 'en', …)` → `/privacy`.
  - **sitemap:** `ABOUT` chỉ có `vi` → sitemap có `/vi/about` và không có `/en/about`; `/en/privacy` vẫn có.
  - **trang `privacy`:** có bài `PRIVACY/en` → H1 là tiêu đề bài; không có → H1 của `PrivacyPage`.
  - **trang `terms`:** có `signedNote` ở trên thân bài.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/web test`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
  - `<details>` và `<summary>` cần style focus và tương phản đạt WCAG 2.2 AA ở cả hai chế độ sáng và tối.
  - Mở và đóng không gây CLS.
- [ ] **Step 4: Chạy lại.** Lệnh như Step 4 của Task 5. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): about, contact, FAQ, terms and privacy pages from the CMS`

---

### Task 7: A1 — mô tả dòng xe từ CMS

**Files:**

- Modify:
  - `apps/web/src/app/[locale]/bikes/[slug]/page.tsx`;
  - `apps/web/src/features/bikes/components/bike-detail-page/{bike-detail-page.tsx, use-bike-detail.ts, bike-detail-page.module.css}` (+ test);
  - `apps/web/messages/{en,vi,ko,zh,ja,fr}.json` (`bikes.aboutHeading`).

**Interfaces:**

- **`BikeDetailPage`** nhận thêm `description: PublicArticle | null` và `photos` của bài.
  - Có mô tả: đoạn dẫn là `description.description`, và có mục `h2` `bikes.aboutHeading` chứa `ArticleBody` sau bảng giá.
  - Không có: đoạn dẫn là `modelSummary(...)` như hiện nay, và không có mục "Giới thiệu".
- **Route:** gọi `loadModelDescription(model.slug, locale)` song song với dữ liệu hiện có. Metadata `description` theo cùng quy tắc.

- [ ] **Step 1: Viết test:**
  - **"shows the CMS description when there is one"**: đoạn dẫn là mô tả của bài, có heading "About this bike" (bản `en`), thân bài hiện ra.
  - **"keeps the spec sentence without one"**: đoạn dẫn là câu của `modelSummary`, không có heading đó.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** Lệnh như Step 4 của Task 5. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): model descriptions from the CMS on the bike pages`

---

### Task 8: App chat thứ hai theo ngôn ngữ

**Files:**

- Create:
  - migration `20261222100200_chat_second_apps`;
  - `apps/admin/src/features/settings/components/chat-settings-page/second-app-fields.tsx`.
- Modify:
  - `packages/contracts/src/{chat.ts, settings.ts, public-site.ts}` (+ `chat.test.ts`, `settings.test.ts`);
  - `apps/api/prisma/schema.prisma`;
  - `apps/api/src/modules/settings/settings.service.ts`;
  - `apps/api/src/modules/public-site/public-site.service.ts`;
  - `apps/admin/src/features/settings/{model/use-chat-settings-form.ts, components/chat-settings-page/chat-settings-form.tsx}`, `apps/admin/src/i18n/messages/vi.json`;
  - `apps/web/src/lib/chat/chat-buttons.ts` (+ test), `apps/web/src/testing/chat-fixtures.ts`.
- Test:
  - `apps/api/test/settings.e2e-spec.ts`, `apps/api/test/public-site.e2e-spec.ts`;
  - `chat-settings-page.test.tsx`.

**Interfaces:**

- **contracts `chat.ts`:**
  - `SECOND_APP_CHOICES: readonly ChatApp[]` (mọi app trừ `WHATSAPP`);
  - `secondAppsSchema = z.record(z.enum(SITE_LOCALES), z.enum(SECOND_APP_CHOICES))`;
  - `resolveSecondApps(stored: unknown): Record<SiteLocale, ChatApp>`: giá trị lưu hợp lệ thì dùng, thiếu hay hỏng ở thứ tiếng nào thì lấy `DEFAULT_SECOND_APP` của thứ tiếng đó.
- **Schema cài đặt:**
  - `shopSettingsSchema` và `publicSiteSchema` có `secondApps: Record<SiteLocale, ChatApp>`;
  - `updateChatSettingsRequestSchema` có `secondApps: secondAppsSchema`.
- **Prisma:** `ShopSettings.secondApps Json? @map("second_apps")`.
- **A3:**
  - `GET /settings` và `/public/site` trả `resolveSecondApps(row.secondApps)`;
  - `PUT /settings/chat` lưu `secondApps` trong cùng nhật ký với kênh chat.
- **A2:**
  - card thứ ba "App thứ hai theo ngôn ngữ" có 6 ô chọn, nhãn là tên ngôn ngữ, mỗi ô liệt kê `SECOND_APP_CHOICES`;
  - gợi ý: "WhatsApp luôn có. Khi app chọn đang tắt, web dùng app đang bật kế tiếp."
- **A1:** `chatButtons(locale, site, prefill)` lấy app thứ hai từ `site.secondApps[locale]` thay cho `DEFAULT_SECOND_APP`. Kiểu của `site` có thêm `secondApps`.

- [ ] **Step 1: Viết test:**
  - **contracts:**
    - `secondAppsSchema` với `ko: 'WHATSAPP'` → lỗi;
    - `resolveSecondApps(null)` bằng `DEFAULT_SECOND_APP`;
    - `resolveSecondApps({ ko: 'LINE', ja: 'NOPE' })` → `ko: 'LINE'`, `ja: 'LINE'` (mặc định của `ja`), các thứ tiếng khác theo mặc định.
  - **e2e:**
    - `PUT /settings/chat` với `secondApps.ko = 'LINE'` → `GET /public/site` có `secondApps.ko = 'LINE'`;
    - `secondApps.ko = 'WHATSAPP'` → `400`.
  - **A2:** đổi ô tiếng Hàn sang LINE rồi lưu → body của `PUT` có `secondApps.ko = 'LINE'`.
  - **A1, chat-buttons:**
    - `secondApps.ko = 'LINE'` với LINE bật → `main` là WhatsApp, LINE;
    - LINE tắt → `main` là WhatsApp và app bật kế tiếp theo `CHAT_ORDER`, không có nút nào thiếu `href` (trừ WeChat).
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Migration chỉ thêm cột cho phép null.
- [ ] **Step 4: Chạy lại.** Lệnh: contracts và api như Task 1; `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`; web như Task 5. Expected: PASS.
- [ ] **Step 5: Commit** — `feat: choose each language's second chat app in A2`

---

### Task 9: Stack e2e, Lighthouse và tài liệu

**Files:**

- Modify:
  - `apps/web/e2e/{pages.spec.ts, seo.spec.ts, chat.spec.ts}`, `apps/web/e2e/support/seed.ts`;
  - `apps/admin/e2e/{content.spec.ts, site-settings.spec.ts}`;
  - `apps/web/lighthouserc.cjs`.
- Create: `docs/phases/phase-2/{F2.03-trang-noi-dung.md, F2.04-app-chat-theo-ngon-ngu.md}`.
- Modify:
  - `docs/phases/phase-2/README.md`, `docs/phases/phase-2/F2.01-cms.md`;
  - `docs/phases/README.md` nếu bảng tổng có kế hoạch của Phase 2.

**Interfaces:**

- **Seed của web:** đăng `PAGE/FAQ` (`en`, 3 câu hỏi), `PAGE/ABOUT` (chỉ `vi`), `PAGE/TERMS` (`en`), và mô tả `MODEL` của `e2e-evo` (`en`).
- **Lighthouse:** thêm `/en/faq` vào `PAGES` (loại trang mới có `<details>`).

- [ ] **Step 1: Viết test:**
  - **web:**
    - **"answers a question in place"**: `/en/faq`, bấm câu hỏi thứ hai → câu trả lời hiện ra, URL không đổi;
    - **"has pages only in their languages"**: `/vi/about` → 200; `/en/about` → 404; chân trang `/en` không có link About;
    - **"keeps a privacy page in every language"**: `/ko/privacy` → 200;
    - **"shows a model's description"**: `/en/bikes/e2e-evo` có heading "About this bike";
    - **seo:** `/en/faq` có JSON-LD `FAQPage`; sitemap có `/en/faq` và không có `/en/about`.
  - **admin:**
    - **"writes the about page"**: chủ tiệm mở Nội dung → Trang → Giới thiệu, viết tab `vi`, đăng, rồi thấy chip "Đã đăng";
    - **"picks Korean's second app"**: chọn LINE cho tiếng Hàn rồi lưu, tải lại thấy LINE.
- [ ] **Step 2: Chạy ở máy với stack.**
  - Kiểm C: còn ít nhất khoảng 10 GB trống trước khi build image.
  - Chạy stack như mục "Stack e2e" của `.github/workflows/ci.yml`, rồi `pnpm --filter @motorent/admin e2e` và `pnpm --filter @motorent/web e2e`.
  - Expected: PASS.
- [ ] **Step 3: Tài liệu:**
  - **F2.03:** trạng thái "Đang làm" cho tới khi CI của PR có Lighthouse `/en/faq` đạt; checklist theo các task; danh sách câu mới nhờ người bản ngữ đọc.
  - **F2.04:** route, màn hình, checklist.
  - **README Phase 2:** hàng 2a và 2b như bảng "Vị trí trong Phase 2" ở trên; thêm F2.03, F2.04 vào bảng tính năng.
- [ ] **Step 4: Chạy lại toàn bộ.** Lệnh: `pnpm lint && pnpm typecheck && pnpm test && pnpm build` ở gốc repo. Expected: PASS.
- [ ] **Step 5: Commit** — `test(e2e): pages, model descriptions and second chat apps on the stack; docs for plan 2a`
