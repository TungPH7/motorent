# Phase 2, kế hoạch 2b: Video, bản đồ và đánh giá Google — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:**

- **Bài CMS có thêm 3 loại khối:** video YouTube (chỉ hiện ảnh bìa, khách bấm mới tải), bản đồ một địa điểm, và nút chat của tiệm.
- **Trang giá có bản đồ vùng giao xe miễn phí:** vòng tròn bán kính bằng cài đặt "miễn phí trong … km" quanh tiệm. Bản đồ chỉ tải khi khách cuộn tới.
- **Trang chủ có điểm đánh giá Google:** số sao và số lượt do chủ tiệm nhập trong A2, kèm link tới trang đánh giá của tiệm.
- **A1 đọc riêng từng bài trong danh sách:** một mục hỏng chỉ bị bỏ qua, không làm mất cả danh sách.

**Architecture:**

- **Ba khối mới** thêm vào `articleBodySchema` (chỉ mở rộng), có file mẫu thân bài mới. A2 có ba node TipTap tương ứng; A1 vẽ chúng trong `ArticleBody`.
- **Bản đồ** dùng ô bản đồ (tile) của OpenStreetMap, không thêm thư viện:
  - A1 tự tính ô nào cần vẽ (phép chiếu Web Mercator);
  - các ô được vẽ vào một `<canvas>`, chỉ khi bản đồ đã ở trong khung nhìn và khách đã tương tác với trang (cuộn, chạm, rê chuột, bấm phím);
  - vòng tròn và ghim là SVG, hiện ngay từ đầu.
- **Tọa độ tiệm và điểm Google** nằm trong cài đặt tiệm, đi ra A1 qua `/public/site`.

**Tech Stack:** như kế hoạch 1 và 2a. Không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md`:

- §6.5: các khối của bài ("chữ, ảnh, video, bản đồ, ô lưu ý, nút chat, và con số lấy từ A2"); video chỉ hiện ảnh bìa;
- §6.6.1: bảng giá "thêm bản đồ vùng 2 km miễn phí, chỉ tải khi khách cuộn tới";
- §6.6.3: khung 8 "Điểm và nhận xét Google";
- §6.6.5: đánh giá Google, nhập tay trong A2 khi không lấy tự động;
- §7: cách lấy đánh giá Google do người làm chọn, chi phí gần bằng 0, tuân điều khoản nhà cung cấp;
- §4.1: các mốc Lighthouse.

Kế hoạch trước:

- `docs/superpowers/plans/2026-12-21-phase-2-01-cms-loi.md`;
- `docs/superpowers/plans/2026-12-22-phase-2-02a-trang-noi-dung.md`.

Kế hoạch này giữ nguyên mọi quyết định của hai kế hoạch đó, trừ chỗ ghi rõ là đổi.

## Vị trí trong Phase 2

| #      | Kế hoạch                                      | Kết quả dùng được                                                                          |
| ------ | --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1      | CMS lõi và cẩm nang trên A1                   | Xong                                                                                       |
| 2a     | Các trang nội dung                            | Xong                                                                                       |
| **2b** | **Video, bản đồ và đánh giá Google** (này)    | Khối video, bản đồ, nút chat trong bài; bản đồ vùng 2 km ở trang giá; điểm đánh giá Google |
| 3–6    | Agent viết bài, theme, trang chủ 3D, đo lường | Như cũ                                                                                     |

**Không có trong kế hoạch này:**

- **Video tải lên S3, hay ảnh bìa riêng cho video:** chỉ có YouTube, ảnh bìa lấy từ YouTube. Schema có trường `provider`, nên thêm nguồn khác về sau vẫn là mở rộng.
- **Nhận xét Google dạng thẻ trượt ngang** (khung 8 đầy đủ): kế hoạch này chỉ hiện điểm và số lượt. Thẻ nhận xét thuộc trang chủ 3D (kế hoạch 5).
- **Bản đồ 2 km ở trang chủ** (khung 6): thuộc kế hoạch 5.
- **Lấy điểm Google tự động** qua Places API: cần hồ sơ Google Business Profile, khóa API và thẻ thanh toán. Làm khi tiệm đã có hồ sơ.
- **JSON-LD `aggregateRating`:** Google không cho đánh dấu điểm lấy từ trang khác, và không hiện sao cho điểm doanh nghiệp tự đăng về mình.
- **Ô bản đồ tối màu ở chế độ tối.**

## Global Constraints

Mọi ràng buộc chung của Phase 1, kế hoạch 1 và 2a vẫn giữ:

- **Ngôn ngữ:** tài liệu tiếng Việt, code tiếng Anh. i18n ở cả A1, A2 và A3: api trả `code`, giao diện dịch.
- **TypeScript:** strict, không `any`, không `eslint-disable`.
- **Cấu trúc code:**
  - không barrel;
  - tách `thing.tsx`, `use-thing.ts`, `thing.module.css`;
  - CSS thuần với token;
  - không viết cứng giá trị: hằng số đặt ở `config/` hay `packages/contracts`.
- **Xong là:** có test cho mọi thay đổi; một task chỉ xong khi qua lint, typecheck, test và build.
- **Commit:** Conventional Commits; tiêu đề ≤ 100 ký tự, chữ đầu viết thường; mỗi dòng body ≤ 100 ký tự.
- **Dữ liệu:**
  - nhật ký thao tác ghi trong cùng transaction;
  - migration chỉ mở rộng;
  - chỉ dùng dữ liệu giả (tọa độ và điểm trong seed là số bịa);
  - không thêm thư viện.
- **Thân bài:** chỉ thêm vào `articleBodySchema`; mỗi đợt phát hành có một file mẫu mới trong `packages/contracts/src/testing/`, không sửa file cũ.
- **A1 đi qua feature boundary:** thứ dùng chung giữa feature `articles` và `site` đặt ở `src/components/` hay `src/lib/`, không đặt trong một feature.

Chép từ spec:

- **§6.5:** "Nội dung là các khối: chữ, ảnh, video, bản đồ, ô lưu ý, nút chat, và con số lấy từ A2." "Video chỉ hiện ảnh bìa, khách bấm vào mới tải, kể cả video YouTube, để giữ mốc hiệu năng."
- **§6.6.1:** "Bảng giá và giao xe … Thêm bản đồ vùng 2 km miễn phí, chỉ tải khi khách cuộn tới."
- **§6.3.2:** "Hai con số 2 km và 15.000 đ là cài đặt chủ tiệm sửa được." Quãng đường tính theo đường đi thực tế.
- **§6.6.5:** "Đánh giá Google (khung 8): người làm chọn cách lấy dữ liệu, phải tuân điều khoản của Google Maps Platform (ghi nguồn, giới hạn lưu cache). Nếu cách lấy tự động không ổn, chủ tiệm nhập số sao và số lượt trong A2."
- **§6.6.4:** "Hiện tối đa 2 app: WhatsApp luôn có, cộng một app theo ngôn ngữ của trang."
- **§6.6.8:** WCAG 2.2 AA; Lighthouse Accessibility 100 trên mobile.
- **§4.1:** mọi loại trang công khai đạt mốc (desktop: LCP ≤ 0,5 s, Speed Index ≤ 0,4 s, CLS ≤ 0,001; mobile: CLS 0); Lighthouse CI chặn merge khi trượt.
- **§6.7:** A2 ưu tiên điện thoại 375 px.

## Quyết định của kế hoạch này (đề xuất của Claude, spec không nói)

- **Nguồn bản đồ là OpenStreetMap** (chủ dự án đồng ý ngày 23/12/2026):
  - ô bản đồ lấy thẳng từ `https://tile.openstreetmap.org/{z}/{x}/{y}.png`; CSP `img-src` thêm nguồn này;
  - luôn ghi nguồn "© OpenStreetMap contributors", link tới trang bản quyền của OSM;
  - trình duyệt gửi `Referer` theo `Referrer-Policy: strict-origin-when-cross-origin` đang có, đúng quy định dùng ô của OSM;
  - địa chỉ ô nằm trong một hằng số, nên đổi nhà cung cấp khi lượt xem lớn chỉ sửa một chỗ.
