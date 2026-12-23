# Phase 2, kế hoạch 3: Agent viết bài — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:**

- **Chủ tiệm cấp cho một tài khoản Người viết những token riêng**, thu hồi được, trong A2. Agent dùng token để gọi đúng api mà A2 dùng, với đúng quyền của Người viết: chỉ viết nháp, không đăng.
- **Có một subagent Claude Code "cms-writer"** viết bài nháp đủ 6 thứ tiếng:
  - theo một bảng thuật ngữ chung;
  - dùng từ khóa SEO riêng của từng thứ tiếng;
  - với các bài tiếng Hàn, Trung, Nhật, Pháp, kèm bản dịch ngược sang tiếng Việt để chủ tiệm kiểm nghĩa.
- **Bản dịch ngược nằm cạnh bài trong A2**, và A2 báo khi bài đã sửa sau lúc viết bản dịch ngược.

**Architecture:**

- **Token:** bảng `api_tokens` lưu băm SHA-256 của token, không lưu token. A3 nhận `Authorization: Bearer mrw_…` trong `JwtAuthGuard`, nạp lại tài khoản ở mỗi request như với cookie. Token chỉ dành cho tài khoản `WRITER`, nên CASL giữ nguyên quyền.
- **Công cụ dòng lệnh `tools/cms-writer`:**
  - agent viết bài bằng một tập con của Markdown;
  - công cụ đổi sang `ArticleBody`, kiểm bằng schema của contracts, rồi gọi api;
  - chiều ngược lại cũng có, để agent sửa bài nháp đã có.
- **Agent** là file `.claude/agents/cms-writer.md`. Nó đọc bảng thuật ngữ trong `docs/cms/`, rồi chỉ dùng công cụ trên, không tự gọi api.