- **Vì sao vẽ ô vào `<canvas>` và chờ khách tương tác:**
  - một ô 256 px tải muộn trong khung nhìn sẽ thành LCP và kéo Speed Index của trang giá (mốc desktop 0,4 s);
  - nội dung `<canvas>` không tính là LCP;
  - khách chưa cuộn, chạm, rê chuột hay bấm phím thì không tải ô nào. Đó cũng là nghĩa của "chỉ tải khi khách cuộn tới", và đỡ tải cho máy chủ OSM;
  - trước khi có ô, khung bản đồ vẫn có nền, vòng tròn và ghim, nên không có gì nhảy chỗ.
- **Khối bản đồ trong bài:** tọa độ, mức phóng to (3 lựa chọn: thành phố 12, khu vực 14, đường phố 16) và tên địa điểm (bắt buộc khi đăng, viết riêng từng thứ tiếng). Dưới bản đồ có tên địa điểm, link "Mở trong Google Maps" theo tọa độ, và dòng ghi nguồn.
- **Khối video:** `{ provider: 'youtube', videoId, title }`.
  - A2 nhận link YouTube ở mọi dạng thường gặp, hoặc mã video 11 ký tự.
  - Tiêu đề bắt buộc khi đăng: nó là tên của nút phát và của khung video.
  - Trên A1, video là một link tới trang YouTube, có ảnh bìa và nút phát. Có JS thì bấm vào sẽ thay link bằng `<iframe>` của `youtube-nocookie.com`, tự phát. Không có JS thì link mở YouTube.
  - Ảnh bìa là `hqdefault.jpg` của YouTube, đi qua bộ tối ưu ảnh của Next (`remotePatterns` cho `i.ytimg.com`), nên CSP `img-src` không đổi vì ảnh này.
  - CSP có thêm `frame-src https://www.youtube-nocookie.com`.
- **Khối nút chat:** không có thuộc tính. A1 hiện các app chính của trang (WhatsApp và app thứ hai của ngôn ngữ, như nút chat nổi) thành hàng nút, với tin soạn sẵn chung. WeChat hiện ID như trang Liên hệ. Không app nào bật thì khối không hiện gì.
- **Ba khối mới chỉ đứng ở cấp ngoài cùng của bài**, không nằm trong ô lưu ý hay danh sách.
- **A2 không hiện ảnh của YouTube hay ô bản đồ** trong trình soạn, nên CSP của A2 không đổi:
  - node video hiện tiêu đề, mã video và link "Mở trên YouTube";
  - node bản đồ hiện tên địa điểm, tọa độ, mức phóng to và link "Xem trên OpenStreetMap".
- **Tọa độ tiệm (`mapPoint`)** nằm trong cài đặt tiệm (ADM-SET01), cạnh địa chỉ. Chủ tiệm dán tọa độ chép từ Google Maps. Chưa nhập thì trang giá không có bản đồ.
- **Bản đồ trang giá chỉ hiện khi** có `mapPoint` và quy tắc giao xe là "miễn phí trong X km, sau đó tính theo km" (`deliveryRuleView` trả `delivery`).
  - Mức phóng to chọn sao cho bán kính vòng tròn không quá 160 px trên khung 640 × 400.
  - Câu dưới bản đồ nói rõ vòng tròn là đường chim bay, còn phí tính theo quãng đường đi thực tế (§6.3.2).
- **Điểm Google (`googleRating`)** nằm cạnh link đánh giá ở mục kênh chat (ADM-SET05): `{ stars: 1,0–5,0, bước 0,1; reviewCount: số nguyên ≥ 1 }`, hoặc không có.
  - DB lưu `stars × 10` thành số nguyên, để tránh sai số số thực.
  - `/public/site` trả thêm `googleRating` và `googleReviewUrl`.
  - Trang chủ có mục "Đánh giá trên Google" khi có điểm. Có link đánh giá thì kèm link "Đọc đánh giá trên Google".
- **A1 đọc danh sách bài:** phong bì `{ data: unknown[] }`, rồi `safeParse` từng mục. Mục hỏng bị bỏ, kèm `console.warn` có `id` (nếu đọc được), không kèm nội dung.

## Review Focus

1. **Chủ tiệm dán link YouTube kiểu `youtu.be/…?t=30`, `/shorts/…`, link có `&list=…`, hay một link danh sách phát không có mã video:**
   - ba dạng đầu cho ra đúng mã video;
   - dạng cuối bị từ chối, kèm lời nhắc; không có khối hỏng nào được chèn.
2. **Chủ tiệm dán tọa độ sai thứ tự (`108.2022, 16.0544`) hay link rút gọn `maps.app.goo.gl/…`:** A2 báo không đọc được tọa độ. Không lưu một điểm nằm giữa biển.
3. **Khách không có JS, hoặc máy chủ ô bản đồ không trả lời:**
   - khung bản đồ vẫn có nền, vòng tròn, ghim, chú thích và link Google Maps;
   - không có ảnh vỡ;
   - khi ô về muộn, không có gì nhảy chỗ (CLS 0).
4. **Cài đặt chưa đủ:**
   - chưa có tọa độ, hay giao xe không có phần miễn phí → trang giá không có khung bản đồ trống;
   - chưa có điểm Google → trang chủ không có mục đánh giá;
   - có điểm mà chưa có link → hiện điểm, không có link chết.
5. **Định dạng điểm theo ngôn ngữ:** `/fr` hiện "4,8", `/en` hiện "4.8". Số lượt đi theo quy tắc số nhiều của từng thứ tiếng (`1 review`, `2 reviews`).

Mỗi dòng có test ở task sở hữu nó: dòng 1 ở Task 3, dòng 2 ở Task 4 và Task 7, dòng 3 ở Task 6, dòng 4 ở Task 8, dòng 5 ở Task 8.

## File structure

```
packages/contracts/src/
  geo.ts (+ test): geoPointSchema, MAP_MIN_ZOOM, MAP_MAX_ZOOM, MAP_ZOOM_CHOICES
  article-body.ts (+ test): video, map, chatButtons; testing/article-body-2026-12b.json
  articles.ts (+ test): VIDEO_TITLE_REQUIRED, MAP_LABEL_REQUIRED
  settings.ts, public-site.ts (+ test): mapPoint, googleRating, googleReviewUrl
apps/api/
  prisma/schema.prisma; migrations/20261223100000_map_point_and_google_rating
  src/modules/settings/settings.service.ts, src/modules/public-site/public-site.service.ts
apps/admin/src/
  lib/geo/parse-coordinates.ts (+ test)
  features/content/model/youtube-id.ts (+ test)
  features/content/components/body-editor/{video-node, video-dialog, map-node, map-dialog,
    chat-buttons-node}.tsx (+ use-*.ts, *.module.css), editor-extensions.ts, editor-toolbar.tsx,
    use-editor-toolbar.ts, use-body-editor.ts, body-editor.tsx
  features/settings/components/{shop-settings-form, chat-settings-page}/*, settings/model/*
apps/web/src/
  config/{map.ts, security-headers.ts}, next.config.ts
  lib/api/articles-data.ts
  lib/map/{tile-layout.ts, first-interaction.ts} (+ test), lib/site/maps-link.ts
  lib/articles/{youtube.ts, plain-text.ts}, lib/chat/chat-buttons.ts
  components/map/{map-view, map-tiles}/
  features/articles/components/{article-body, article-video, article-chat}/
  features/site/components/{prices-page, delivery-map, google-rating, home-page}/
docs/phases/phase-2/{README.md, F2.05-khoi-video-ban-do-chat.md, F2.06-ban-do-giao-xe-va-danh-gia.md}
```

---

### Task 1: A1 đọc riêng từng mục của danh sách bài

**Files:**

- Modify: `apps/web/src/lib/api/articles-data.ts`.
- Test: `apps/web/src/lib/api/articles-data.test.ts`.

**Interfaces:**

- `articleListSchema` thành `z.object({ data: z.array(z.unknown()) })`.
- Hàm mới, không export ra ngoài module (test qua `getArticleEntries`):
  `readEntries(items: readonly unknown[], warn: (message: string) => void): PublicArticleEntry[]`.
  - Mỗi mục chạy `publicArticleEntrySchema.safeParse`; mục hợp lệ giữ nguyên thứ tự.
  - Mục hỏng: gọi `warn` một lần với `Skipped an unreadable public article entry` và `id` của mục khi `id` là chuỗi. Không ghi nội dung mục.
- Phong bì sai (không có `data` là mảng) vẫn là lỗi của `fetchPublic` như hiện nay, nên `LastGoodReader` giữ danh sách tốt gần nhất.

- [ ] **Step 1: Viết test** trong `articles-data.test.ts` (MSW và `articleEntryFixture` như các test đang có; mỗi test nạp lại module bằng `load()`):
  - **"keeps the readable entries when one entry is broken"**: api trả 3 mục, mục giữa thiếu `locale` → `getArticleEntries()` trả 2 mục còn lại, đúng thứ tự; `console.warn` được gọi một lần, có `id` của mục hỏng, không có `title` của nó.
  - **"keeps the last good list when the envelope is wrong"**: lần đầu trả danh sách tốt; lần sau (đã quá `FRESH_FOR_MS`) trả `{ items: [] }` → vẫn trả danh sách cũ.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/web test -- articles-data`. Expected: test thứ nhất FAIL (cả danh sách bị bỏ), test thứ hai PASS.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/web && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `fix(web): skip an unreadable article entry instead of the whole list`

---

### Task 2: Ba khối mới trong contracts và A3

**Files:**

- Create:
  - `packages/contracts/src/geo.ts` (+ `geo.test.ts`);
  - `packages/contracts/src/testing/article-body-2026-12b.json`.
- Modify:
  - `packages/contracts/src/article-body.ts` (+ `article-body.test.ts`);
  - `packages/contracts/src/articles.ts` (+ `articles.test.ts`);
  - `packages/contracts/package.json` nếu export theo từng file cần thêm `geo`;
  - `apps/admin/src/i18n/messages/vi.json` (hai mã lỗi đăng mới, để `vi-coverage.test.ts` qua);
  - `apps/web/src/features/articles/components/article-body/article-body.tsx` và `apps/web/src/lib/articles/plain-text.ts`: chỉ thêm `case` trả `null` hay `''` cho ba khối mới, để A1 vẫn build. Task 5 và 6 vẽ chúng.
- Test: `apps/api/test/articles.e2e-spec.ts`.

**Interfaces:**

- **`geo.ts`:**
  - `geoPointSchema = z.strictObject({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })`, `GeoPoint`;
  - `MAP_MIN_ZOOM = 3`, `MAP_MAX_ZOOM = 18`;
  - `MAP_ZOOM_CHOICES = { CITY: 12, AREA: 14, STREET: 16 } as const`, `MapZoomChoice = keyof typeof MAP_ZOOM_CHOICES`.
- **`article-body.ts`:**
  - `ARTICLE_VIDEO_TITLE_MAX = 200`, `ARTICLE_MAP_LABEL_MAX = 120`;
  - `YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/`;
  - khối `video`: `attrs: { provider: z.literal('youtube'), videoId (theo pattern), title: string ≤ 200 }`;
  - khối `map`: `attrs: { lat, lng (như geoPointSchema), zoom: z.int() trong [MAP_MIN_ZOOM, MAP_MAX_ZOOM], label: string ≤ 120 }`;
  - khối `chatButtons`: `{ type: 'chatButtons' }`, không `attrs`;
  - ba khối vào `blockSchema`; `calloutSchema` và danh sách không đổi;
  - kiểu xuất: `ArticleVideo`, `ArticleMap`, `ArticleChatButtons`;
  - `bodyHasContent`: khối `video` và `map` tính là có nội dung; `chatButtons` thì không;
  - hàm mới `bodyHasBlankVideoTitle(body): boolean` và `bodyHasBlankMapLabel(body): boolean` (chuỗi rỗng hay chỉ có khoảng trắng).
- **`articles.ts`:**
  - `PUBLISH_PROBLEM_CODES` thêm `VIDEO_TITLE_REQUIRED` và `MAP_LABEL_REQUIRED`; kiểu `PublishProblem['code']` thêm hai mã này;
  - `publishProblems` thêm hai lỗi ở ô `body`, sau `ALT_REQUIRED`.
- **File mẫu `article-body-2026-12b.json`:** mọi khối của `article-body-2026-12.json` (chép nguyên phần thân), cộng một khối `video`, một `map` ở `MAP_ZOOM_CHOICES.AREA`, và một `chatButtons`. Không sửa file `2026-12`.
- **A3:** không đổi code; `publishProblems` dùng chung nên A3 tự trả `422` với hai mã mới.
- **A2 `vi.json`:** "Video còn thiếu tiêu đề." và "Bản đồ còn thiếu tên địa điểm.", đặt cạnh câu của `ALT_REQUIRED`.

- [ ] **Step 1: Viết test:**
  - **contracts:**
    - `geoPointSchema`: `{ lat: 16.0544, lng: 108.2022 }` → được; `lat: 108.2022` → lỗi; `lng: Number.POSITIVE_INFINITY` → lỗi;
    - khối `video` với `videoId: 'dQw4w9WgXcQ'` → được; `'dQw4w9WgXc'` (10 ký tự) → lỗi; `provider: 'vimeo'` → lỗi;
    - khối `map` với `zoom: 2` hay `19` → lỗi; `zoom: 14.5` → lỗi;
    - `bodyHasContent` của thân bài chỉ có một khối `map` → `true`; chỉ có `chatButtons` → `false`;
    - `publishProblems` của bài có video tiêu đề `'  '` → có `{ field: 'body', code: 'VIDEO_TITLE_REQUIRED' }`; bản đồ tên rỗng → `MAP_LABEL_REQUIRED`;
    - test "every released body still parses unchanged" tự chạy cả file mẫu mới.
  - **e2e, "publishes video, map and chat blocks":**
    - lưu tab `en` của một cẩm nang có ba khối mới, video tiêu đề rỗng → đăng trả `422`, có `VIDEO_TITLE_REQUIRED`;
    - sửa tiêu đề rồi đăng → `200`; `GET /api/v1/public/articles/:id/en` trả thân bài có đủ ba khối, đúng như đã lưu.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/contracts test`, rồi e2e của api. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh:

  ```bash
  pnpm --filter @motorent/contracts lint && pnpm --filter @motorent/contracts typecheck \
    && pnpm --filter @motorent/contracts test && pnpm --filter @motorent/contracts build
  cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build
  cd ../admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build
  cd ../web && pnpm lint && pnpm typecheck && pnpm test && pnpm build
  ```

  Expected: PASS.