**Tech Stack:** như các kế hoạch trước. Công cụ chạy bằng `tsx`: phiên bản ghim, giống chỗ khác trong repo đang dùng. Không thêm thư viện Markdown, vì bộ đọc tự viết chỉ nhận đúng tập cú pháp ở Task 4.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md`:

- §2: "Agent viết bài | api, bằng một tài khoản Người viết | Một subagent của Claude Code";
- §6.5:
  - "agent dùng một tài khoản người viết, với token riêng thu hồi được, gọi cùng api mà A2 dùng";
  - "Agent viết bài … viết cả 6 thứ tiếng; kèm bản dịch ngược sang tiếng Việt cho các bài tiếng Hàn, Trung, Nhật, Pháp; theo một bảng thuật ngữ chung; dùng từ khóa SEO riêng cho từng thứ tiếng (ví dụ tiếng Hàn "다낭 오토바이 렌트")";
  - "Bài viết không ghi cứng con số";
- §6.8: phân quyền bằng CASL, người viết không chạm được dữ liệu khách hay tiền.

## Vị trí trong Phase 2

| #         | Kế hoạch                                         | Trạng thái           |
| --------- | ------------------------------------------------ | -------------------- |
| 1, 2a, 2b | CMS, các trang nội dung, video, bản đồ, đánh giá | Xong                 |
| **3**     | **Agent viết bài** (này)                         | Đang làm             |
| 4         | Theme dịp lễ                                     | Chưa làm             |
| 5         | Trang chủ 3D                                     | Chờ nguồn model (§9) |
| 6         | Đo lường và Naver                                | Chưa làm             |

**Không có trong kế hoạch này:**

- **Agent tải ảnh:** ảnh vẫn do người thêm trong A2. Bộ đọc Markdown từ chối cú pháp ảnh.
- **Agent đăng bài:** Người viết không có quyền đăng; chủ tiệm đọc rồi đăng trong A2.
- **Hạn dùng tự động của token:** token dùng tới khi bị thu hồi; A2 hiện "dùng lần cuối" để chủ tiệm biết token nào còn dùng.
- **Bảng, trích dẫn lồng, HTML thô trong Markdown.**

## Global Constraints

Mọi ràng buộc chung của Phase 1 và các kế hoạch trước vẫn giữ:

- **Ngôn ngữ:** tài liệu tiếng Việt, code tiếng Anh. i18n ở cả A1, A2 và A3: api trả `code`, giao diện dịch.
- **TypeScript:** strict, không `any`, không `eslint-disable`.
- **Cấu trúc code:** không barrel; tách `thing.tsx`, `use-thing.ts`, `thing.module.css`; CSS thuần với token; không viết cứng giá trị.
- **Xong là:** có test cho mọi thay đổi; một task chỉ xong khi qua lint, typecheck, test và build.
- **Commit:** Conventional Commits; tiêu đề ≤ 100 ký tự, chữ đầu viết thường; mỗi dòng body ≤ 100 ký tự.
- **Dữ liệu:** nhật ký thao tác ghi trong cùng transaction; migration chỉ mở rộng; chỉ dùng dữ liệu giả; ghim chính xác phiên bản phụ thuộc.
- **Bảo mật:** repo công khai. Không commit token, `.env` hay dữ liệu thật. Token không bao giờ nằm trong log, nhật ký thao tác, hay phản hồi nào ngoài lần tạo.

## Quyết định của kế hoạch này (đề xuất của Claude, spec không nói)

- **Dạng token:** `mrw_` + 32 byte ngẫu nhiên mã base64url.
  - A3 lưu `sha256` hex của cả chuỗi (cột duy nhất) và `prefix` là 8 ký tự đầu (`mrw_` + 4), để A2 cho chủ tiệm nhận ra token.
  - Token chỉ hiện một lần, lúc tạo.
- **Ai có token:** chỉ tài khoản `WRITER` đang bật, tối đa 5 token chưa thu hồi mỗi tài khoản.
  - Token mất hiệu lực khi: bị thu hồi, tài khoản bị tắt, hoặc vai trò không còn là `WRITER`. A3 kiểm cả ba ở mỗi request.
  - Chỉ chủ tiệm tạo, xem và thu hồi token.
- **Đăng nhập bằng token không phải là một phiên.**
  - Không có `sessionId`.
  - Các route cần phiên (đăng xuất, đổi mật khẩu, danh sách phiên) trả `403 API_TOKEN_NOT_ALLOWED`.
  - Request thay đổi dữ liệu vẫn phải có header `x-csrf-guard: 1`. Công cụ tự gửi header này.
- **`lastUsedAt`** cập nhật tối đa một lần mỗi phút cho mỗi token, để không ghi DB ở mọi request.
- **Bản dịch ngược:**
  - **Lưu ở đâu:** cột `back_translation` cùng `back_translation_revision` của bản nháp từng thứ tiếng. Chỉ có ở `ko`, `zh`, `ja`, `fr` (`BACK_TRANSLATED_LOCALES`). Không vào phiên bản và không lên web.
  - **Quy tắc lưu:**
    - không gửi trường thì giữ nguyên;
    - gửi chuỗi thì thay, và ghi số lần lưu lúc đó;
    - gửi `null` thì xóa.
  - **A2:**
    - chỉ gửi trường này khi ô bản dịch ngược đã bị sửa;
    - báo "đã cũ" khi `revision` của tab lớn hơn `backTranslationRevision`.
- **Markdown của agent:** một tập con cố định (bảng ở Task 4). Cú pháp ngoài tập con làm công cụ báo lỗi kèm số dòng, và không gửi gì.
- **Số liệu của tiệm** viết bằng `{{KHÓA}}` hay `{{KHÓA:modelId}}`, thành node `shopValue`. Agent lấy danh sách khóa và id bằng lệnh `values`, nên không bao giờ viết cứng giá hay giờ mở cửa (§6.5).
- **Bảng thuật ngữ và từ khóa SEO** là bản nháp Claude viết, chờ người bản ngữ duyệt. Agent phải tuân theo bảng, và không tự thêm từ mới vào bảng.

## Review Focus

1. **Token bị lộ:** chủ tiệm thu hồi thì request kế tiếp với token đó nhận `401`. Tắt tài khoản, hay đổi vai trò sang `STAFF`, cũng có tác dụng ngay.
2. **Token gọi route ngoài quyền Người viết:**
   - đăng bài, cài đặt, người dùng, hợp đồng → `403`;
   - route cần phiên (đăng xuất, đổi mật khẩu) → `403 API_TOKEN_NOT_ALLOWED`, và không phiên nào bị đụng tới.
3. **Token không lộ ra đâu sau lần tạo:** không có trong log của api (header `Authorization` đã bị che), nhật ký thao tác, hay danh sách token. Chỉ có `prefix`.
4. **Agent lưu đè lên bản người khác vừa sửa:** khi `baseRevision` đã cũ, api trả `409`, và công cụ báo lỗi chứ không thử lại để ghi đè.
5. **Markdown có bảng, ảnh, HTML, hay khối không đóng:** công cụ báo đúng dòng, không gửi request nào.

Mỗi dòng có test ở task sở hữu nó: dòng 1–3 ở Task 1, dòng 4 ở Task 5, dòng 5 ở Task 4.

## File structure

```
packages/contracts/src/
  api-tokens.ts (+ test): schema, hằng số; errors.ts; audit.ts (2 action mới)
  articles.ts (+ test): BACK_TRANSLATED_LOCALES, backTranslation trong lưu và đọc bản nháp