- [ ] **Step 5: Commit** — `feat(contracts): video, map and chat button blocks in article bodies`

---

### Task 3: A2 — chèn video và nút chat

**Files:**

- Create, trong `apps/admin/src/features/content/components/body-editor/`:
  - `video-node.tsx`, `video-node.module.css`, `use-video-view.ts`;
  - `video-dialog.tsx`, `video-dialog.module.css`, `use-video-dialog.ts`;
  - `chat-buttons-node.tsx`, `chat-buttons-node.module.css`.
- Create: `apps/admin/src/features/content/model/youtube-id.ts` (+ `youtube-id.test.ts`).
- Modify:
  - `body-editor/{editor-extensions.ts, editor-toolbar.tsx, use-editor-toolbar.ts, use-body-editor.ts, body-editor.tsx}`;
  - `apps/admin/src/i18n/messages/vi.json`.
- Test: `body-editor/body-editor.test.tsx`.

**Interfaces:**

- **`parseYouTubeId(text: string): string | null`:**
  - nhận `youtube.com/watch?v=ID` (cả `m.` và `www.`, có tham số khác như `t`, `list`), `youtu.be/ID`, `youtube.com/shorts/ID`, `youtube.com/embed/ID`, `youtube-nocookie.com/embed/ID`, hoặc chỉ mã 11 ký tự;
  - cắt khoảng trắng đầu cuối; mã phải khớp `YOUTUBE_VIDEO_ID_PATTERN`;
  - mọi thứ khác trả `null`, kể cả link danh sách phát không có `v=`.
- **Node `video`** (`ArticleVideo = Node.create({ name: 'video', group: 'block', atom: true })`):
  - thuộc tính `provider` (mặc định `'youtube'`), `videoId`, `title`, ghi ra `data-*`; `parseHTML` khớp `div[data-type="video"][data-video-id]`;
  - view: ô "Tiêu đề video" (giữ chữ giống ô `alt` của ảnh, dùng `useSyncedText`, `maxLength` = `ARTICLE_VIDEO_TITLE_MAX`), dòng mã video, link "Mở trên YouTube" (`https://www.youtube.com/watch?v=<id>`, tab mới), nút "Bỏ video".
- **Node `chatButtons`** (`atom`, không thuộc tính): view là một ô tĩnh "Nút chat: WhatsApp và app của ngôn ngữ này", kèm nút "Bỏ".
- **Hộp thoại video:** ô "Link YouTube" và ô "Tiêu đề".
  - Link không đọc được thì hiện lỗi `content.editor.video.badLink` dưới ô, không chèn gì.
  - Tiêu đề được để trống lúc chèn; khi đăng mới bắt.
- **Thanh công cụ:** thêm 2 nút sau nút ảnh: "Video" (icon `Video` của lucide) và "Nút chat" (`MessageCircle`). `EditorToolbarProps` thêm `onVideo` và `onChatButtons`.
- **`use-body-editor.ts`:**
  - `EditorDialogName` thêm `'video'`;
  - thêm `insertVideo({ videoId, title })` và `insertChatButtons()`. Cả hai chèn ở chỗ con trỏ, như `insertImage`.
- **Chuỗi trong `vi.json`:**
  - `content.editor.toolbar.video` "Video", `content.editor.toolbar.chatButtons` "Nút chat";
  - `content.editor.video.*`: `link` "Link YouTube", `title` "Tiêu đề video", `badLink` "Không đọc được link này. Dán link của một video YouTube.", `open` "Mở trên YouTube", `remove` "Bỏ video", `insert` "Chèn video";
  - `content.editor.chatButtons.*`: `summary` "Nút chat: WhatsApp và app của ngôn ngữ này", `remove` "Bỏ nút chat".

- [ ] **Step 1: Viết test:**
  - **`youtube-id.test.ts`**, mỗi dòng một `it.each`:
    - `https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL123&t=30` → `dQw4w9WgXcQ`;
    - `https://youtu.be/dQw4w9WgXcQ?t=30` → `dQw4w9WgXcQ`;
    - `https://www.youtube.com/shorts/dQw4w9WgXcQ` → `dQw4w9WgXcQ`;
    - `https://m.youtube.com/watch?v=dQw4w9WgXcQ` → `dQw4w9WgXcQ`;
    - `  dQw4w9WgXcQ  ` → `dQw4w9WgXcQ`;
    - `https://www.youtube.com/playlist?list=PL123` → `null`;
    - `https://vimeo.com/123456` → `null`;
    - `https://www.youtube.com/watch?v=short` → `null`.
  - **`body-editor.test.tsx`:**
    - **"inserts a video from a YouTube link"**: bấm "Video", dán `https://youtu.be/dQw4w9WgXcQ`, gõ tiêu đề, bấm "Chèn video" → `onChange` nhận thân bài có `{ type: 'video', attrs: { provider: 'youtube', videoId: 'dQw4w9WgXcQ', title } }`;
    - **"refuses a link without a video"**: dán link danh sách phát → hiện `badLink`, `onChange` không có khối `video`;
    - **"inserts chat buttons"**: bấm "Nút chat" → thân bài có `{ type: 'chatButtons' }`;
    - **"edits a video's title in place"**: sửa ô tiêu đề của node đã chèn → `onChange` nhận tiêu đề mới.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/admin test -- youtube-id body-editor`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces. Theo cách `image-node.tsx` và `link-dialog.tsx` đang làm: node view bằng `ReactNodeViewRenderer`, hộp thoại bằng `Dialog` sẵn có của A2.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): insert YouTube videos and chat buttons into an article`

---

### Task 4: A2 — chèn bản đồ

**Files:**

- Create:
  - `apps/admin/src/lib/geo/parse-coordinates.ts` (+ `parse-coordinates.test.ts`);
  - trong `body-editor/`: `map-node.tsx`, `map-node.module.css`, `use-map-view.ts`, `map-dialog.tsx`, `map-dialog.module.css`, `use-map-dialog.ts`.
- Modify: `body-editor/{editor-extensions.ts, editor-toolbar.tsx, use-editor-toolbar.ts, use-body-editor.ts, body-editor.tsx}`, `apps/admin/src/i18n/messages/vi.json`.
- Test: `body-editor/body-editor.test.tsx`.

**Interfaces:**

- **`parseCoordinates(text: string): GeoPoint | null`** (Task 7 dùng lại cho tọa độ tiệm). Thử lần lượt, lấy kết quả đầu tiên đọc được:
  1. `!3d<lat>!4d<lng>` trong link Google Maps (chính địa điểm);
  2. `@<lat>,<lng>` trong link Google Maps (`…/@16.0544,108.2022,15z`, tâm khung nhìn, có thể lệch khỏi địa điểm);
  3. cả chuỗi là hai số thập phân cách nhau bởi dấu phẩy và/hoặc khoảng trắng (`16.0544, 108.2022`, `16.0544 108.2022`).
  - Kết quả phải qua `geoPointSchema`; không qua thì trả `null`.
  - Không đoán đổi thứ tự lat/lng.
- **Node `map`** (`ArticleMap = Node.create({ name: 'map', group: 'block', atom: true })`):
  - thuộc tính `lat`, `lng`, `zoom` (đọc từ `data-*` bằng `Number(...)`), `label`;
  - view: ô "Tên địa điểm" (`useSyncedText`, `maxLength` = `ARTICLE_MAP_LABEL_MAX`), dòng `16.05440, 108.20220 · Khu vực` (5 chữ số thập phân, tên mức phóng to theo `MAP_ZOOM_CHOICES`), link "Xem trên OpenStreetMap" (`https://www.openstreetmap.org/?mlat=<lat>&mlon=<lng>#map=<zoom>/<lat>/<lng>`, tab mới), nút "Bỏ bản đồ".
- **Hộp thoại bản đồ:**
  - ô "Tọa độ hoặc link Google Maps", gợi ý: "Trên Google Maps, bấm chuột phải vào địa điểm, bấm dòng số đầu tiên để chép, rồi dán vào đây.";
  - ô "Tên địa điểm";
  - 3 lựa chọn mức phóng to "Thành phố", "Khu vực" (mặc định), "Đường phố";
  - tọa độ không đọc được thì hiện `content.editor.map.badPoint`, không chèn gì.
- **Thanh công cụ:** nút "Bản đồ" (icon `MapPin`), sau nút "Video". `EditorToolbarProps` thêm `onMap`.
- **`use-body-editor.ts`:** `EditorDialogName` thêm `'map'`; thêm `insertMap({ lat, lng, zoom, label })`.
- **`vi.json`:** `content.editor.toolbar.map` "Bản đồ"; `content.editor.map.*` (`point`, `pointHint`, `label`, `zoom`, `zooms.CITY|AREA|STREET`, `badPoint` "Không đọc được tọa độ. Dán hai số kiểu 16.0544, 108.2022.", `open`, `remove`, `insert`).

- [ ] **Step 1: Viết test:**
  - **`parse-coordinates.test.ts`:**
    - `16.0544, 108.2022` → `{ lat: 16.0544, lng: 108.2022 }`;
    - `16.0544 108.2022` → như trên;
    - `https://www.google.com/maps/place/X/@16.0544,108.2022,15z/data=!3d16.0601!4d108.2101` → `{ lat: 16.0601, lng: 108.2101 }` (dạng `!3d!4d` thắng, vì `@` chỉ là tâm khung nhìn);
    - `https://www.google.com/maps/place/X/data=!3d16.0601!4d108.2101` → `{ lat: 16.0601, lng: 108.2101 }`;
    - `108.2022, 16.0544` → `null`;
    - `https://maps.app.goo.gl/abc123` → `null`;
    - `16.0544` → `null`.
  - **`body-editor.test.tsx`:**
    - **"inserts a map from pasted coordinates"**: bấm "Bản đồ", dán `16.0544, 108.2022`, gõ tên "Cầu Rồng", chọn "Đường phố", chèn → thân bài có `{ type: 'map', attrs: { lat: 16.0544, lng: 108.2022, zoom: 16, label: 'Cầu Rồng' } }`;
    - **"refuses a short Google Maps link"**: dán `https://maps.app.goo.gl/abc123` → hiện `badPoint`, không có khối `map`.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/admin test -- parse-coordinates body-editor`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh như Step 4 của Task 3. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): insert a map of a place into an article`

---

### Task 5: A1 — vẽ khối video và nút chat

**Files:**

- Create:
  - `apps/web/src/lib/articles/youtube.ts` (+ test);
  - `apps/web/src/features/articles/components/article-video/{article-video.tsx, use-article-video.ts, article-video.module.css}` (+ test);
  - `apps/web/src/features/articles/components/article-chat/{article-chat.tsx, article-chat.module.css}` (+ test).
- Modify:
  - `apps/web/src/features/articles/components/article-body/{article-body.tsx, use-article-body.ts, article-body.module.css}` (+ test);
  - `apps/web/src/lib/chat/chat-buttons.ts` (xuất kiểu `ChatSite` nếu chưa có);
  - các nơi vẽ `ArticleBody`: `guide-page.tsx`, `site-article-page.tsx`, `faq-body.tsx`, trang dòng xe, và route của chúng (truyền `chatSite`);
  - `apps/web/src/config/security-headers.ts` (+ `security-headers.test.ts`), `apps/web/next.config.ts`;
  - `apps/web/messages/{en,vi,ko,zh,ja,fr}.json`.

**Interfaces:**

- **`youtube.ts`:**
  - `YOUTUBE_EMBED_ORIGIN = 'https://www.youtube-nocookie.com'`;
  - `youtubeEmbedUrl(videoId): string` → `${YOUTUBE_EMBED_ORIGIN}/embed/<id>?autoplay=1`;
  - `youtubeWatchUrl(videoId): string` → `https://www.youtube.com/watch?v=<id>`;
  - `youtubeThumbnailUrl(videoId): string` → `https://i.ytimg.com/vi/<id>/hqdefault.jpg`.
- **`ArticleVideo({ video, playLabel, prioritize })`** (`'use client'`):
  - `playLabel` do `ArticleBody` (server) dịch sẵn, vì namespace `guides` không gửi xuống trình duyệt;
  - trước khi bấm: `<a href={youtubeWatchUrl}>` có tên truy cập `playLabel`, chứa `next/image` (ảnh bìa, `alt=""`, `fill`, `sizes` như ảnh của bài, `object-fit: cover`) và icon phát SVG `aria-hidden`; dưới khung là tiêu đề;
  - bấm (không giữ phím Ctrl, Cmd, Shift): `preventDefault`, thay link bằng `<iframe src={youtubeEmbedUrl} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen>`, rồi đưa focus vào iframe;
  - khung luôn có `aspect-ratio: 16 / 9`, nên đổi sang iframe không làm nhảy chỗ;
  - `prioritize` cho ảnh bìa `loading="eager"` và `fetchPriority="high"`; không thì `lazy`.
- **`use-article-body.ts`:** "ảnh đầu tiên được vẽ" (`firstDrawnImage`) tính cả khối `video`, theo thứ tự đọc. Video mà là hình đầu tiên thì được ưu tiên như ảnh.
- **`ArticleChat({ site, locale })`** (server component, namespace `chat`):
  - `chatButtons(locale, site, t('prefill'))`, lấy `main`;
  - mỗi app có `href` là một link dạng nút, mở tab mới, chữ là tên app (`chat.apps.*`);
  - WeChat (không có `href`) hiện `chat.wechatId` như `ShopContact`;
  - cả nhóm là `<div role="group" aria-label={t('articleLabel')}>`;
  - `main` rỗng thì trả `null`.
- **`ArticleBody`:** thêm prop `chatSite?: ChatSite | null` (mặc định `null`). `case 'video'` vẽ `ArticleVideo` với `playLabel = t('video.play', { title })`; `case 'chatButtons'` vẽ `ArticleChat` khi có `chatSite`, không thì `null`. Các trang truyền `chatSite` từ `getSite()`.
- **`plain-text.ts`:** ba khối mới cho ra `''` (Task 2 đã thêm). Giữ nguyên.
- **CSP:** thêm `frame-src ${YOUTUBE_EMBED_ORIGIN}`. **`next.config.ts`:** `images.remotePatterns` có `{ protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' }`.
- **Chuỗi A1**, đủ 6 thứ tiếng: `guides.video.play` ("Play the video: {title}"; `guides` là namespace `ArticleBody` đang dùng), `chat.articleLabel` ("Chat with the shop").

- [ ] **Step 1: Viết test:**
  - **`youtube.test.ts`:** ba hàm cho ra đúng ba địa chỉ trên với `dQw4w9WgXcQ`.
  - **`article-video.test.tsx`:**
    - **"links to YouTube until it is played"**: có link tên "Play the video: Hai Van Pass" tới trang xem của YouTube, chưa có iframe;
    - **"plays in place"**: bấm link → có iframe `title="Hai Van Pass"`, `src` bắt đầu bằng `https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ`, link biến mất;
    - **"leaves a modified click to the browser"**: bấm với `ctrlKey` → không có iframe.
  - **`article-chat.test.tsx`:**
    - `en`, WhatsApp và Messenger bật → hai link, chữ "WhatsApp" và "Messenger", trong group "Chat with the shop";
    - mọi app tắt → không vẽ gì;
    - `zh`, app thứ hai là WeChat → có dòng WeChat ID, không có link trống.
  - **`article-body.test.tsx`:** thân bài có `video` rồi `image` → ảnh bìa video là ảnh được ưu tiên (`fetchpriority="high"`), ảnh kia `lazy`.
  - **`security-headers.test.ts`:** CSP có `frame-src https://www.youtube-nocookie.com`.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/web test`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/web && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): YouTube videos that load on play, and chat buttons in articles`