apps/api/
  prisma/schema.prisma; migrations …_api_tokens (và …_api_token_audit nếu action là enum),
    …_back_translations
  src/modules/api-tokens/{api-tokens.module.ts, api-tokens.service.ts, api-tokens.controller.ts}
  src/common/guards/jwt-auth.guard.ts; src/modules/auth/… (route cần phiên)
  src/modules/authz/casl-ability.factory.ts; src/modules/articles/articles.service.ts
apps/admin/src/
  features/users/components/user-form-page/api-tokens-card/* (+ use-api-tokens.ts)
  lib/users/api-tokens-api.ts; features/content/components/translation-tab/back-translation-field/*
tools/cms-writer/
  package.json, tsconfig.json, eslint.config.mjs, vitest config
  src/{markdown-to-body.ts, body-to-markdown.ts, front-matter.ts, api-client.ts, commands.ts,
    cli.ts} (+ tests)
.claude/agents/cms-writer.md
docs/cms/{bang-thuat-ngu.md, agent-viet-bai.md}
docs/phases/phase-2/{README.md, F2.07-agent-viet-bai.md}
```

---

### Task 1: Token cho Người viết trong contracts và A3

**Files:**

- Create:
  - `packages/contracts/src/api-tokens.ts` (+ `api-tokens.test.ts`);
  - `apps/api/src/modules/api-tokens/{api-tokens.module.ts, api-tokens.service.ts, api-tokens.controller.ts}`;
  - migration `apps/api/prisma/migrations/20261224100000_api_tokens/` (và `20261224095900_api_token_audit` trước nó, nếu action nhật ký là enum Postgres: chỉ `ALTER TYPE … ADD VALUE`, như `20261222100000_article_kinds`).
- Modify:
  - `packages/contracts/src/{errors.ts, audit.ts}`;
  - `apps/api/prisma/schema.prisma`;
  - `apps/api/src/common/guards/jwt-auth.guard.ts`, kiểu `AuthUser` (`apps/api/src/modules/auth/types/jwt-payload.ts`);
  - các route cần phiên trong `apps/api/src/modules/auth/` và `sessions/`;
  - `apps/api/src/modules/authz/{casl-ability.factory.ts, subjects.ts}`, `apps/api/src/app.module.ts`;
  - `apps/admin/src/i18n/messages/vi.json` (mã lỗi và action nhật ký mới, để `vi-coverage.test.ts` qua).
- Test: `apps/api/test/api-tokens.e2e-spec.ts`, `apps/api/src/observability/log-redaction.spec.ts` (nếu cần thêm ca bearer).

**Interfaces:**

- **contracts `api-tokens.ts`:**
  - hằng số: `API_TOKEN_PREFIX = 'mrw_'`, `API_TOKEN_SHOWN_PREFIX_LENGTH = 8`, `API_TOKEN_NAME_MAX = 60`, `API_TOKENS_PER_USER_MAX = 5`;
  - `createApiTokenRequestSchema = z.strictObject({ name: z.string().trim().min(1).max(API_TOKEN_NAME_MAX) })`;
  - `apiTokenSchema = z.object({ id, name, prefix, createdAt, lastUsedAt: timestamp | null, revokedAt: timestamp | null, createdByName: string })`, `ApiToken`;
  - `createdApiTokenSchema = apiTokenSchema.extend({ token: z.string() })`;
  - `apiTokenListSchema = z.object({ data: z.array(apiTokenSchema) })`, mới nhất trước.
- **contracts `errors.ts`:** `API_TOKEN_WRITER_ONLY`, `API_TOKEN_LIMIT`, `API_TOKEN_NOT_ALLOWED`.
- **contracts `audit.ts`:** `API_TOKEN_CREATED`, `API_TOKEN_REVOKED`; `after` ghi `{ userId, name, prefix }`, không bao giờ có token.
- **Prisma `ApiToken`** (bảng `api_tokens`):
  - `id` cuid;
  - `userId` → `User` (`onDelete: Restrict`);
  - `name`, `prefix`, `tokenHash @unique @map("token_hash")`;
  - `createdById` → `User`, `createdAt`, `lastUsedAt?`, `revokedAt?`;
  - `@@index([userId])`.
- **`ApiTokensService`:**
  - `create(actorId, userId, name): Promise<CreatedApiToken>`:
    - tài khoản không có → `404 NOT_FOUND`;
    - không phải `WRITER` đang bật → `409 API_TOKEN_WRITER_ONLY`;
    - đã có 5 token chưa thu hồi → `409 API_TOKEN_LIMIT`;
    - ghi token và nhật ký trong một transaction.
  - `list(userId): Promise<ApiToken[]>`.
  - `revoke(actorId, userId, tokenId): Promise<ApiToken>`: đặt `revokedAt`, ghi nhật ký. Thu hồi lần hai trả nguyên trạng, không ghi nhật ký lần hai.
  - `authenticate(secret: string): Promise<AuthUser | null>`:
    - băm, tìm token chưa thu hồi, có tài khoản đang bật và vai trò `WRITER`;
    - trả `AuthUser` với `sessionId: null` và `tokenId`;
    - cập nhật `lastUsedAt` khi giá trị cũ đã quá 60 giây (`API_TOKEN_TOUCH_INTERVAL_MS`).
- **Route** (chỉ chủ tiệm; CASL `can(Action.Manage, 'ApiToken')` cho `OWNER`):
  - `GET /api/v1/users/:id/tokens`;
  - `POST /api/v1/users/:id/tokens` → `201` kèm `token`;
  - `POST /api/v1/users/:id/tokens/:tokenId/revoke` → `200`.
- **`JwtAuthGuard`:**
  - header `Authorization: Bearer mrw_…` → `authenticate`; `null` thì `401 AUTH_REQUIRED`;
  - không có header đó thì đi đường cookie như hiện nay;
  - route `@Public()` giữ nguyên.
- **`AuthUser`:** `sessionId: string | null`, thêm `tokenId?: string`. Mọi chỗ đọc `sessionId` (đăng xuất, đổi mật khẩu, danh sách hay thu hồi phiên) trả `403 API_TOKEN_NOT_ALLOWED` khi `sessionId === null`. Một decorator `@SessionOnly()` trong guard là đủ.

- [ ] **Step 1: Viết test e2e `api-tokens.e2e-spec.ts`:**
  - **"lets a writer's token draft but not publish"**:
    - chủ tiệm tạo token cho người viết → `201`, `token` bắt đầu bằng `mrw_`, `prefix` là 8 ký tự đầu;
    - `GET /auth/me` với `Authorization: Bearer <token>` → `200`, vai trò `WRITER`;
    - tạo cẩm nang và lưu tab `vi` bằng token, có `x-csrf-guard: 1` → `201` rồi `200`;
    - đăng bằng token → `403`; `PUT /settings` → `403`.
  - **"stops a token at once"**: thu hồi → request kế tiếp `401`. Token thứ hai: tắt tài khoản → `401`. Token thứ ba: đổi vai trò sang `STAFF` → `401`.
  - **"keeps tokens to writers, five at most"**: token cho nhân viên → `409 API_TOKEN_WRITER_ONLY`; token thứ 6 chưa thu hồi → `409 API_TOKEN_LIMIT`; người viết tự tạo token cho mình → `403`.
  - **"refuses session routes with a token"**: `POST /auth/logout` và đổi mật khẩu bằng token → `403 API_TOKEN_NOT_ALLOWED`; phiên cookie của người viết vẫn dùng được.
  - **"never shows the token again"**: `GET /users/:id/tokens` và nhật ký thao tác không chứa chuỗi token; log của request có bearer không chứa token.
  - **"wrong token"**: `Bearer mrw_khong-dung` → `401`.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- api-tokens`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces. So sánh băm bằng tra cứu cột duy nhất, không so chuỗi token trong code.
- [ ] **Step 4: Chạy lại.** Lệnh:

  ```bash
  pnpm --filter @motorent/contracts lint && pnpm --filter @motorent/contracts typecheck \
    && pnpm --filter @motorent/contracts test && pnpm --filter @motorent/contracts build
  cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build
  cd ../admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build
  ```

  Expected: PASS.

- [ ] **Step 5: Commit** — `feat(api): revocable tokens for writer accounts`

---

### Task 2: A2 — chủ tiệm tạo và thu hồi token

**Files:**

- Create:
  - `apps/admin/src/lib/users/api-tokens-api.ts` (+ query hooks theo cách `settings-query.ts` đang làm);
  - `apps/admin/src/features/users/components/user-form-page/api-tokens-card/{api-tokens-card.tsx, use-api-tokens-card.ts, api-tokens-card.module.css}` (+ test).
- Modify: `user-form-page` (gắn card khi tài khoản là `WRITER`), `apps/admin/src/testing/msw/handlers.ts`, `apps/admin/src/i18n/messages/vi.json`.

**Interfaces:**

- **Card "Token cho agent viết bài"** chỉ hiện ở trang sửa một tài khoản `WRITER`, khi người xem là chủ tiệm.
  - Mỗi token là một dòng: tên, `prefix…`, "Tạo lúc", "Dùng lần cuối" (hay "Chưa dùng"), và trạng thái "Đã thu hồi" hoặc nút "Thu hồi".
  - Nút "Thu hồi" mở hộp xác nhận "Thu hồi token {name}? Agent dùng token này sẽ bị từ chối ngay."
- **"Tạo token":** hộp thoại có ô "Tên" (gợi ý: "Ví dụ: Agent trên máy của Tùng").
  - Tạo xong, hộp thoại hiện token đúng một lần, kèm nút "Chép".
  - Lời dặn: "Token chỉ hiện một lần. Cất vào trình quản lý mật khẩu. Ai có token này viết được bài nháp dưới tên người viết này."
  - Đóng hộp thoại thì token biến khỏi bộ nhớ của trang, kể cả cache của query.
- **Lỗi:** `API_TOKEN_LIMIT` hiện câu đã dịch trong `vi.json`, không phải mã.
- Ngày giờ định dạng theo cách A2 đang làm (giờ tiệm).

- [ ] **Step 1: Viết test** (MSW):
  - **"lists a writer's tokens"**: hai token, một đã thu hồi → một nút "Thu hồi", một chữ "Đã thu hồi";
  - **"shows a new token once"**: tạo → hộp thoại có token và nút "Chép"; đóng rồi mở lại card → không còn token trên trang;
  - **"revokes after asking"**: bấm "Thu hồi", xác nhận → request `POST …/revoke`, dòng chuyển "Đã thu hồi";
  - **"no card for staff"**: trang sửa một tài khoản `STAFF` → không có card.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): the owner creates and revokes a writer's tokens`

---

### Task 3: Bản dịch ngược cạnh bản nháp

**Files:**

- Create:
  - migration `apps/api/prisma/migrations/20261224100100_back_translations/`;
  - `apps/admin/src/features/content/components/translation-tab/back-translation-field/{back-translation-field.tsx, use-back-translation-field.ts, back-translation-field.module.css}` (+ test).
- Modify:
  - `packages/contracts/src/articles.ts` (+ test);
  - `apps/api/prisma/schema.prisma`;
  - `apps/api/src/modules/articles/{articles.rules.ts, articles.service.ts}`;
  - `apps/admin/src/features/content/{model/editor-values.ts, model/use-article-editor.ts, components/translation-tab/translation-tab.tsx}`, `vi.json`.
- Test: `apps/api/test/articles.e2e-spec.ts`.

**Interfaces:**

- **contracts:**
  - `BACK_TRANSLATED_LOCALES = ['ko', 'zh', 'ja', 'fr'] as const`, `BACK_TRANSLATION_MAX = 20_000`;
  - `saveTranslationRequestSchema` thêm `backTranslation: z.string().max(BACK_TRANSLATION_MAX).nullable().optional()`;
  - `articleTranslationSchema` thêm `backTranslation: string | null` và `backTranslationRevision: number | null`.
- **Prisma `ArticleTranslation`:** `backTranslation String? @map("back_translation")`, `backTranslationRevision Int? @map("back_translation_revision")`.
- **A3, khi lưu tab:**
  - trường không có → giữ cả hai cột;
  - chuỗi → ghi chuỗi, và `backTranslationRevision` là `revision` mới của lần lưu này;
  - `null` → xóa cả hai cột;
  - thứ tiếng ngoài `BACK_TRANSLATED_LOCALES` mà trường có mặt → `400`, lỗi ở ô `backTranslation`;
  - phiên bản, đăng và route công khai không đổi.
- **A2:** ở tab `ko`, `zh`, `ja`, `fr`, dưới trình soạn, có `<details>` "Bản dịch ngược sang tiếng Việt" với một ô nhiều dòng.
  - Chỉ gửi `backTranslation` khi ô đã bị sửa (ô trống thì gửi `null`).
  - Khi `revision > backTranslationRevision`, hiện dòng "Bản dịch ngược viết cho lần lưu thứ {n}; bài đã sửa sau đó."
  - Tab `vi` và `en` không có phần này.

- [ ] **Step 1: Viết test:**
  - **contracts:** `backTranslation` dài 20.001 ký tự → lỗi.
  - **e2e, "keeps a back translation beside the Korean draft"**:
    - lưu tab `ko` có `backTranslation` → `GET` thấy chuỗi đó, `backTranslationRevision` bằng `revision`;
    - lưu lại không gửi trường → chuỗi còn nguyên, `revision` tăng, `backTranslationRevision` không đổi;
    - gửi `null` → cả hai là `null`;
    - lưu tab `en` có trường → `400`.
  - **A2:**
    - tab `ko` có bản dịch ngược với `backTranslationRevision` nhỏ hơn `revision` → hiện dòng "bài đã sửa sau đó";
    - sửa nội dung bài nhưng không đụng ô bản dịch ngược rồi lưu → body của `PUT` không có `backTranslation`;
    - tab `vi` → không có phần bản dịch ngược.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Migration chỉ thêm cột cho phép null.
- [ ] **Step 4: Chạy lại.** Lệnh như Step 4 của Task 1. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(content): a back translation beside each Korean, Chinese, Japanese and French draft`

---

### Task 4: `tools/cms-writer` — Markdown ⇄ thân bài

**Files:**

- Create:
  - `tools/cms-writer/{package.json, tsconfig.json, eslint.config.mjs, vitest.config.mts}`: theo cấu hình của `packages/contracts`. Package riêng tư `@motorent/cms-writer`, có `lint`, `typecheck`, `test`, `"cms": "tsx src/cli.ts"`; phụ thuộc `@motorent/contracts` (workspace).
  - `tools/cms-writer/src/markdown-to-body.ts` (+ test);
  - `tools/cms-writer/src/body-to-markdown.ts` (+ test).
- Move: `apps/admin/src/features/content/model/youtube-id.ts` (+ test) sang `packages/contracts/src/youtube.ts` (+ test); A2 import từ `@motorent/contracts/youtube`, hành vi và test giữ nguyên.

**Interfaces:**

- `markdownToBody(markdown: string): { ok: true; body: ArticleBody } | { ok: false; line: number; reason: MarkdownProblem }`.
  - `MarkdownProblem` là một union chuỗi tiếng Anh cố định, ví dụ `'unsupported-image'`, `'unsupported-table'`, `'unsupported-html'`, `'unclosed-callout'`, `'list-too-deep'`, `'unknown-shop-value'`, `'bad-video-link'`, `'bad-map'`.
  - Kết quả luôn qua `articleBodySchema`.
- `bodyToMarkdown(body: ArticleBody): string`. Khối `image` ra dòng `<!-- image: <photoId> -->`; gặp lại dòng này thì `markdownToBody` giữ nguyên ảnh đó. Agent không tạo được ảnh mới, nhưng sửa bài thì không làm mất ảnh có sẵn.
- **Tập cú pháp:**

  | Markdown                                                                                          | Thân bài                                                                           |
  | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
  | đoạn cách nhau bởi dòng trống; dòng liền nhau nối bằng khoảng trắng                               | `paragraph`                                                                        |
  | dòng kết thúc bằng `\` (backslash)                                                                | `hardBreak`                                                                        |
  | `## ` / `### `                                                                                    | `heading` cấp 2 / 3                                                                |
  | `- ` / `1. ` (số đầu thành `start`), thụt 2 khoảng trắng mỗi cấp, tối đa `ARTICLE_LIST_MAX_DEPTH` | danh sách                                                                          |
  | `**đậm**`, `*nghiêng*`, `[chữ](href)` (href qua `linkHrefSchema`)                                 | mark                                                                               |
  | `> [!INFO]` hay `> [!WARNING]` rồi các dòng `> …`                                                 | `callout` (tone `info` / `warning`)                                                |
  | `{{DELIVERY_FREE_DISTANCE}}`, `{{MODEL_DAY:<modelId>}}`                                           | `shopValue` (khóa thuộc `SHOP_VALUE_KEYS`)                                         |
  | `::video[Tiêu đề](link YouTube)`                                                                  | `video` (mã lấy bằng `parseYouTubeId`, chuyển từ A2 vào contracts ở task này)      |
  | `::map[Tên địa điểm](lat,lng,zoom)`                                                               | `map`                                                                              |
  | `::chat`                                                                                          | `chatButtons`                                                                      |
  | `<!-- image: <photoId> -->`                                                                       | `image` có sẵn (giữ `alt` và `caption` qua `<!-- image: id \| alt \| caption -->`) |

- Mọi thứ khác (`![…]`, `|` đầu dòng như bảng, thẻ HTML, `#`, `####`, khối code) → lỗi kèm số dòng.

- [ ] **Step 1: Viết test:**
  - **"turns every supported line into its block"**: một bài Markdown có đủ các dòng trong bảng → `toEqual` một `ArticleBody` viết tay.
  - **"round-trips"**: `markdownToBody(bodyToMarkdown(fixture))` bằng `fixture`, với `fixture` là `packages/contracts/src/testing/article-body-2026-12b.json`.
  - **"refuses what it does not know"**, `it.each`: ảnh, bảng, `<b>`, `#`, callout không đóng, danh sách 4 cấp, `{{PRICE}}`, link video không phải YouTube → đúng `reason` và đúng `line`.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/cms-writer test`. Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Đọc từng dòng (state machine), không dùng regex cho cả khối.
- [ ] **Step 4: Chạy lại.** Lệnh: `pnpm --filter @motorent/cms-writer lint && pnpm --filter @motorent/cms-writer typecheck && pnpm --filter @motorent/cms-writer test`, rồi `pnpm lint && pnpm typecheck` ở gốc. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(tools): markdown to article bodies and back, for the writer agent`

---

### Task 5: `tools/cms-writer` — các lệnh gọi api

**Files:**

- Create: `tools/cms-writer/src/{front-matter.ts, api-client.ts, commands.ts, cli.ts}` (+ test cho ba file đầu và `commands.ts`).
- Modify: `.gitignore` nếu cần (đã bỏ qua `.env*` thì thôi).

**Interfaces:**

- **Biến môi trường:** `MOTORENT_API_URL` (gốc api, ví dụ `https://motorent-api.t2g.io.vn`) và `MOTORENT_API_TOKEN`. Thiếu biến nào thì báo rõ tên biến, thoát mã 2. Không bao giờ in token.
- **`createApiClient({ baseUrl, token, fetch })`:**
  - mọi request có `Authorization: Bearer`; request thay đổi dữ liệu có thêm `x-csrf-guard: 1`;
  - phản hồi lỗi `application/problem+json` thành `ApiError { status, code }`;
  - phản hồi đúng được parse bằng schema của contracts.
- **File bài nháp** = front matter rồi Markdown:

  ```
  ---
  title: …
  slug: …
  description: …
  ---
  (Markdown, Task 4)
  ```

  - Tùy chọn `--back <file>`: file Markdown thuần của bản dịch ngược, chỉ nhận cho `ko`, `zh`, `ja`, `fr`.
  - `parseDraftFile(text): { ok: true; draft } | { ok: false; line; reason }`.

- **Lệnh** (`pnpm --filter @motorent/cms-writer cms <lệnh>`):
  - `whoami` → tên và vai trò;
  - `list` → các bài: id, đích, tiêu đề, trạng thái từng thứ tiếng;
  - `show <id> <locale>` → in file bài nháp (front matter + `bodyToMarkdown`) để sửa;
  - `values` → các khóa `{{…}}` dùng được, kèm giá trị hiện tại và tên dòng xe;
  - `create-guide <locale> <file>` → tạo cẩm nang với tab đó, in id;
  - `save <id> <locale> <file> [--back <file>]` → đọc `revision` hiện tại, rồi `PUT` với `baseRevision` đó (`seenViRevision` lấy từ bài).
- **`409` khi lưu:** in "Bài đã bị sửa từ lúc bạn đọc; chạy `show` lấy bản mới rồi sửa lại", thoát mã 1. Không thử lại.
- `commands.ts` xuất từng lệnh thành hàm nhận `ApiClient` và trả chuỗi kết quả. `cli.ts` chỉ đọc tham số, gọi hàm, in kết quả và đặt mã thoát.

- [ ] **Step 1: Viết test** (`fetch` giả):
  - **api-client:** request `PUT` có `Authorization: Bearer mrw_x` và `x-csrf-guard: 1`; lỗi `409 CONFLICT_REVISION` (mã thật trong `errors.ts`) thành `ApiError` có `code`;
  - **front-matter:** thiếu `---` đóng → lỗi kèm dòng; `slug` rỗng vẫn nhận (trang không slug);
  - **commands:**
    - `save` gửi `baseRevision` bằng `revision` vừa đọc;
    - `save` nhận `409` → chuỗi lỗi ở trên, không có request `PUT` thứ hai;
    - `save` với Markdown lỗi → không có request nào;
    - `save … --back` ở `en` → lỗi, không request;
    - `values` in đủ khóa từ `GET /articles/shop-values`.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** Lệnh như Step 4 của Task 4. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(tools): cms-writer commands that draft articles through the api`

---

### Task 6: Agent `cms-writer`, bảng thuật ngữ và hướng dẫn

**Files:**

- Create:
  - `.claude/agents/cms-writer.md`;
  - `docs/cms/bang-thuat-ngu.md`;
  - `docs/cms/agent-viet-bai.md`.

**Interfaces:**

- **`.claude/agents/cms-writer.md`**, frontmatter `name: cms-writer`, `description` (khi nào dùng), `tools: Bash, Read, Write, Glob, Grep`. Thân viết bằng tiếng Anh (code và prompt theo quy tắc repo), gồm:
  1. Đọc `docs/cms/bang-thuat-ngu.md` trước; mọi thuật ngữ trong bảng phải dùng đúng bản dịch của bảng.
  2. Chạy `whoami` để biết token dùng được. Chạy `values` để có các khóa `{{…}}`; không bao giờ viết con số giá, phí, cọc hay giờ mở cửa.
  3. Viết `vi` trước, rồi `en`, `ko`, `zh`, `ja`, `fr`. Mỗi thứ tiếng có tiêu đề, slug riêng (chữ thường, gạch nối; `ko`, `zh`, `ja` dùng slug latin không dấu theo nghĩa), mô tả cho Google 120–160 ký tự, và đưa từ khóa SEO của thứ tiếng đó vào tiêu đề, đoạn đầu và mô tả một cách tự nhiên.
  4. Với `ko`, `zh`, `ja`, `fr`: viết bản dịch ngược sang tiếng Việt, câu sát nghĩa, không trau chuốt, gửi bằng `--back`.
  5. Lưu từng tab bằng `create-guide` rồi `save`. Không bao giờ đăng. Gặp `409` thì `show` lại rồi sửa, không ghi đè.
  6. Sự thật về bằng lái, luật và giá chỉ lấy từ `docs/cms/bang-thuat-ngu.md` (mục "Điều được nói") và các khóa `{{…}}`. Không bịa, không chép bài của tiệm khác.
  7. Cuối cùng báo: id bài, thứ tiếng đã lưu, và những chỗ cần chủ tiệm kiểm.
- **`docs/cms/bang-thuat-ngu.md`** (bản nháp, chờ người bản ngữ duyệt), gồm:
  - bảng thuật ngữ khoảng 25 dòng × 6 thứ tiếng: thuê xe máy, xe số, xe ga, xe điện, giao xe, tới lấy xe, tiền cọc, hộ chiếu (không giữ), bằng lái A1, giấy phép lái xe quốc tế (IDP, Công ước 1968), mũ bảo hiểm, áo mưa, đổ xăng, sạc pin, phạt nguội, trả trễ, gia hạn, đèo Hải Vân, bán đảo Sơn Trà, Hội An, Ngũ Hành Sơn, Mỹ Khê, chợ Hàn, cầu Rồng…;
  - từ khóa SEO chính và phụ của từng thứ tiếng (ví dụ `ko`: "다낭 오토바이 렌트");
  - mục "Điều được nói": các câu đúng về bằng lái và cọc mà tiệm đã chốt, lấy từ nội dung đã có của A1 (bản dịch trong `apps/web/messages/*.json`, mục bằng lái và trang điều khoản). Không thêm luật mới.
- **`docs/cms/agent-viet-bai.md`** (tiếng Việt, cho chủ tiệm):
  1. tạo tài khoản Người viết trong A2;
  2. tạo token ở trang tài khoản đó;
  3. đặt hai biến môi trường trên máy chạy Claude Code (không commit, không dán vào chat);
  4. gọi agent `cms-writer` với chủ đề bài;
  5. đọc bản nháp và bản dịch ngược trong A2, rồi đăng;
  6. thu hồi token khi không dùng nữa.

- [ ] **Step 1: Viết test:** `tools/cms-writer/src/glossary.test.ts` đọc `docs/cms/bang-thuat-ngu.md`, kiểm:
  - mỗi dòng của bảng thuật ngữ có đủ 6 cột không rỗng;
  - mục từ khóa SEO có đủ 6 thứ tiếng.
- [ ] **Step 2: Chạy.** Expected: FAIL (chưa có file).
- [ ] **Step 3: Viết ba file.**
- [ ] **Step 4: Chạy lại.** Lệnh như Step 4 của Task 4, cộng `npx prettier --check docs/cms .claude/agents`. Expected: PASS.
- [ ] **Step 5: Commit** — `docs(cms): the cms-writer agent, its glossary and the owner's guide`

---

### Task 7: E2e của A2 và tài liệu

**Files:**

- Modify:
  - `apps/admin/e2e/accounts.spec.ts` (hay spec quản lý tài khoản đang có);
  - `docs/phases/phase-2/README.md`.
- Create: `docs/phases/phase-2/F2.07-agent-viet-bai.md`.

**Interfaces:**

- **E2e:**
  - chủ tiệm mở một tài khoản Người viết;
  - tạo token tên `e2e-<run>`; hộp thoại có token bắt đầu bằng `mrw_`;
  - dùng token đó gọi `GET /api/v1/auth/me` qua `request` của Playwright → `200`, vai trò `WRITER`;
  - thu hồi token → gọi lại → `401`.
- **F2.07:** route, màn hình, quy tắc, checklist theo Task 1–6. Ghi việc ngoài code: người bản ngữ duyệt bảng thuật ngữ; chủ tiệm thử agent với một bài thật.
- **README Phase 2:** hàng 3 link tới kế hoạch này, "Đang làm"; thêm F2.07; thêm vào "Ngoài code": "Người bản ngữ duyệt bảng thuật ngữ và từ khóa SEO (`docs/cms/bang-thuat-ngu.md`)".

- [ ] **Step 1: Viết test e2e** như trên.
- [ ] **Step 2: Chạy.** Ổ C: dưới 10 GB trống thì để CI chạy e2e.
- [ ] **Step 3: Viết tài liệu.** Hàng 3 và F2.07 chỉ chuyển "Xong" khi CI của PR xanh hết.
- [ ] **Step 4: Chạy lại toàn bộ.** Lệnh: `pnpm lint && pnpm typecheck && pnpm test && pnpm build` ở gốc. Expected: PASS.
- [ ] **Step 5: Commit** — `test(e2e): a writer's token works until revoked; docs for plan 3`