---

### Task 6: A1 — bản đồ OpenStreetMap và khối bản đồ

**Files:**

- Create:
  - `apps/web/src/config/map.ts`;
  - `apps/web/src/lib/map/tile-layout.ts` (+ test), `apps/web/src/lib/map/first-interaction.ts` (+ test);
  - `apps/web/src/components/map/map-view/{map-view.tsx, map-view.module.css}` (+ test);
  - `apps/web/src/components/map/map-tiles/{map-tiles.tsx, use-map-tiles.ts}` (+ test).
- Modify:
  - `apps/web/src/lib/site/maps-link.ts` (+ test);
  - `apps/web/src/features/articles/components/article-body/article-body.tsx` (+ test);
  - `apps/web/src/config/security-headers.ts` (+ test);
  - `apps/web/messages/{en,vi,ko,zh,ja,fr}.json`, `apps/web/src/i18n/messages.test.ts` (dòng ghi nguồn giống nhau ở 6 thứ tiếng).

**Interfaces:**

- **`config/map.ts`:**
  - `OSM_TILE_ORIGIN = 'https://tile.openstreetmap.org'`;
  - `OSM_TILE_URL = '${OSM_TILE_ORIGIN}/{z}/{x}/{y}.png'` (dạng mẫu, thay ba chỗ);
  - `OSM_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright'`;
  - `TILE_SIZE = 256`; `MAP_VIEW = { width: 640, height: 400 }`;
  - `MAP_CIRCLE_MAX_RADIUS_PX = 160`; `EARTH_CIRCUMFERENCE_M = 40_075_016.686`.
- **`tile-layout.ts`:**
  - `projectToPixels(point: GeoPoint, zoom: number): { x: number; y: number }`: tọa độ pixel trên toàn thế giới (Web Mercator, `TILE_SIZE · 2^zoom`);
  - `metersPerPixel(lat: number, zoom: number): number` = `EARTH_CIRCUMFERENCE_M · cos(lat) / (TILE_SIZE · 2^zoom)`;
  - `zoomForRadius(lat: number, radiusMeters: number, maxRadiusPx = MAP_CIRCLE_MAX_RADIUS_PX): number`: mức lớn nhất trong `[MAP_MIN_ZOOM, MAP_MAX_ZOOM]` mà bán kính tính ra pixel ≤ `maxRadiusPx`; không mức nào đạt thì `MAP_MIN_ZOOM`;
  - `interface MapTile { key: string; url: string; left: number; top: number }`: `left`/`top` tính từ góc trên trái của khung `MAP_VIEW`, có thể âm;
  - `tileLayout(center: GeoPoint, zoom: number): MapTile[]`: mọi ô phủ khung `MAP_VIEW` có tâm là `center`, theo hàng rồi cột; `x` quấn vòng theo `2^zoom` trong `url`; bỏ hàng `y` ngoài `[0, 2^zoom)`.
- **`first-interaction.ts`** (chỉ chạy trên trình duyệt): `whenUserInteracts(target: Window = window): Promise<void>`.
  - Xong ở lần đầu có `scroll`, `wheel`, `pointermove`, `pointerdown`, `keydown` hay `touchstart`.
  - Listener `passive`, gỡ hết khi xong. Mọi lần gọi sau đó dùng chung một promise.
- **`MapTiles({ tiles })`** (`'use client'`), logic trong `useMapTiles(tiles)`:
  - một `<canvas aria-hidden>` phủ khung; kích thước trong là `MAP_VIEW × min(devicePixelRatio, 2)`;
  - chỉ khi canvas đã giao khung nhìn (`IntersectionObserver`, `rootMargin: '200px'`) **và** `whenUserInteracts()` đã xong thì mới tạo `Image` cho từng ô (`referrerPolicy = 'strict-origin-when-cross-origin'`), và vẽ ô nào về trước thì vẽ trước;
  - ô lỗi để trống; gỡ component thì bỏ mọi ô về sau;
  - `getContext('2d')` trả `null` thì không vẽ, không lỗi.
- **`MapView({ center, zoom, circleMeters, caption })`** (server component):
  - `<figure>` gồm một khung `aria-hidden` (`aspect-ratio: 640 / 400`, nền là token màu bề mặt) chứa `MapTiles` và một SVG `viewBox="0 0 640 400"`;
  - SVG có ghim ở tâm, và khi có `circleMeters` thì có vòng tròn bán kính `circleMeters / metersPerPixel(center.lat, zoom)`;
  - `<figcaption>`: `caption`, link `t('map.open')` tới `mapsPointUrl(center)` (tab mới), và dòng ghi nguồn `t('map.attribution')` có link tới `OSM_COPYRIGHT_URL`;
  - màu vòng tròn và ghim là token.
- **`maps-link.ts`:** `mapsPointUrl(point: GeoPoint): string` → `https://www.google.com/maps/search/?api=1&query=<lat>,<lng>`.
- **`ArticleBody`:** `case 'map'` vẽ `<MapView center={{ lat, lng }} zoom={zoom} caption={label} />`.
- **CSP:** `img-src 'self' data: ${OSM_TILE_ORIGIN}`.
- **Chuỗi A1**, namespace `map`, 6 thứ tiếng: `open` ("Open in Google Maps"); `attribution` là "© OpenStreetMap contributors" ở cả 6 thứ tiếng. `messages.test.ts` cho phép chuỗi này giống nhau.

- [ ] **Step 1: Viết test:**
  - **`tile-layout.test.ts`:**
    - `projectToPixels({ lat: 0, lng: 0 }, 0)` → `{ x: 128, y: 128 }`; `projectToPixels({ lat: 0, lng: 180 }, 1)` → `{ x: 512, y: 256 }`;
    - `metersPerPixel(0, 0)` gần `156543.03` (`toBeCloseTo(…, 1)`);
    - `zoomForRadius(16.0544, 2000)` → `13`; `zoomForRadius(16.0544, 5000)` → `12`;
    - `tileLayout({ lat: 16.0544, lng: 108.2022 }, 14)` có 9 ô; ô đầu là `x 13115, y 7450` với `left` gần `-39`, `top` gần `-207.9`; ô thứ năm là `x 13116, y 7451`; `url` của ô thứ năm là `https://tile.openstreetmap.org/14/13116/7451.png`;
    - `tileLayout({ lat: 0, lng: 179.99 }, 3)` có ô mà `url` chứa `/3/0/` (quấn qua kinh tuyến 180).
  - **`first-interaction.test.ts`:** chưa có sự kiện thì promise chưa xong; phát `pointermove` trên `window` → xong; gọi lần hai trả cùng promise.
  - **`map-tiles.test.tsx`** (giả `IntersectionObserver` và `Image`):
    - **"loads nothing before the guest interacts"**: canvas đã giao khung nhìn, chưa có tương tác → không tạo `Image` nào;
    - **"loads the tiles once seen and interacted with"**: giao khung nhìn rồi phát `scroll` → tạo đủ `Image`, `src` là `url` của các ô;
    - **"loads nothing off screen"**: có tương tác nhưng chưa giao khung nhìn → không tạo `Image`.
  - **`map-view.test.tsx`:** có `circleMeters` thì SVG có `<circle>` bán kính đúng theo `metersPerPixel`; figcaption có caption, link Google Maps theo tọa độ, và link ghi nguồn tới `OSM_COPYRIGHT_URL`.
  - **`maps-link.test.ts`:** `mapsPointUrl({ lat: 16.0544, lng: 108.2022 })` đúng như trên.
  - **`article-body.test.tsx`:** khối `map` vẽ figure có caption là tên địa điểm.
  - **`security-headers.test.ts`:** `img-src` có `https://tile.openstreetmap.org`.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/web test`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh như Step 4 của Task 5. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): OpenStreetMap maps that load when seen, and the map block`

---

### Task 7: Tọa độ tiệm và điểm Google trong cài đặt

**Files:**

- Create: migration `apps/api/prisma/migrations/20261223100000_map_point_and_google_rating/migration.sql`.
- Modify:
  - `packages/contracts/src/{settings.ts, public-site.ts}` (+ `settings.test.ts`);
  - `apps/api/prisma/schema.prisma`;
  - `apps/api/src/modules/settings/settings.service.ts`;
  - `apps/api/src/modules/public-site/public-site.service.ts`;
  - `apps/admin/src/features/settings/{model/use-shop-settings-form.ts, model/use-chat-settings-form.ts, components/shop-settings-form/shop-settings-form.tsx, components/chat-settings-page/chat-settings-form.tsx}`;
  - `apps/admin/src/testing/msw/handlers.ts`, `apps/admin/src/i18n/messages/vi.json`;
  - `apps/web/src/lib/api/site-data.ts` (`SAFE_SITE`), `apps/web/src/testing/*` (fixture của site);
  - mọi chỗ gọi `PUT /settings` hay `PUT /settings/chat` để chúng gửi thêm trường mới (`mapPoint: null`, `googleRating: null`): `apps/web/e2e/support/shop-api.ts`, `apps/admin/e2e/{fleet.spec.ts, site-settings.spec.ts}`, và các e2e của api. Request thiếu trường sẽ bị `400` vì schema là `strictObject`.
- Test: `apps/api/test/settings.e2e-spec.ts`, `apps/api/test/public-site.e2e-spec.ts`, các test của hai form trong A2.

**Interfaces:**

- **contracts `settings.ts`:**
  - `GOOGLE_REVIEW_COUNT_MAX = 1_000_000`;
  - `googleRatingSchema = z.strictObject({ stars: z.number().min(1).max(5).refine(hasOneDecimal, { params: { key: 'ratingStep' } }), reviewCount: z.int().min(1).max(GOOGLE_REVIEW_COUNT_MAX) })`, `GoogleRating`. `hasOneDecimal(n)` đúng khi `|n·10 − round(n·10)| < 1e-9`;
  - `shopSettingsShape` thêm `mapPoint: geoPointSchema.nullable()`; `updateShopSettingsRequestSchema` vì thế cũng có;
  - `shopSettingsSchema` thêm `googleRating: googleRatingSchema.nullable()`;
  - `updateChatSettingsRequestSchema` thêm `googleRating: googleRatingSchema.nullable()`.
- **contracts `public-site.ts`:** `publicSiteSchema` thêm `mapPoint: geoPointSchema.nullable()`, `googleRating: googleRatingSchema.nullable()`, `googleReviewUrl: z.string()`.
- **Prisma `ShopSettings`:**
  - `mapLat Float? @map("map_lat")`, `mapLng Float? @map("map_lng")`;
  - `googleRatingTenths Int? @map("google_rating_tenths") @db.SmallInt`, `googleReviewCount Int? @map("google_review_count")`.
- **Migration:** thêm 4 cột cho phép null, cộng các ràng buộc:

  ```sql
  CHECK ((map_lat IS NULL) = (map_lng IS NULL))
  CHECK ((google_rating_tenths IS NULL) = (google_review_count IS NULL))
  CHECK (google_rating_tenths BETWEEN 10 AND 50)
  CHECK (google_review_count >= 1)
  ```

- **A3:**
  - `toShopSettings` đọc `mapPoint` và `googleRating` (`stars = tenths / 10`);
  - `update` ghi `mapLat`/`mapLng`; `updateChat` ghi `googleRatingTenths = Math.round(stars · 10)` và `googleReviewCount`. Cả hai vào nhật ký `SETTINGS_UPDATED` như các trường khác;
  - `PublicSiteService.site()` trả `mapPoint`, `googleRating`, `googleReviewUrl`.
- **A2, ADM-SET01:** ô "Vị trí trên bản đồ", ngay sau ô địa chỉ.
  - Gợi ý: "Trên Google Maps, bấm chuột phải vào tiệm, bấm dòng số đầu tiên để chép, rồi dán vào đây. Để trống nếu chưa muốn hiện bản đồ."
  - Giá trị đang có hiện dạng `lat, lng`. Khi lưu, đọc bằng `parseCoordinates` (Task 4). Ô trống thì là `null`; đọc không được thì báo lỗi ở ô, không gửi.
- **A2, ADM-SET05:** trong card có link đánh giá, thêm hai ô "Điểm trên Google" (`inputMode="decimal"`, nhận cả `4,8` lẫn `4.8`) và "Số lượt đánh giá" (`inputMode="numeric"`).
  - Cả hai trống thì là `null`.
  - Chỉ một ô có số thì báo lỗi ở ô còn trống.
  - Lỗi `ratingStep` có câu riêng: "Điểm có tối đa một chữ số sau dấu phẩy, từ 1 đến 5."
- **A1:** `SAFE_SITE` thêm `mapPoint: null`, `googleRating: null`, `googleReviewUrl: ''`.

- [ ] **Step 1: Viết test:**
  - **contracts:** `googleRatingSchema` với `stars` `4.8` → được; `4.85`, `5.1`, `0.9` → lỗi (`4.85` có `ratingStep`); `reviewCount: 0` → lỗi.
  - **e2e:**
    - **"keeps the shop's map point"**: `PUT /settings` có `mapPoint: { lat: 16.0544, lng: 108.2022 }` → `GET /settings` và `GET /public/site` có đúng điểm đó; gửi `mapPoint: null` → cả hai trả `null`;
    - **"keeps the Google rating"**: `PUT /settings/chat` có `googleRating: { stars: 4.8, reviewCount: 120 }` → `/public/site` có đúng giá trị đó, kèm `googleReviewUrl`; `stars: 4.85` → `400`;
    - **"refuses half a rating in the database"**: ghi thẳng `google_rating_tenths = 48`, `google_review_count = NULL` bằng Prisma → lỗi vi phạm ràng buộc.
  - **A2:**
    - ADM-SET01: dán `16.0544, 108.2022` rồi lưu → body của `PUT /settings` có `mapPoint` đúng; dán `108.2022, 16.0544` → hiện lỗi ở ô, không có request;
    - ADM-SET05: gõ `4,8` và `120` rồi lưu → body có `googleRating: { stars: 4.8, reviewCount: 120 }`; chỉ gõ điểm → lỗi ở ô số lượt.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Tạo migration bằng `prisma migrate diff`, rồi thêm `CHECK` bằng tay.
- [ ] **Step 4: Chạy lại.** Lệnh như Step 4 của Task 2. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(settings): the shop's map point and its Google rating`

---

### Task 8: A1 — bản đồ giao xe ở trang giá và điểm Google ở trang chủ

**Files:**

- Create:
  - `apps/web/src/features/site/components/delivery-map/{delivery-map.tsx, delivery-map.module.css}` (+ test);
  - `apps/web/src/features/site/components/google-rating/{google-rating.tsx, use-google-rating.ts, google-rating.module.css}` (+ test).
- Modify:
  - `apps/web/src/features/site/components/prices-page/prices-page.tsx` (+ test);
  - `apps/web/src/features/site/components/home-page/home-page.tsx` (+ test);
  - `apps/web/messages/{en,vi,ko,zh,ja,fr}.json`.

**Interfaces:**

- **`DeliveryMap({ point, freeDistanceMeters, freeKm })`:**
  - `MapView` với `zoom = zoomForRadius(point.lat, freeDistanceMeters)` và `circleMeters = freeDistanceMeters`;
  - caption `t('prices.deliveryMap', { freeKm })`: "The circle marks {freeKm} km around the shop as the crow flies. The delivery fee follows the distance by road."
- **`PricesPage`:** trong mục giao xe, sau đoạn chữ, vẽ `DeliveryMap` khi `site.mapPoint !== null` và `delivery.key === 'delivery'`.
- **`useGoogleRating(rating, locale)`** trả `{ stars: string; count: string; fillPercent: number }`:
  - `stars` qua `Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })`;
  - `count` qua `Intl.NumberFormat(locale)`;
  - `fillPercent = stars / 5 · 100`.
- **`GoogleRating({ rating, reviewUrl, locale })`:** một `<section aria-labelledby>` gồm:
  - `h2` `home.ratingHeading` ("Rated on Google");
  - số điểm lớn, và 5 ngôi sao SVG `aria-hidden` tô theo `fillPercent` (qua biến CSS);
  - chữ ẩn cho trình đọc màn hình `home.ratingValue` ("{stars} out of 5");
  - `home.ratingCount` (ICU plural: "{count, plural, one {# review} other {# reviews}}", truyền số đã định dạng làm nhãn);
  - khi `reviewUrl !== ''`, link `home.ratingLink` ("Read the reviews on Google"), tab mới.
- **`HomePage`:** vẽ `GoogleRating` sau mục dòng xe khi `site.googleRating !== null`.
- Không thêm JSON-LD cho điểm (xem "Không có trong kế hoạch này").

- [ ] **Step 1: Viết test:**
  - **`prices-page.test.tsx`:**
    - **"draws the free delivery zone"**: `mapPoint` có, giao xe 2 km rồi 15.000 đ/km → có figure với `<circle>`, caption có "2 km";
    - **"has no map without a map point"**: `mapPoint: null` → không có figure;
    - **"has no map when delivery is paid from the first km"**: `freeDistanceMeters: 0` → không có figure.
  - **`google-rating.test.tsx`:**
    - `en`, `{ stars: 4.8, reviewCount: 1 }` → "4.8", "1 review", chữ ẩn "4.8 out of 5";
    - `fr`, `{ stars: 4.8, reviewCount: 1200 }` → "4,8" và số lượt định dạng kiểu Pháp;
    - `reviewUrl: ''` → không có link; có url → link "Read the reviews on Google" tới đúng url.
  - **`home-page.test.tsx`:** `googleRating: null` → không có heading "Rated on Google".
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/web test`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh như Step 4 của Task 5. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): the free delivery zone on the prices page and the Google rating at home`

---

### Task 9: Stack e2e, Lighthouse và tài liệu

**Files:**

- Modify:
  - `apps/web/e2e/support/seed.ts`, `apps/web/e2e/{pages.spec.ts, guides.spec.ts, a11y.spec.ts}`;
  - `apps/admin/e2e/{content.spec.ts, site-settings.spec.ts}`.
- Create: `docs/phases/phase-2/{F2.05-khoi-video-ban-do-chat.md, F2.06-ban-do-giao-xe-va-danh-gia.md}`.
- Modify: `docs/phases/phase-2/README.md`.

**Interfaces:**

- **Seed của web:**
  - cài đặt: `mapPoint` `{ lat: 16.0544, lng: 108.2022 }`, giao xe 2 km rồi 15.000 đ/km, `googleRating` `{ stars: 4.8, reviewCount: 120 }`, `googleReviewUrl` `https://example.com/e2e-reviews`;
  - `e2e-guide` (Lighthouse có đo) thêm một khối `map` và một khối `chatButtons` ở cuối thân bài, sau các đoạn đang có;
  - cẩm nang mới `e2e-media` (`en`, không đưa vào Lighthouse) có một đoạn văn rồi một khối `video` (`dQw4w9WgXcQ`).
- **Playwright của web:** chặn mạng ra ngoài trong mọi spec mới, để CI không phụ thuộc OSM hay YouTube:
  - `https://tile.openstreetmap.org/**` trả một PNG 1×1;
  - `https://www.youtube-nocookie.com/**` trả `<html></html>`.
- **Lighthouse:** giữ `PAGES`. `/en/prices`, `/en` và `/en/guides/e2e-guide` giờ có bản đồ, điểm Google và nút chat trong bài, nên các mốc đo luôn cả phần mới.

- [ ] **Step 1: Viết test:**
  - **web:**
    - **"plays a video in place"**: `/en/guides/e2e-media`, bấm link "Play the video: …" → có iframe với `src` bắt đầu bằng `https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ`;
    - **"loads the delivery map only once the guest scrolls"**: mở `/en/prices`, chờ trang tải xong → chưa có request nào tới `tile.openstreetmap.org`; cuộn tới bản đồ → có request; trang có link "Open in Google Maps" và link ghi nguồn OSM;
    - **"shows the Google rating"**: `/en` có heading "Rated on Google", chữ "4.8" và link tới `https://example.com/e2e-reviews`;
    - **"has chat buttons in an article"**: `/en/guides/e2e-guide` có group "Chat with the shop" chứa link WhatsApp;
    - **a11y:** thêm `/en/guides/e2e-media` và `/en/prices` vào danh sách axe.
  - **admin:**
    - **"writes a guide with a video, a map and chat buttons"**: tạo cẩm nang, chèn ba khối, điền tiêu đề video và tên địa điểm, đăng → chip "Đã đăng";
    - **"sets the map point and the rating"**: nhập tọa độ ở ADM-SET01 và điểm ở ADM-SET05, lưu, tải lại → thấy lại đúng giá trị.
- [ ] **Step 2: Chạy.**
  - Ổ C: dưới 10 GB trống thì không dựng stack ở máy; đẩy nhánh và để CI chạy hai bộ e2e cùng Lighthouse.
  - Còn đủ chỗ thì chạy stack như mục "Stack e2e" của `.github/workflows/ci.yml`, rồi `pnpm --filter @motorent/admin e2e` và `pnpm --filter @motorent/web e2e`.
  - Expected: PASS.
- [ ] **Step 3: Tài liệu:**
  - **F2.05** (khối video, bản đồ, nút chat): mô tả, mã màn hình, checklist theo Task 2–6, câu mới nhờ người bản ngữ đọc;
  - **F2.06** (bản đồ giao xe và điểm Google): như trên cho Task 7–8;
  - **README Phase 2:** hàng 2b có link tới kế hoạch này, trạng thái "Đang làm"; thêm F2.05 và F2.06 vào bảng tính năng; thêm vào bảng "Ngoài code": "Chủ tiệm nhập tọa độ tiệm (ADM-SET01) và điểm Google (ADM-SET05)".
  - Hàng 2b, F2.05 và F2.06 chỉ chuyển "Xong" khi CI của PR xanh hết, Lighthouse đủ 7 trang.
- [ ] **Step 4: Chạy lại toàn bộ.** Lệnh: `pnpm lint && pnpm typecheck && pnpm test && pnpm build` ở gốc repo. Expected: PASS.
- [ ] **Step 5: Commit** — `test(e2e): videos, maps, chat buttons and the Google rating on the stack; docs for plan 2b`
