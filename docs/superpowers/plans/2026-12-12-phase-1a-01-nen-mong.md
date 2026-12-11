# Phase 1a, kế hoạch 1/6: Nền móng — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chủ tiệm đăng nhập được vào A2 trên Production và tự tạo, khóa, đặt lại mật khẩu tài khoản nhân viên. Mỗi lần merge vào `main` được kiểm tra, sao lưu database rồi mới triển khai, có smoke test và tự quay về bản cũ khi lỗi.

**Architecture:** Monorepo pnpm gồm:

- `apps/api`: lấy từ SC2, NestJS 11, Prisma 7, PostgreSQL.
- `apps/admin`: Vite + React, dựng giao diện Vitrea với màu nhấn đỏ.
- `packages/contracts`: schema zod dùng chung.
- `packages/brand`: font và logo.

A2 gọi api cùng origin qua `/api`. Đăng nhập bằng JWT ngắn hạn trong cookie httpOnly, cộng một phiên làm mới lưu trong bảng `sessions`. Trên VPS:

- `admin` (Caddy phục vụ file tĩnh), `api` và `postgres` chạy bằng Docker Compose;
- Caddy chung của VPS lo HTTPS và basic auth;
- GitHub Actions build image lên GHCR rồi gọi script triển khai qua SSH.

**Tech Stack:**

- Node 24.17.0, pnpm 11.12.0, TypeScript 5.9.3.
- API: NestJS 11, Prisma 7 + `@prisma/adapter-pg`, PostgreSQL 17, CASL 7, argon2, Jest 30 + Testcontainers.
- A2: React 19, Vite, React Router 7, TanStack Query 5, react-hook-form + zod 4, use-intl, Vitest + Testing Library + MSW, Playwright.
- Hạ tầng: Caddy 2, Docker Compose, GitHub Actions, GHCR, AWS S3 (sao lưu).

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md` (đã duyệt 2026-12-12).

## Vị trí trong Phase 1a

Phase 1a quá lớn cho một kế hoạch, nên chia thành 6 kế hoạch. Mỗi kế hoạch cho ra phần mềm chạy được. Kế hoạch sau chỉ viết khi kế hoạch trước đã merge, để bám vào code thật.

| #     | Kế hoạch                    | Kết quả dùng được                                                                                                                         |
| ----- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **1** | **Nền móng** (tài liệu này) | Đăng nhập, tài khoản, nhật ký thao tác (phần ghi), triển khai, sao lưu                                                                    |
| 2     | Xe, giá và cài đặt          | Cơ sở, dòng xe, xe, 4 mức giá và hàm tính giá, bảng phí, phí giao, cài đặt tiệm                                                           |
| 3     | Khách, đơn giữ, lịch xe     | Khách, người lái, đơn giữ (cảnh báo trùng lịch, đánh dấu quá giờ), lịch xe                                                                |
| 4     | Hợp đồng và ảnh             | Nhập hợp đồng từ giấy, ảnh bắt buộc (S3 riêng tư, hàng chờ khi mạng yếu), tiền cọc, khoản thu, giảm giá, phụ thu                          |
| 5     | Gia hạn, đổi xe, trả xe     | Các phụ lục, biên bản trả xe, khấu trừ cọc, hoàn tiền                                                                                     |
| 6     | Kiểm soát và hoàn thiện     | Màn hình Hôm nay, doanh thu và CSV, tiền cuối ngày, cảnh báo, tra cứu, phạt nguội, xem nhật ký, hiệu ứng Vitrea, việc trước khi dùng thật |

## Việc của bạn trước Task 9

Task 1–8 chạy hoàn toàn trên máy của bạn. Task 9 cần những việc sau, ngoài code:

1. **Caddy của VPS.** Deployer của ai-orchestrator ghi lại toàn bộ `/etc/ao/caddy/Caddyfile` sau mỗi lượt (`lib/release/caddy.mjs`: "Any edit here is overwritten at the next deploy"). Cần sửa kit, trong repo kit, để:
   - Caddyfile nó sinh ra có thêm dòng `import /etc/ao/caddy/sites.d/*.caddy`;
   - container `caddy` gắn thư mục `/etc/ao/caddy/sites.d` ở cùng đường dẫn.

   Chưa có điều này thì Task 9 dừng ở bước Caddy.

2. **DNS:** bản ghi A cho `motorent-admin.t2g.io.vn` và `motorent-api.t2g.io.vn` trỏ về VPS. Không cần nếu `t2g.io.vn` đã có bản ghi `*`.
3. **GitHub:** một repo riêng tư cho dự án, cùng các secret ở Task 9 bước 1.
4. **AWS:**
   - bucket S3 riêng tư ở `ap-southeast-1` cho bản sao lưu;
   - quy tắc lifecycle xóa object dưới prefix `db/` sau 30 ngày;
   - một IAM user chỉ có `s3:PutObject`, `s3:GetObject`, `s3:ListBucket` trên bucket đó.

## Global Constraints

Chép từ spec; mọi task đều phải theo.

- Trả lời và viết tài liệu bằng tiếng Việt có dấu; code viết bằng tiếng Anh (§4.3).
- Đa ngôn ngữ từ ngày đầu, không viết cứng chuỗi hay giá trị (§4.3).
- TypeScript strict, không dùng `any`, không dùng `eslint-disable`, không dùng barrel file (§4.3).
- JSX, logic và style tách thành file riêng; theo token của design system (§4.3).
- Luôn có test (§4.3).
- CSS thuần với token và CSS Modules, không Tailwind; trên `<html>` có `data-mode` (light hoặc dark) (§6.1).
- A2 dùng giao diện Vitrea, đổi màu nhấn xanh lam sang đỏ; Vitrea có sẵn bản sáng và tối (§6.7).
- Ưu tiên điện thoại 375 px, vì nhân viên làm thủ tục bằng điện thoại (§6.7).
- A2 dùng tiếng Việt ở Phase 1, nhưng chuỗi vẫn đi qua i18n (§6.7).
- Font: Urbanist (font của Vitrea) không có subset vietnamese, chỉ có latin-ext (`design-extract/vitrea/assets/fonts-manifest.json`). Theo §6.7, A2 dùng Google Sans Flex:
  - trục ROND cố định 100, độ đậm 400–900;
  - chỉ subset latin và vietnamese (§6.6.5).
- Đăng nhập dùng JWT của SC2, token trong cookie httpOnly, giới hạn số lần thử bằng throttler (§6.8).
- Phân quyền ở api bằng CASL (§6.8).
- Nhật ký thao tác: ai, lúc nào, làm gì, giá trị cũ và mới (§6.3.1).
- Môi trường:
  - một môi trường Production trên VPS 4 GB; trước Phase 1a mọi host có basic auth và `noindex` (§6.2);
  - đặt giới hạn bộ nhớ cho từng container (§6.2);
  - không làm ảnh hưởng hay bị ghi đè cấu hình của private-car-v1 trên Caddy (§6.2).
- Triển khai khi merge vào `main` theo đúng thứ tự (§6.2):
  1. lint, kiểm kiểu, test;
  2. build image;
  3. sao lưu database;
  4. migration;
  5. khởi động bản mới;
  6. smoke test;
  7. lỗi thì chạy lại image cũ.

  Lighthouse CI chưa có ở đây vì A1 chưa có.

- Migration tương thích ngược theo kiểu mở rộng trước, thu gọn sau (§6.2).
- Sao lưu (§6.2):
  - `pg_dump` mỗi đêm và trước mỗi lần triển khai, đẩy lên S3, giữ 30 ngày;
  - thử khôi phục một lần trước Phase 1a.
- Không dùng bộ công cụ ai-orchestrator, Jira hay các lệnh `/ao-*` (§6.11).
- Theo dõi tiến độ trong `docs/phases/`. Chỉ có 4 trạng thái: Chưa làm, Đang làm, Xong, Đã phát hành (§6.11).
- Commit theo Conventional Commits (commitlint của SC2).
- Giờ lưu ở UTC, hiển thị theo `Asia/Ho_Chi_Minh`.

## Review Focus

Những tình huống spec không nói rõ nhưng dễ gây khó chịu nhất cho người dùng thật. Mỗi dòng có test ở task được ghi kèm.

1. **Chủ tiệm đăng nhập trên điện thoại và máy tính cùng lúc:** không thiết bị nào bị đăng xuất. Mỗi lần đăng nhập là một phiên riêng (Task 4).
2. **Hai tab A2 cùng làm mới token lúc access token hết hạn:** không bị đăng xuất. Refresh token cũ còn dùng được 30 giây sau khi đã xoay vòng (Task 4).
3. **Gõ tên đăng nhập trên điện thoại:** bàn phím tự viết hoa chữ đầu và thêm khoảng trắng ("Lan "). Hệ thống coi "Lan " và "lan" là một tên, khi đăng nhập cũng như khi tạo tài khoản (Task 2, Task 5).
4. **Chủ tiệm khóa hoặc hạ quyền tài khoản chủ tiệm cuối cùng:** api từ chối, để tiệm không bị khóa ngoài hệ thống (Task 5).
5. **Nhân viên bị khóa giữa ca:** mất quyền ở request kế tiếp, không phải chờ token hết hạn (Task 5).

---

## Cấu trúc file

```
.
├── package.json                    script chạy cho mọi package (pnpm -r)
├── pnpm-workspace.yaml             apps/*, packages/*, allowBuilds
├── CLAUDE.md                       quy tắc §4.3 của spec
├── docker-compose.yml              Postgres cho máy của bạn
├── .github/workflows/ci.yml        kiểm tra, build image, e2e trên stack Docker
├── .github/workflows/deploy.yml    đẩy image, gọi triển khai trên VPS
├── docs/phases/…                   theo dõi tiến độ
├── docs/runbook/backup-restore.md
├── packages/contracts/src/         roles.ts, auth.ts, users.ts, errors.ts, http.ts, audit.ts (+ *.test.ts)
├── packages/brand/                 fonts/, logo/, scripts/build-fonts.py
├── apps/api/                       từ SC2; modules auth, users, audit, authz; common/pipes, common/clock
├── apps/admin/                     src/app, src/components, src/features/{auth,users}, src/lib, src/i18n, src/styles; e2e/
└── infra/                          compose.yaml, compose.local.yaml, caddy/, scripts/, env.production.example
```

---

### Task 1: Khởi tạo repo, monorepo và theo dõi tiến độ

**Files:**

- Create: `package.json`, `pnpm-workspace.yaml`, `.nvmrc`, `.editorconfig`, `.prettierrc`, `.prettierignore`, `.gitignore`, `commitlint.config.mjs`, `.husky/pre-commit`, `.husky/commit-msg`, `CLAUDE.md`
- Create: `docs/phases/README.md`, `docs/phases/phase-1a/README.md`, `docs/phases/phase-1a/F1a.01-dang-nhap-tai-khoan.md`, `docs/phases/phase-1a/F1a.02-ha-tang.md`

**Interfaces:**

- Produces: script ở root `lint`, `typecheck`, `test`, `test:e2e`, `build`, và `format:check`. Các task sau chỉ thêm package, không sửa các script này.
  - Mỗi script chạy `pnpm --filter @motorent/contracts --if-present run build` trước, rồi `pnpm -r --if-present run <tên>`.
  - Lý do build contracts trước: api và admin đọc contracts từ `dist/`.

- [ ] **Step 1: Khởi tạo git và file cấu hình**

  - Chạy `git init -b main` ở thư mục dự án.
  - Lấy nguyên từ SC2 (`D:\Document\1Khoahoc\4LapTrinh\nestjs\00-tungph7-codebase1-api-nestjs`): `.nvmrc` (24.17.0), `.editorconfig`, `.prettierrc`, `commitlint.config.mjs`.
  - `.gitignore`: lấy của SC2, đổi các đường dẫn bắt đầu bằng `/` thành mẫu không có `/` đầu (`dist`, `coverage`, `node_modules`, `src/generated/`). Thêm:
    - `.superpowers/`, `playwright-report/`, `test-results/`, `*.tsbuildinfo`;
    - `misc/inspiration-designs/`: ảnh thiết kế của bên thứ ba, không đưa lên repo công khai.
  - `package.json` ở root:
    - `"private": true`, `"packageManager": "pnpm@11.12.0"`, `"engines": { "node": ">=24", "pnpm": ">=11" }`;
    - các script ở mục Interfaces, thêm `"prepare": "husky"`;
    - devDependencies (ghim đúng bản của SC2): `husky`, `lint-staged`, `@commitlint/cli`, `@commitlint/config-conventional`, `prettier`.
  - `lint-staged`: `"*.{json,md,yml,yaml,css}": "prettier --write"`. Mỗi package tự lint file TS của mình bằng script `lint`.
  - `pnpm-workspace.yaml`: `packages: ['apps/*', 'packages/*']` cộng nguyên khối `allowBuilds` của SC2.
  - `.husky/pre-commit`: `pnpm lint-staged`. `.husky/commit-msg`: `pnpm exec commitlint --edit "$1"`.

- [ ] **Step 2: Viết `CLAUDE.md`**

  Gồm:
  - các quy tắc ở §4.3 của spec, gần như nguyên văn: tiếng Việt cho trao đổi và tài liệu, tiếng Anh cho code; i18n từ đầu; TS strict, không `any`, không `eslint-disable`, không barrel file; JSX, logic, style tách file; theo token; luôn có test;
  - dòng "Không dùng ai-orchestrator, Jira hay `/ao-*`; build bằng plugin superpowers";
  - đường dẫn tới spec và `docs/phases/`.

- [ ] **Step 3: Viết tài liệu theo dõi tiến độ**

  - `docs/phases/README.md`: bảng gồm cột Phase, Trạng thái, Ngày phát hành, với các dòng 1a, 1b, 2, 3. Tất cả ở trạng thái "Chưa làm".
  - `docs/phases/phase-1a/README.md`:
    - mục tiêu, lấy từ §6.10;
    - bảng 6 kế hoạch ở mục "Vị trí trong Phase 1a" của tài liệu này;
    - điều kiện dùng thật: license Vitrea, xác minh quy định về ảnh giấy tờ, thử khôi phục;
    - bảng tính năng.
  - `F1a.01-dang-nhap-tai-khoan.md`:
    - mô tả;
    - mã màn hình `ADM-AUTH01` (Đăng nhập), `ADM-USER01` (Danh sách tài khoản), `ADM-USER02` (Tạo, sửa tài khoản);
    - checklist api, admin, test;
    - trạng thái "Đang làm".
  - `F1a.02-ha-tang.md`: checklist cho CI, triển khai, sao lưu, thử khôi phục; trạng thái "Đang làm".

- [ ] **Step 4: Kiểm tra commitlint chặn commit sai mẫu**

  Chạy:

  ```bash
  pnpm install
  echo "bad message" | pnpm exec commitlint
  ```

  Kết quả đúng: commitlint thoát với mã khác 0 và báo `subject may not be empty` hoặc `type may not be empty`.

- [ ] **Step 5: Commit và tạo repo GitHub công khai**

```bash
git add -A
git commit -m "chore: initialise pnpm monorepo and phase tracking"
gh repo create motorent --public --source . --remote origin --push
```

Repo là public, nên trước mỗi lần push phải chắc chắn:

- không có file `.env` nào trừ `.env.example`;
- không có khóa, mật khẩu hay dữ liệu cá nhân thật.

---

### Task 2: `packages/contracts`, schema dùng chung

**Files:**

- Create: `packages/contracts/package.json`, `tsconfig.json`, `tsup.config.ts`, `vitest.config.ts`, `eslint.config.mjs`
- Create: `packages/contracts/src/roles.ts`, `auth.ts`, `users.ts`, `errors.ts`, `http.ts`, `audit.ts`
- Test: `packages/contracts/src/auth.test.ts`, `packages/contracts/src/users.test.ts`

**Interfaces:**

- Produces, mỗi file là một subpath export, không có file `index`:
  - `@motorent/contracts/roles`:
    - `ROLES = ['OWNER', 'STAFF'] as const`;
    - `type Role`;
    - `roleSchema`.
  - `@motorent/contracts/auth`:
    - `USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/`;
    - `usernameSchema`: trim, viết thường, rồi kiểm mẫu. Sai mẫu thì là issue `custom` có `params.key = 'usernameFormat'`;
    - `loginRequestSchema`: `{ username, password: string 1–128 }`, cùng `type LoginRequest`;
    - `sessionUserSchema` và `type SessionUser = { id: string; username: string; displayName: string; role: Role }`.
  - `@motorent/contracts/users`:
    - `newPasswordSchema`: string 12–128;
    - `createUserRequestSchema`: `{ username, displayName: trim 1–80, password: newPasswordSchema, role }`;
    - `updateUserRequestSchema`: `{ displayName?, role?, isActive? }`, có ít nhất một trường;
    - `resetPasswordRequestSchema`: `{ password: newPasswordSchema }`;
    - `userSummarySchema`: `{ id, username, displayName, role, isActive, lastLoginAt: string | null, createdAt: string }`, ngày theo ISO 8601;
    - `userListResponseSchema`: `{ data: UserSummary[] }`;
    - type tương ứng cho từng schema.
  - `@motorent/contracts/errors`:
    - `ERROR_CODES`, một object hằng gồm: `VALIDATION_FAILED`, `AUTH_REQUIRED`, `AUTH_INVALID_CREDENTIALS`, `AUTH_ACCOUNT_DISABLED`, `AUTH_REFRESH_INVALID`, `CSRF_HEADER_MISSING`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT_USERNAME_TAKEN`, `OWNER_REQUIRED`, `RATE_LIMITED`, `INTERNAL_ERROR`;
    - `type ErrorCode`;
    - `fieldErrorSchema = { field?: string; message: string }`;
    - `problemDetailsSchema` theo RFC 9457, có `code` và `errors`. Hình dạng giống `ProblemDetails` của SC2.
  - `@motorent/contracts/http`: `API_PREFIX = '/api/v1'`, `CSRF_HEADER = 'x-csrf-guard'`, `CSRF_HEADER_VALUE = '1'`.
  - `@motorent/contracts/audit`: `AUDIT_ACTIONS = ['USER_CREATED', 'USER_UPDATED', 'USER_PASSWORD_RESET'] as const`, `type AuditAction`, `AUDIT_ENTITY_TYPES = ['User'] as const`, `type AuditEntityType`. Các kế hoạch sau thêm vào hai danh sách này.

- [ ] **Step 1: Dựng package**

  - `package.json`:
    - `"name": "@motorent/contracts"`, `"type": "module"`, `"sideEffects": false`;
    - exports:
      ```json
      "exports": {
        "./*": {
          "import": { "types": "./dist/*.d.ts", "default": "./dist/*.js" },
          "require": { "types": "./dist/*.d.cts", "default": "./dist/*.cjs" }
        }
      }
      ```
    - scripts: `build` (tsup), `lint`, `typecheck`, `test` (`vitest run`);
    - dependency `zod` 4.4.3;
    - devDependencies `tsup`, `vitest` 4.1.9, `typescript` 5.9.3, eslint như SC2. Mọi bản đều ghim chính xác.
  - `tsup.config.ts`:
    - một entry cho mỗi file trong `src/` không phải `*.test.ts`;
    - `format: ['esm', 'cjs']`, `dts: true`, `clean: true`.
    - Lý do cần cả hai định dạng: api là CommonJS, còn admin là ESM.

- [ ] **Step 2: Viết test, cho chạy và thấy test fail**

  ```ts
  // packages/contracts/src/auth.test.ts
  import { describe, expect, it } from 'vitest';
  import { loginRequestSchema, usernameSchema } from './auth';

  describe('usernameSchema', () => {
    it('trims and lowercases what a phone keyboard types', () => {
      expect(usernameSchema.parse('  Lan.Nguyen ')).toBe('lan.nguyen');
    });
    it('rejects spaces inside, and names shorter than 3 characters', () => {
      const inner = usernameSchema.safeParse('la n');
      expect(inner.success).toBe(false);
      expect(inner.error?.issues[0]).toMatchObject({
        code: 'custom',
        params: { key: 'usernameFormat' },
      });
      expect(usernameSchema.safeParse('la').success).toBe(false);
    });
  });

  describe('loginRequestSchema', () => {
    it('accepts any non-empty password up to 128 characters', () => {
      expect(loginRequestSchema.safeParse({ username: 'lan', password: 'x' }).success).toBe(true);
      expect(loginRequestSchema.safeParse({ username: 'lan', password: '' }).success).toBe(false);
      expect(
        loginRequestSchema.safeParse({ username: 'lan', password: 'x'.repeat(129) }).success,
      ).toBe(false);
    });
  });
  ```

  ```ts
  // packages/contracts/src/users.test.ts
  import { describe, expect, it } from 'vitest';
  import { createUserRequestSchema, updateUserRequestSchema } from './users';

  const valid = {
    username: 'Minh',
    displayName: ' Minh ',
    password: 'a'.repeat(12),
    role: 'STAFF',
  };

  describe('createUserRequestSchema', () => {
    it('normalises username and display name', () => {
      expect(createUserRequestSchema.parse(valid)).toMatchObject({
        username: 'minh',
        displayName: 'Minh',
      });
    });
    it('needs a password of at least 12 characters', () => {
      expect(
        createUserRequestSchema.safeParse({ ...valid, password: 'a'.repeat(11) }).success,
      ).toBe(false);
    });
    it('only knows the roles OWNER and STAFF', () => {
      expect(createUserRequestSchema.safeParse({ ...valid, role: 'ADMIN' }).success).toBe(false);
    });
  });

  describe('updateUserRequestSchema', () => {
    it('rejects an empty change', () => {
      expect(updateUserRequestSchema.safeParse({}).success).toBe(false);
    });
  });
  ```

  Run: `pnpm --filter @motorent/contracts test`. Kết quả đúng: FAIL vì chưa có các module.

- [ ] **Step 3: Viết 6 file trong `src/` theo đúng mục Interfaces**

- [ ] **Step 4: Chạy test, lint, typecheck và build; tất cả phải qua**

  ```bash
  pnpm --filter @motorent/contracts test
  pnpm --filter @motorent/contracts lint
  pnpm --filter @motorent/contracts typecheck
  pnpm --filter @motorent/contracts build
  ```

  Kết quả đúng: test PASS. Thư mục `dist/` có đủ bốn file cho mỗi module, ví dụ `auth.js`, `auth.cjs`, `auth.d.ts`, `auth.d.cts`.

- [ ] **Step 5: Commit**

```bash
git add packages/contracts pnpm-lock.yaml
git commit -m "feat(contracts): add shared auth, user, error and audit schemas"
```

---

### Task 3: `apps/api` từ SC2, schema mới, lỗi có mã

**Files:**

- Create: `apps/api/` bằng cách chép SC2. Bỏ `.git`, `node_modules`, `dist`, `coverage`, `src/generated`, `.env`, `study-guide-impl`, `docs/readme`, `.husky`, `.github`, `commitlint.config.mjs`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `docker-compose.yml`.
- Delete trong bản chép:
  - `src/modules/products`, `src/modules/categories`;
  - `src/app.controller.ts`, `src/app.controller.spec.ts`, `src/app.service.ts`;
  - `src/common/decorators/roles.decorator.ts`, `src/common/guards/roles.guard.ts`;
  - `prisma/migrations/*`, `prisma/seed.ts`;
  - `test/products.e2e-spec.ts`, `test/categories.e2e-spec.ts`, `test/authz.e2e-spec.ts`, `test/auth.e2e-spec.ts`, `test/app.e2e-spec.ts`;
  - `test/security.e2e-spec.ts`: file này kiểm CORS và products; Task 4 viết lại phần helmet và giới hạn đăng nhập.
- Giữ: `test/health.e2e-spec.ts`, `test/swagger.e2e-spec.ts`. Swagger vẫn ở `/docs`, không nằm dưới tiền tố `api`.
- Modify: `apps/api/package.json`, `prisma/schema.prisma`, `src/app.module.ts`, `src/main.ts`, `src/setup-app.ts`, `src/setup-security.ts`, `src/config/env.validation.ts`, `src/config/app.config.ts`, `src/common/errors/problem-details.ts`, `.env.example`, `README.md`
- Create: `docker-compose.yml` ở root, `apps/api/src/common/pipes/zod-validation.pipe.ts`, `apps/api/src/common/clock/clock.ts`, `apps/api/src/common/clock/clock.module.ts`
- Test: `apps/api/src/common/pipes/zod-validation.pipe.spec.ts`, `apps/api/src/common/errors/problem-details.spec.ts` (sửa), `apps/api/test/health.e2e-spec.ts` (giữ), `apps/api/test/problem.e2e-spec.ts`

**Interfaces:**

- Consumes: `@motorent/contracts/errors` (`ERROR_CODES`, `FieldError`).
- Produces:
  - `ZodValidationPipe`:
    - `new ZodValidationPipe(schema: z.ZodType)`, `transform(value: unknown): unknown`;
    - dữ liệu sai thì ném `BadRequestException({ code: ERROR_CODES.VALIDATION_FAILED, errors: FieldError[] })`;
    - mỗi lỗi có `field = issue.path.join('.')`; `message` là `params.key` nếu có, nếu không thì là `issue.code`.
  - `toProblemDetails(exception, instance, traceId)`:
    - đọc `code` và `errors` (mảng `{ field?, message }`) từ object response của `HttpException`;
    - thiếu `code` thì suy từ status: 401 → `AUTH_REQUIRED`, 403 → `FORBIDDEN`, 404 → `NOT_FOUND`, 429 → `RATE_LIMITED`, 400 → `VALIDATION_FAILED`, từ 500 trở lên → `INTERNAL_ERROR`.
  - `abstract class Clock { abstract now(): Date }` cùng `SystemClock`, cung cấp toàn cục qua `ClockModule` (`@Global`).
  - Mọi route nằm dưới tiền tố `api`: `app.setGlobalPrefix('api', { exclude: ['health', 'health/ready'] })`. Version URI `v1` vẫn giữ, nên đường dẫn có dạng `/api/v1/...`.
  - Prisma models `User`, `Session`, `AuditLog`, enum `Role { OWNER STAFF }`, viết đúng như bước 2.

- [ ] **Step 1: Chép SC2 vào `apps/api` và đổi tên**

  - `package.json`:
    - đổi `"name"` thành `"@motorent/api"`;
    - bỏ `prepare`, `lint-staged`, các devDependency đã nằm ở root (`husky`, `lint-staged`, `@commitlint/*`);
    - thêm `"@motorent/contracts": "workspace:*"`, `zod` 4.4.3, `cookie-parser`, `@types/cookie-parser`;
    - đổi `db:seed` thành `"user:create-owner": "tsx prisma/create-owner.ts"`. File này viết ở Task 5.
  - `docker-compose.yml` ở root:
    - Postgres `postgres:17-alpine`, cổng 5433;
    - user `motorent`, mật khẩu `motorent_dev`, db `motorent`;
    - container `motorent-postgres`, volume `motorent_pgdata`.
  - `.env.example`:
    - `DATABASE_URL="postgresql://motorent:motorent_dev@localhost:5433/motorent?schema=public"`;
    - bỏ `JWT_REFRESH_*` và `CORS_ORIGIN`;
    - thêm các biến ở bước 3.
  - `README.md`: viết lại thành hướng dẫn chạy ngắn, khoảng 30 dòng.

- [ ] **Step 2: Viết lại `prisma/schema.prisma`, giữ khối generator và datasource của SC2**

  ```prisma
  enum Role {
    OWNER
    STAFF
  }

  model User {
    id           String     @id @default(cuid())
    username     String     @unique
    displayName  String     @map("display_name")
    passwordHash String     @map("password_hash")
    role         Role
    isActive     Boolean    @default(true) @map("is_active")
    lastLoginAt  DateTime?  @map("last_login_at")
    sessions     Session[]
    auditLogs    AuditLog[]
    createdAt    DateTime   @default(now()) @map("created_at")
    updatedAt    DateTime   @updatedAt @map("updated_at")

    @@map("users")
  }

  /// One sign-in on one device. The refresh token is `<id>.<secret>`; only sha256(secret) is stored.
  model Session {
    id                       String    @id @default(cuid())
    userId                   String    @map("user_id")
    user                     User      @relation(fields: [userId], references: [id], onDelete: Cascade)
    refreshTokenHash         String    @map("refresh_token_hash")
    previousRefreshTokenHash String?   @map("previous_refresh_token_hash")
    rotatedAt                DateTime? @map("rotated_at")
    userAgent                String?   @map("user_agent")
    expiresAt                DateTime  @map("expires_at")
    revokedAt                DateTime? @map("revoked_at")
    lastUsedAt               DateTime  @default(now()) @map("last_used_at")
    createdAt                DateTime  @default(now()) @map("created_at")

    @@index([userId])
    @@map("sessions")
  }

  /// Who did what, when, with the values before and after (spec §6.3.1). Rows are never updated or deleted.
  model AuditLog {
    id         String   @id @default(cuid())
    actorId    String   @map("actor_id")
    actor      User     @relation(fields: [actorId], references: [id], onDelete: Restrict)
    action     String
    entityType String   @map("entity_type")
    entityId   String   @map("entity_id")
    before     Json?
    after      Json?
    requestId  String?  @map("request_id")
    createdAt  DateTime @default(now()) @map("created_at")

    @@index([entityType, entityId])
    @@index([createdAt])
    @@map("audit_logs")
  }
  ```

  `action` và `entityType` lưu dạng chuỗi và được kiểm bằng `AUDIT_ACTIONS` ở api. Nhờ vậy, khi các kế hoạch sau thêm loại thao tác thì không cần migration.

  Chạy `docker compose up -d`, rồi `pnpm --filter @motorent/api exec prisma migrate dev --name init`.

- [ ] **Step 3: Cấu hình và bootstrap**

  - `env.validation.ts`, theo cách khai báo bằng class-validator của SC2:
    - giữ `NODE_ENV`, `PORT`, `LOG_LEVEL`, `DATABASE_URL`, `THROTTLE_*`;
    - `JWT_ACCESS_SECRET`: tối thiểu 32 ký tự;
    - `JWT_ACCESS_EXPIRES_IN`: mặc định `'15m'`;
    - `SESSION_TTL_DAYS`: số nguyên 1–90, mặc định 30;
    - `REFRESH_GRACE_SECONDS`: số nguyên 0–120, mặc định 30;
    - `COOKIE_SECURE`: boolean, mặc định `true`;
    - `TRUST_PROXY`: chuỗi, mặc định `'loopback,uniquelocal'`.
  - `app.config.ts`: đưa các biến trên vào namespace `app`.
  - `setup-security.ts`: giữ helmet, bỏ `enableCors`. A2 gọi cùng origin, và web (ở Phase 1b) gọi từ server.
  - `setup-app.ts`:
    - nhận `NestExpressApplication`;
    - thêm `app.use(cookieParser())`;
    - `app.set('trust proxy', <TRUST_PROXY tách theo dấu phẩy>)`;
    - gọi `setGlobalPrefix` như ở mục Interfaces.
  - `main.ts`: tạo app bằng `NestFactory.create<NestExpressApplication>`.
  - `app.module.ts`:
    - bỏ `ProductsModule`, `CategoriesModule`, `RolesGuard`;
    - thêm `ClockModule`.

- [ ] **Step 4: Viết test, cho chạy và thấy test fail**

  ```ts
  // apps/api/src/common/pipes/zod-validation.pipe.spec.ts
  import { BadRequestException } from '@nestjs/common';
  import { loginRequestSchema } from '@motorent/contracts/auth';
  import { ZodValidationPipe } from './zod-validation.pipe';

  describe('ZodValidationPipe', () => {
    const pipe = new ZodValidationPipe(loginRequestSchema);

    it('returns the parsed value', () => {
      expect(pipe.transform({ username: ' Lan ', password: 'p' })).toEqual({
        username: 'lan',
        password: 'p',
      });
    });

    it('throws a VALIDATION_FAILED error that names each field', () => {
      try {
        pipe.transform({ username: 'la n', password: '' });
        fail('expected a BadRequestException');
      } catch (e) {
        expect(e).toBeInstanceOf(BadRequestException);
        expect((e as BadRequestException).getResponse()).toEqual({
          code: 'VALIDATION_FAILED',
          errors: [
            { field: 'username', message: 'usernameFormat' },
            { field: 'password', message: 'too_small' },
          ],
        });
      }
    });
  });
  ```

  Trong `problem-details.spec.ts`, thêm:
  - `new UnauthorizedException({ code: 'AUTH_INVALID_CREDENTIALS', message: 'x' })` cho ra `status 401, code 'AUTH_INVALID_CREDENTIALS'`;
  - `new NotFoundException()` cho ra `code 'NOT_FOUND'`;
  - `new BadRequestException({ code: 'VALIDATION_FAILED', errors: [{ field: 'username', message: 'too_small' }] })` cho ra `errors` giữ nguyên `field`.

  ```ts
  // apps/api/test/problem.e2e-spec.ts (same app bootstrap as SC2's health.e2e-spec.ts, with configureApp)
  it('answers an unknown route under /api/v1 with problem+json and code NOT_FOUND', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/nope').expect(404);
    expect(res.headers['content-type']).toMatch(/application\/problem\+json/);
    expect(JSON.parse(res.text)).toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });
  ```

  Run: `pnpm --filter @motorent/api test` và `pnpm --filter @motorent/api test:e2e`. Kết quả đúng: các test mới FAIL.

- [ ] **Step 5: Viết `ZodValidationPipe`, `Clock` và cập nhật `toProblemDetails` theo mục Interfaces**

- [ ] **Step 6: Chạy toàn bộ kiểm tra của api**

  ```bash
  pnpm --filter @motorent/api lint
  pnpm --filter @motorent/api typecheck
  pnpm --filter @motorent/api test
  pnpm --filter @motorent/api test:e2e
  pnpm --filter @motorent/api build
  ```

  Kết quả đúng:
  - tất cả xanh;
  - `GET /health` và `GET /health/ready` trả 200 (test cũ của SC2);
  - lint không có cảnh báo.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(api): bootstrap api from SC2 with users, sessions and audit schema"
```

---

### Task 4: Đăng nhập bằng cookie, phiên theo thiết bị

**Files:**

- Modify: `apps/api/src/modules/auth/auth.controller.ts`, `auth.service.ts`, `auth.module.ts`, `strategies/jwt.strategy.ts`, `types/jwt-payload.ts`
- Modify: `apps/api/src/modules/users/users.service.ts`: thay `findByEmail` bằng `findByUsername(username: string)`, thêm `touchLastLogin(id: string)`, bỏ `setRefreshTokenHash`.
- Delete: `apps/api/src/modules/auth/dto/*` (thay bằng schema của contracts)
- Create: `apps/api/src/modules/auth/auth.constants.ts`, `auth-cookies.ts`
- Create: `apps/api/src/modules/sessions/sessions.module.ts`, `sessions.service.ts`. Đây là module riêng, export `SessionsService`. `AuthModule` và `UsersModule` (Task 5) đều import module này, nên không có phụ thuộc vòng.
- Create: `apps/api/src/common/guards/csrf-header.guard.ts`
- Test: `apps/api/src/modules/sessions/sessions.service.spec.ts`, `apps/api/src/modules/auth/auth.service.spec.ts` (viết lại), `apps/api/test/auth.e2e-spec.ts`, `apps/api/test/support/seed-user.ts`, `apps/api/test/support/http.ts`

**Interfaces:**

- Consumes:
  - `ZodValidationPipe`, `Clock` (Task 3);
  - `loginRequestSchema`, `SessionUser` (`@motorent/contracts/auth`);
  - `ERROR_CODES`;
  - `CSRF_HEADER`, `CSRF_HEADER_VALUE`.
- Produces:
  - `auth.constants.ts`:
    - `ACCESS_COOKIE = 'mr_at'`, `REFRESH_COOKIE = 'mr_rt'`;
    - `ACCESS_COOKIE_PATH = '/api'`, `REFRESH_COOKIE_PATH = '/api/v1/auth'`.
  - Hai cookie đều có `HttpOnly`, `SameSite=Strict`, và `Secure` theo `COOKIE_SECURE`:
    - `mr_at`: `Max-Age` bằng thời hạn của access token;
    - `mr_rt`: `Max-Age = SESSION_TTL_DAYS`.
  - `type AuthUser = { userId: string; username: string; role: Role; sessionId: string }`. Đây là giá trị của `request.user`.
  - `JwtPayload = { sub: string; sid: string }`. Role không nằm trong token, vì được đọc lại từ DB ở mỗi request.
  - `SessionsService`:
    - `create(userId: string, userAgent: string | null): Promise<{ sessionId: string; refreshToken: string }>`;
    - `rotate(refreshToken: string): Promise<{ userId: string; sessionId: string; refreshToken: string | null }>`. `refreshToken` là `null` khi token đi vào trong khoảng ân hạn: không xoay vòng nữa, chỉ cấp access token mới;
    - `revoke(sessionId: string): Promise<void>`;
    - `revokeAllForUser(userId: string): Promise<void>`;
    - `findActive(sessionId: string): Promise<{ user: { id, username, displayName, role, isActive } } | null>`.
  - Các endpoint. `login`, `refresh` và `logout` gắn `@Public()`, vì access token có thể đã hết hạn; `logout` tìm phiên qua cookie `mr_rt`:
    - `POST /api/v1/auth/login`: trả 200 cùng `SessionUser`, đặt hai cookie;
    - `POST /api/v1/auth/refresh`: trả 204, đặt `mr_at` mới, và `mr_rt` mới nếu đã xoay vòng;
    - `POST /api/v1/auth/logout`: trả 204, thu hồi phiên, xóa hai cookie;
    - `GET /api/v1/auth/me`: trả 200 cùng `SessionUser`.
  - `CsrfHeaderGuard`, guard toàn cục:
    - request `POST`, `PUT`, `PATCH`, `DELETE` thiếu `x-csrf-guard: 1` thì trả 403 với `CSRF_HEADER_MISSING`;
    - kiểm cả `login` và `refresh`;
    - `health` không bị kiểm vì chỉ có GET.
  - Helper test:
    - `seedUser(prisma, { username, password, role, displayName?, isActive? }): Promise<{ id: string }>`;
    - `loginAgent(app, username, password): Promise<request.Agent>`, trả agent đã giữ cookie;
    - `csrf = { 'x-csrf-guard': '1' }`.

- [ ] **Step 1: Viết test của `SessionsService`, cho chạy và thấy test fail**

  Chạy với Prisma mock theo cách của SC2 (`*.service.spec.ts`) và một `Clock` giả có `now()` trả giờ do test đặt.

  ```ts
  describe('SessionsService.rotate', () => {
    it('rotates: returns a new token and stores the old hash as previous', async () => {
      /* … */
    });
    it('within REFRESH_GRACE_SECONDS after a rotation, accepts the previous token without rotating again', async () => {
      // clock = rotatedAt + 29s, token = previous one → resolves { refreshToken: null }
    });
    it('after the grace window, rejects the previous token with AUTH_REFRESH_INVALID and revokes the session', async () => {
      // clock = rotatedAt + 31s → UnauthorizedException code AUTH_REFRESH_INVALID; prisma.session.update called with revokedAt
    });
    it('rejects an unknown secret for a live session and revokes it (stolen token)', async () => {
      /* … */
    });
    it('rejects an expired or revoked session without touching it', async () => {
      /* … */
    });
    it('slides expiresAt to now + SESSION_TTL_DAYS on each rotation', async () => {
      /* … */
    });
  });
  ```

  Run: `pnpm --filter @motorent/api test -- sessions.service`. Kết quả đúng: FAIL.

- [ ] **Step 2: Viết `SessionsService`**

  - Refresh token có dạng `${session.id}.${secret}`, trong đó `secret` là 32 byte ngẫu nhiên từ `crypto.randomBytes`, mã hóa base64url.
  - Hash bằng `sha256` qua `node:crypto`, không dùng argon2: token đủ ngẫu nhiên nên hash nhanh là đủ, theo OWASP Password Storage Cheat Sheet.
  - So sánh hash bằng `timingSafeEqual`.

- [ ] **Step 3: Viết e2e cho đăng nhập, cho chạy và thấy test fail**

  ```ts
  // apps/api/test/auth.e2e-spec.ts — app built as in SC2 (Test.createTestingModule + configureApp)
  describe('Auth (e2e)', () => {
    beforeAll(async () => {
      await seedUser(prisma, { username: 'lan', password: 'staff-password-1', role: 'STAFF', displayName: 'Lan' });
      await seedUser(prisma, { username: 'khoa', password: 'staff-password-2', role: 'STAFF', isActive: false });
    });

    it('logs in with a phone-typed username and sets both cookies', async () => {
      const res = await request(server).post('/api/v1/auth/login').set(csrf)
        .send({ username: ' Lan ', password: 'staff-password-1' }).expect(200);
      expect(res.body).toEqual({ id: expect.any(String), username: 'lan', displayName: 'Lan', role: 'STAFF' });
      const cookies = res.headers['set-cookie'] as unknown as string[];
      expect(cookies.find((c) => c.startsWith('mr_at='))).toMatch(/Path=\/api;.*HttpOnly.*SameSite=Strict/);
      expect(cookies.find((c) => c.startsWith('mr_rt='))).toMatch(/Path=\/api\/v1\/auth;.*HttpOnly.*SameSite=Strict/);
    });

    it('gives the same answer for a wrong password and an unknown user', async () => {
      for (const body of [{ username: 'lan', password: 'wrong' }, { username: 'nobody', password: 'wrong' }]) {
        const res = await request(server).post('/api/v1/auth/login').set(csrf).send(body).expect(401);
        expect(JSON.parse(res.text)).toMatchObject({ code: 'AUTH_INVALID_CREDENTIALS' });
      }
    });

    it('refuses a disabled account with AUTH_ACCOUNT_DISABLED', async () => { /* khoa → 403 */ });

    it('refuses a POST without the CSRF header', async () => {
      const res = await request(server).post('/api/v1/auth/login').send({ username: 'lan', password: 'x' }).expect(403);
      expect(JSON.parse(res.text)).toMatchObject({ code: 'CSRF_HEADER_MISSING' });
    });

    it('answers /me with the session user, and 401 AUTH_REQUIRED without a cookie', async () => { /* … */ });

    it('keeps two devices signed in at once', async () => {
      const phone = await loginAgent(app, 'lan', 'staff-password-1');
      const laptop = await loginAgent(app, 'lan', 'staff-password-1');
      await phone.post('/api/v1/auth/refresh').set(csrf).expect(204);
      await laptop.post('/api/v1/auth/refresh').set(csrf).expect(204);
      await phone.get('/api/v1/auth/me').expect(200);
      await laptop.get('/api/v1/auth/me').expect(200);
    });

    it('lets a second tab refresh with the old cookie right after the first tab rotated it', async () => {
      const agent = await loginAgent(app, 'lan', 'staff-password-1');
      const oldRefresh = /* value of mr_rt captured from the login response */;
      await agent.post('/api/v1/auth/refresh').set(csrf).expect(204);
      const res = await request(server).post('/api/v1/auth/refresh').set(csrf)
        .set('Cookie', `mr_rt=${oldRefresh}`).expect(204);
      const cookies = res.headers['set-cookie'] as unknown as string[];
      expect(cookies.some((c) => c.startsWith('mr_at='))).toBe(true);
      expect(cookies.some((c) => c.startsWith('mr_rt='))).toBe(false);
    });

    it('logs out: clears cookies, and the old refresh cookie no longer works', async () => { /* … 401 AUTH_REFRESH_INVALID */ });

    it('keeps the helmet headers', async () => {
      const res = await request(server).get('/health').expect(200);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
    });

    it('answers the 6th login attempt in a minute with 429 RATE_LIMITED', async () => { /* as SC2's security test */ });
  });
  ```

  Run: `pnpm --filter @motorent/api test:e2e -- auth`. Kết quả đúng: FAIL.

- [ ] **Step 4: Viết các phần còn lại của đăng nhập**

  - `JwtStrategy`:
    - lấy token từ cookie `mr_at`;
    - `validate` gọi `SessionsService.findActive(payload.sid)`. Không có phiên, hoặc tài khoản bị khóa, thì ném `UnauthorizedException({ code: AUTH_REQUIRED })`.
  - `AuthService.login`:
    - mật khẩu so bằng `argon2.verify`;
    - với user không tồn tại, vẫn chạy `argon2.verify` với một hash giả cố định, để thời gian trả lời giống nhau;
    - đăng nhập thành công thì cập nhật `lastLoginAt`.
  - `@Throttle` của login giữ như SC2: 5 lần mỗi phút.
  - Đăng ký `CsrfHeaderGuard` làm `APP_GUARD` thứ hai, ngay sau `ThrottlerGuard`.

- [ ] **Step 5: Chạy kiểm tra của api**

  Chạy đủ 5 lệnh như ở Step 6 của Task 3. Kết quả đúng: tất cả xanh.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(api): cookie sign-in with per-device sessions and refresh rotation"
```

---

### Task 5: Quản lý tài khoản, CASL và nhật ký thao tác

**Files:**

- Modify: `apps/api/src/modules/authz/casl-ability.factory.ts`, `casl.module.ts`, `apps/api/src/modules/users/*`
- Create: `apps/api/src/modules/authz/subjects.ts`, `check-policies.decorator.ts`, `policies.guard.ts`
- Create: `apps/api/src/modules/audit/audit.module.ts`, `audit.service.ts`
- Create: `apps/api/prisma/create-owner.ts`
- Test: `apps/api/src/modules/authz/casl-ability.factory.spec.ts` (viết lại), `apps/api/src/modules/users/users.service.spec.ts`, `apps/api/test/users.e2e-spec.ts`

**Interfaces:**

- Consumes:
  - `AuthUser` (Task 4);
  - `SessionsService.revokeAllForUser`, qua `SessionsModule` (Task 4);
  - các schema users và `AUDIT_ACTIONS` của contracts.
- Produces:
  - `subjects.ts`: `type AppSubject = 'User' | 'AuditLog' | 'all'`. Các kế hoạch sau thêm subject vào đây.
  - `CaslAbilityFactory.createForUser(user: AuthUser): AppAbility`:
    - OWNER có `manage` trên `all`;
    - STAFF chưa có quyền nào trên `User` hay `AuditLog`.
  - `@CheckPolicies(...handlers: ((ability: AppAbility) => boolean)[])` cùng `PoliciesGuard`, là `APP_GUARD` chạy sau `JwtAuthGuard`:
    - route không gắn decorator thì cho qua;
    - có decorator mà không thỏa thì trả 403 với `FORBIDDEN`.
  - `AuditService.record(tx: Prisma.TransactionClient, entry: AuditEntry): Promise<void>`:
    - `AuditEntry = { actorId: string; action: AuditAction; entityType: AuditEntityType; entityId: string; before: Record<string, unknown> | null; after: Record<string, unknown> | null }`;
    - `requestId` để `null` ở kế hoạch này.
  - Các endpoint, tất cả gắn `@CheckPolicies((a) => a.can(Action.Manage, 'User'))`:
    - `GET /api/v1/users`: trả `UserListResponse`, sắp xếp theo `createdAt`;
    - `POST /api/v1/users`: body `CreateUserRequest`, trả 201 cùng `UserSummary`;
    - `PATCH /api/v1/users/:id`: body `UpdateUserRequest`, trả 200 cùng `UserSummary`;
    - `POST /api/v1/users/:id/password`: body `ResetPasswordRequest`, trả 204.
  - Quy tắc nghiệp vụ trong `UsersService`:
    - tên đã tồn tại thì trả 409 `CONFLICT_USERNAME_TAKEN`, kèm `errors: [{ field: 'username', message: 'CONFLICT_USERNAME_TAKEN' }]`;
    - nếu thao tác làm số OWNER còn hoạt động về 0, do khóa hoặc hạ quyền, thì trả 409 `OWNER_REQUIRED`;
    - khóa tài khoản hoặc đặt lại mật khẩu thì gọi `revokeAllForUser`;
    - mọi lệnh ghi chạy trong một `prisma.$transaction` cùng với `AuditService.record`;
    - `before` và `after` là `UserSummary`, không bao giờ có `passwordHash`.
  - `prisma/create-owner.ts`:
    - đọc `OWNER_USERNAME`, `OWNER_DISPLAY_NAME`, `OWNER_PASSWORD` từ biến môi trường và kiểm bằng `createUserRequestSchema`;
    - chỉ tạo khi chưa có OWNER nào. Đã có thì thoát với mã 1 và báo `An owner already exists`.

- [ ] **Step 1: Viết test, cho chạy và thấy test fail**

  ```ts
  // apps/api/test/users.e2e-spec.ts
  describe('Users (e2e)', () => {
    // seed: owner 'chu' (OWNER), staff 'lan' (STAFF); owner = loginAgent('chu'), staff = loginAgent('lan')

    it('refuses staff with 403 FORBIDDEN', async () => {
      const res = await staff.get('/api/v1/users').expect(403);
      expect(JSON.parse(res.text)).toMatchObject({ code: 'FORBIDDEN' });
    });

    it('lets the owner create a staff account that can then sign in', async () => {
      const res = await owner
        .post('/api/v1/users')
        .set(csrf)
        .send({ username: 'Minh', displayName: 'Minh', password: 'minh-password-1', role: 'STAFF' })
        .expect(201);
      expect(res.body).toMatchObject({ username: 'minh', role: 'STAFF', isActive: true });
      expect(res.body).not.toHaveProperty('passwordHash');
      await loginAgent(app, 'minh', 'minh-password-1');
    });

    it('treats "MINH " as the taken name "minh"', async () => {
      const res = await owner
        .post('/api/v1/users')
        .set(csrf)
        .send({ username: 'MINH ', displayName: 'X', password: 'minh-password-1', role: 'STAFF' })
        .expect(409);
      expect(JSON.parse(res.text)).toMatchObject({
        code: 'CONFLICT_USERNAME_TAKEN',
        errors: [{ field: 'username', message: 'CONFLICT_USERNAME_TAKEN' }],
      });
    });

    it('refuses to disable or demote the last active owner', async () => {
      for (const body of [{ isActive: false }, { role: 'STAFF' }]) {
        const res = await owner.patch(`/api/v1/users/${ownerId}`).set(csrf).send(body).expect(409);
        expect(JSON.parse(res.text)).toMatchObject({ code: 'OWNER_REQUIRED' });
      }
    });

    it('signs a disabled staff member out at their next request', async () => {
      await owner.patch(`/api/v1/users/${lanId}`).set(csrf).send({ isActive: false }).expect(200);
      await staff.get('/api/v1/auth/me').expect(401);
      await staff.post('/api/v1/auth/refresh').set(csrf).expect(401);
    });

    it('resets a password: the old one stops working, the new one works', async () => {
      /* … */
    });

    it('writes an audit row without the password hash', async () => {
      const row = await prisma.auditLog.findFirstOrThrow({
        where: { action: 'USER_CREATED' },
        orderBy: { createdAt: 'desc' },
      });
      expect(row).toMatchObject({ actorId: ownerId, entityType: 'User', before: null });
      expect(JSON.stringify(row.after)).not.toMatch(/passwordHash|password/);
    });
  });
  ```

  Unit test `casl-ability.factory.spec.ts`:
  - OWNER `can(Action.Manage, 'User')` là `true`;
  - STAFF `can(Action.Read, 'User')` là `false`.

  Run: `pnpm --filter @motorent/api test` và `pnpm --filter @motorent/api test:e2e -- users`. Kết quả đúng: FAIL.

- [ ] **Step 2: Viết `SessionsModule`, CASL, `AuditService`, `UsersService`, `UsersController` và `create-owner.ts` theo mục Interfaces**

- [ ] **Step 3: Chạy kiểm tra của api, rồi thử `create-owner`**

  Chạy đủ 5 lệnh của Task 3 Step 6. Sau đó:

  ```bash
  OWNER_USERNAME=chu OWNER_DISPLAY_NAME="Chủ tiệm" OWNER_PASSWORD='owner-password-1' pnpm --filter @motorent/api user:create-owner
  ```

  Kết quả đúng:
  - lần đầu in `Owner "chu" created`;
  - lần hai thoát với mã 1 và in `An owner already exists`.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(api): owner-managed staff accounts with CASL policies and audit log"
```

---

### Task 6: `packages/brand` và khung A2 theo Vitrea

**Files:**

- Create: `packages/brand/package.json`, `scripts/build-fonts.py`, `fonts/google-sans-flex-latin.woff2`, `fonts/google-sans-flex-vietnamese.woff2`, `fonts/google-sans-flex.css`, `logo/logo-mark.svg`, `README.md`
- Create: `apps/admin/` gồm `package.json`, `index.html`, `public/theme-init.js`, `vite.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `vitest.setup.ts`
- Create: `apps/admin/src/main.tsx`, `src/app/providers.tsx`, `src/config/app-config.ts`
- Create: `apps/admin/src/i18n/messages/vi.json`, `src/i18n/intl-provider.tsx`, `src/i18n/zod-error-map.ts`
- Create: `apps/admin/src/styles/tokens.css`, `src/styles/global.css`
- Create: `apps/admin/src/lib/theme/use-color-mode.ts`, `src/lib/theme/color-mode-toggle.tsx`
- Create: `apps/admin/src/components/ui/{button,text-field,select-field,switch-field,card,badge,toast}/<name>.tsx` cùng `<name>.module.css`
- Create: `apps/admin/src/components/layout/app-shell/app-shell.tsx`, `use-app-shell.ts`, `app-shell.module.css`, `nav-items.ts`
- Create: `apps/admin/src/testing/render-with-providers.tsx`, `apps/admin/src/testing/translate-vi.ts`
- Test: `apps/admin/src/lib/theme/use-color-mode.test.ts`, `apps/admin/src/components/layout/app-shell/app-shell.test.tsx`, `apps/admin/src/i18n/zod-error-map.test.ts`

**Interfaces:**

- Consumes: `SessionUser`, `Role` (contracts).
- Produces:
  - `app-config.ts`: `LOCALE = 'vi'`, `TIME_ZONE = 'Asia/Ho_Chi_Minh'`, `COLOR_MODE_STORAGE_KEY = 'motorent-admin:mode'`.
  - `useColorMode(): { mode: 'light' | 'dark'; toggle: () => void }`:
    - ghi `document.documentElement.dataset.mode`;
    - lưu vào `localStorage[COLOR_MODE_STORAGE_KEY]`.
  - `public/theme-init.js`:
    - chạy đồng bộ trong `<head>`, trước CSS;
    - đặt `data-mode` từ localStorage, hoặc từ `prefers-color-scheme` nếu chưa lưu;
    - là file riêng vì CSP ở Task 8 cấm script inline.
  - `NAV_ITEMS: readonly { to: string; labelKey: string; icon: LucideIcon; allowed: readonly Role[] }[]`:
    - `/` → `nav.home`, cả hai vai trò;
    - `/users` → `nav.users`, chỉ OWNER.
  - `<AppShell user={SessionUser} onLogout={() => void}>{children}</AppShell>`:
    - chỉ hiện mục nav có `allowed` chứa `user.role`;
    - có thanh trên (logo, nút sáng/tối, tên người dùng, nút đăng xuất);
    - dock dọc ở màn rộng; thanh dưới đáy khi màn ≤ 760 px, theo breakpoint của Vitrea.
  - `createZodErrorMap(t: (key: string, values?: Record<string, string | number>) => string)`: trả error map cho `z.config({ customError })`:
    - `too_small` → `validation.tooShort` kèm `{ minimum }`;
    - `too_big` → `validation.tooLong` kèm `{ maximum }`;
    - `invalid_format` → `validation.invalidFormat`;
    - `invalid_value` → `validation.invalidOption`;
    - `custom` có `params.key` → `validation.<key>`;
    - còn lại → `validation.invalid`.
  - Các component UI nhận props kiểu HTML gốc cộng props riêng:
    - `Button`: `variant: 'accent' | 'ghost' | 'danger'`, `size?: 'md' | 'sm'`;
    - `TextField`, `SelectField`, `SwitchField`: `label`, `error?: string`, và `ref` cho react-hook-form;
    - `Toast`: `useToast(): { show(message: string, tone: 'info' | 'error'): void }`.

- [ ] **Step 1: Làm font và logo trong `packages/brand`**

  - Tải bản variable TTF của Google Sans Flex: trang Google Fonts → Get font → Download.
  - `scripts/build-fonts.py` dùng fonttools và brotli. Máy của bạn chưa có Python, nên chạy script trong container: `docker run --rm -v "$PWD/packages/brand:/w" -w /w python:3.13-slim sh -c "pip install -q fonttools brotli && python scripts/build-fonts.py <file ttf>"`. Script làm 3 bước:
    1. Đọc `fvar`.
    2. `instancer.instantiateVariableFont`: ghim `ROND=100`, giữ `wght` trong khoảng 400–900, mọi trục khác ghim ở giá trị mặc định.
    3. Subset hai lần ra woff2, với `unicodes` theo đúng `unicode-range` của Google Fonts:
       - latin: `U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD`;
       - vietnamese: `U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB`.
  - `google-sans-flex.css`: hai `@font-face` cùng `font-family: 'Google Sans Flex'`, `font-weight: 400 900`, `font-display: swap`, mỗi khối có `unicode-range` của mình.
  - Commit file woff2. Spec ước khoảng 60 KB và 13 KB; lệch quá 30 % thì kiểm lại các trục đã ghim.
  - `logo-mark.svg`: ô vuông bo góc màu `#E11D2E`, chữ "R" màu trắng, viewBox 64×64 (§6.9).
  - `package.json`:
    - `"name": "@motorent/brand"`;
    - `"exports": { "./fonts/*": "./fonts/*", "./logo/*": "./logo/*" }`.
  - `README.md`: cách chạy lại script, và quy tắc "mọi tài sản thương hiệu chỉ nằm ở đây".

- [ ] **Step 2: Dựng `apps/admin`**

  - Dependency, ghim chính xác bằng `pnpm add -E`:
    - bản của SC1: `react` 19.2.7, `react-dom` 19.2.7, `@tanstack/react-query` 5.101.1, `react-hook-form` 7.80.0, `@hookform/resolvers` 5.4.0, `zod` 4.4.3;
    - bản ổn định mới nhất lúc cài: `react-router`, `use-intl` (cùng major 4 với next-intl của SC1), `lucide-react`;
    - `@motorent/contracts`, `@motorent/brand` (`workspace:*`).
  - DevDependency:
    - bản mới nhất: `vite`, `@vitejs/plugin-react` (bản hợp với `vite`), `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `eslint-plugin-check-file`;
    - bản của SC1: `vitest` 4.1.9, `jsdom` 29.1.1, `@testing-library/react` 16.3.2, `@testing-library/user-event` 14.6.1, `@testing-library/jest-dom` 6.9.1, `msw` 2.14.6, `@playwright/test` 1.61.1, `typescript` 5.9.3, `typescript-eslint`.
  - ESLint:
    - `typescript-eslint` `recommendedTypeChecked`, `react-hooks`, `jsx-a11y`;
    - `check-file` chặn mọi file `index.ts` hoặc `index.tsx` (không barrel file) và bắt tên file kebab-case.
  - Vite:
    - `server.proxy['/api'] = 'http://localhost:3000'`;
    - Vitest với `environment: 'jsdom'`, `setupFiles: ['./vitest.setup.ts']` (jest-dom và vòng đời MSW server).
  - `index.html`:
    - `<html lang="vi">`;
    - `<script src="/theme-init.js"></script>` nằm trước mọi stylesheet;
    - favicon là `logo-mark.svg`.

- [ ] **Step 3: Token theo Vitrea, màu nhấn đỏ**

  - Repo là public và Vitrea là template thương mại. Vì vậy **không chép nguyên file** `tokens.css` của bản trích xuất. Thay vào đó, viết `src/styles/tokens.css` riêng:
    - đặt tên biến theo dự án, ví dụ `--color-text`, `--color-surface-glass`, `--radius-card`, `--ease-ui`;
    - lấy giá trị từ `D:\Document\1Khoahoc\4LapTrinh\AI-for-coding\my-pro\design-extract\vitrea\tokens\tokens.json`;
    - chỉ đưa vào những token A2 dùng.

    Đây đúng là cách `00_DESIGN_BRIEF.md` cho phép: giữ giá trị, viết lại bằng code riêng.

  - Trong file đó:
    - theme tối đặt dưới `html[data-mode="dark"]`;
    - `--font-sans: 'Google Sans Flex', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif`;
    - nhóm màu nhấn:

      | Token           | Sáng      | Tối       |
      | --------------- | --------- | --------- |
      | `--accent`      | `#E11D2E` | `#E11D2E` |
      | `--on-accent`   | `#FFFFFF` | `#FFFFFF` |
      | `--accent-text` | `#C0111F` | `#FF5A6A` |
      | `--accent-line` | `#E11D2E` | `#FF5A6A` |
  - Không thêm màu nào khác.
  - `global.css`:
    - import `@motorent/brand/fonts/google-sans-flex.css`;
    - `font-variant-numeric: tabular-nums` cho toàn trang;
    - nền là gradient từ các token `--wbg*`. Phần hình bong bóng của wallpaper để Kế hoạch 6;
    - bề mặt kính dùng `backdrop-filter: blur() saturate()`, tức bản fallback của Vitrea. Hiệu ứng SDF và GSAP để Kế hoạch 6;
    - `@media (prefers-reduced-motion: reduce)`: mọi transition về 0.

- [ ] **Step 4: Viết test, cho chạy và thấy test fail**

  ```ts
  // apps/admin/src/lib/theme/use-color-mode.test.ts
  it('toggles data-mode on <html> and remembers it', () => {
    document.documentElement.dataset.mode = 'light';
    const { result } = renderHook(() => useColorMode());
    act(() => result.current.toggle());
    expect(document.documentElement.dataset.mode).toBe('dark');
    expect(localStorage.getItem('motorent-admin:mode')).toBe('dark');
  });
  ```

  ```tsx
  // apps/admin/src/components/layout/app-shell/app-shell.test.tsx
  it('hides "Người dùng" from staff and shows it to the owner', () => {
    renderWithProviders(
      <AppShell
        user={{ id: '1', username: 'lan', displayName: 'Lan', role: 'STAFF' }}
        onLogout={vi.fn()}
      >
        x
      </AppShell>,
    );
    expect(screen.queryByRole('link', { name: 'Người dùng' })).toBeNull();
    // re-render with role OWNER → getByRole('link', { name: 'Người dùng' }) exists
  });
  ```

  ```ts
  // apps/admin/src/i18n/zod-error-map.test.ts
  it('turns a too-short password into the Vietnamese message with its minimum', () => {
    z.config({ customError: createZodErrorMap(translateVi) });
    const r = newPasswordSchema.safeParse('short');
    expect(r.error?.issues[0]?.message).toBe('Cần ít nhất 12 ký tự.');
  });
  it('uses params.key for custom issues', () => {
    expect(usernameSchema.safeParse('la n').error?.issues[0]?.message).toBe(
      'Chỉ dùng chữ thường không dấu, số và . _ -, từ 3 đến 32 ký tự.',
    );
  });
  ```

  - `renderWithProviders` (trong `src/testing/render-with-providers.tsx`) bọc `IntlProvider`, `QueryClientProvider` và `MemoryRouter`.
  - `translateVi` (trong `src/testing/translate-vi.ts`) dựng hàm `t` từ `vi.json` bằng `createTranslator` của use-intl.

  Run: `pnpm --filter @motorent/admin test`. Kết quả đúng: FAIL.

- [ ] **Step 5: Viết `vi.json`, các provider, `useColorMode`, error map, component UI và `AppShell`**

  `vi.json` có các nhóm:
  - `common`;
  - `nav`: `home` "Hôm nay", `users` "Người dùng";
  - `auth`;
  - `users`;
  - `errors`: mỗi mã trong `ERROR_CODES` một câu;
  - `validation`: `tooShort` "Cần ít nhất {minimum} ký tự.", `tooLong`, `invalidFormat`, `invalidOption`, `invalid`, `usernameFormat`.

  JSX, logic (`use-*.ts`) và style (`*.module.css`) nằm ở file riêng.

- [ ] **Step 6: Chạy test, lint, typecheck và build; rồi xem bằng mắt**

  ```bash
  pnpm --filter @motorent/admin test
  pnpm --filter @motorent/admin lint
  pnpm --filter @motorent/admin typecheck
  pnpm --filter @motorent/admin build
  ```

  Kết quả đúng: tất cả xanh.

  Rồi mở `pnpm --filter @motorent/admin dev` trong chrome-devtools MCP. Chụp ở 375×812 và 1440×900, mỗi khổ ở cả sáng và tối. Ảnh đạt khi:
  - chữ "Hôm nay", "Người dùng", "Đăng xuất" hiện đúng dấu và cùng một font;
  - nút chính màu đỏ;
  - không có chớp màu khi tải lại ở chế độ tối.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(admin): Vitrea-based shell with red accent, Google Sans Flex and i18n"
```

---

### Task 7: Đăng nhập và quản lý tài khoản trên A2

**Files:**

- Create: `apps/admin/src/lib/http/api-client.ts`, `src/lib/http/api-error.ts`
- Create: `apps/admin/src/features/auth/api/auth-api.ts`, `model/use-session.ts`, `model/use-login.ts`, `model/use-logout.ts`
- Create: `apps/admin/src/features/auth/components/login-page/{login-page.tsx, login-page.module.css}`, `components/require-auth/require-auth.tsx`, `components/forbidden-page/forbidden-page.tsx`
- Create: `apps/admin/src/features/users/api/users-api.ts`, `model/use-users.ts`, `model/use-user-form.ts`, `model/apply-server-errors.ts`
- Create: `apps/admin/src/features/users/components/users-page/*`, `components/user-form-page/*`
- Create: `apps/admin/src/app/router.tsx`, `src/features/home/components/home-page/*`
- Create: `apps/admin/src/testing/msw/handlers.ts`, `src/testing/msw/server.ts`
- Test: `apps/admin/src/lib/http/api-client.test.ts`, `src/features/auth/components/login-page/login-page.test.tsx`, `src/features/users/components/user-form-page/user-form-page.test.tsx`, `src/features/auth/components/require-auth/require-auth.test.tsx`

**Interfaces:**

- Consumes:
  - endpoint của Task 4 và Task 5;
  - contracts: `API_PREFIX`, `CSRF_HEADER`, `CSRF_HEADER_VALUE`, `problemDetailsSchema`, các schema users;
  - `AppShell`, các component UI, `useToast`, `vi.json` (Task 6).
- Produces:
  - `class ApiError extends Error { status: number; code: ErrorCode; fieldErrors: FieldError[] }`.
  - `apiFetch<T>(path: string, init: { method?: string; body?: unknown; schema?: z.ZodType<T> }): Promise<T>`:
    - `path` không có tiền tố, ví dụ `'/users'`; `apiFetch` tự thêm `API_PREFIX`;
    - có `schema` thì parse body trả về bằng schema đó;
    - `credentials: 'same-origin'`;
    - JSON body;
    - với method khác GET, luôn gửi `CSRF_HEADER: CSRF_HEADER_VALUE`;
    - lỗi thì parse problem+json thành `ApiError`;
    - gặp 401 `AUTH_REQUIRED` thì gọi `POST /api/v1/auth/refresh` một lần rồi thử lại request gốc. Các 401 xảy ra cùng lúc dùng chung một promise refresh. Không áp dụng cho chính `/auth/login` và `/auth/refresh`;
    - refresh lỗi thì gọi `onSessionExpired()`, đăng ký qua `setSessionExpiredHandler(fn)`, và ném `ApiError` gốc. Handler mà router đăng ký xóa query `['session']` và chuyển tới `/login?next=<đường dẫn hiện tại>`.
  - `useSession(): { user: SessionUser | null; isLoading: boolean }`: query key `['session']`, gọi `GET /auth/me`. 401 thì trả `user = null`, không coi là lỗi.
  - Router:
    - `/login`;
    - `/` (Hôm nay: lời chào và tên người dùng; nội dung thật ở Kế hoạch 6);
    - `/users`, `/users/new`, `/users/:id`.
  - `<RequireAuth roles?: Role[]>`:
    - chưa đăng nhập thì chuyển tới `/login?next=<đường dẫn hiện tại>`;
    - sai vai trò thì hiện `ForbiddenPage`.
  - `applyServerErrors(form, error: ApiError, t)`: với mỗi `fieldError` có `field`, gọi `form.setError(field, { message: t('errors.' + message) })`, không có key dịch thì dùng `t('validation.invalid')`.
  - Form dùng `zodResolver` với đúng schema của contracts: `loginRequestSchema`, `createUserRequestSchema`, `updateUserRequestSchema`, `resetPasswordRequestSchema`.

- [ ] **Step 1: Viết test, cho chạy và thấy test fail**

  ```ts
  // apps/admin/src/lib/http/api-client.test.ts (MSW)
  it('sends the CSRF header on POST', async () => {
    /* handler asserts request.headers.get('x-csrf-guard') === '1' */
  });

  it('refreshes once and retries when the access token expired', async () => {
    // GET /api/v1/users: first call 401 {code:'AUTH_REQUIRED'}, second call 200 {data: []}
    // POST /api/v1/auth/refresh: 204, counted
    await expect(apiFetch('/users', {})).resolves.toEqual({ data: [] });
    expect(refreshCalls).toBe(1);
  });

  it('shares one refresh between parallel 401s', async () => {
    await Promise.all([apiFetch('/users', {}), apiFetch('/auth/me', {})]);
    expect(refreshCalls).toBe(1);
  });

  it('calls the session-expired handler when refresh fails', async () => {
    const handler = vi.fn();
    setSessionExpiredHandler(handler);
    // refresh → 401 AUTH_REFRESH_INVALID
    await expect(apiFetch('/users', {})).rejects.toMatchObject({
      status: 401,
      code: 'AUTH_REQUIRED',
    });
    expect(handler).toHaveBeenCalledOnce();
  });
  ```

  ```tsx
  // login-page.test.tsx
  it('shows the Vietnamese message for wrong credentials', async () => {
    // POST /auth/login → 401 AUTH_INVALID_CREDENTIALS
    await user.type(screen.getByLabelText('Tên đăng nhập'), 'lan');
    await user.type(screen.getByLabelText('Mật khẩu'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tên đăng nhập hoặc mật khẩu không đúng.',
    );
  });
  it('goes to ?next after signing in', async () => {
    /* … */
  });
  it('tells the user to wait when rate limited', async () => {
    /* 429 RATE_LIMITED → errors.RATE_LIMITED */
  });
  ```

  ```tsx
  // user-form-page.test.tsx
  it('puts the server "username taken" error under the username field', async () => {
    // POST /users → 409 { code: 'CONFLICT_USERNAME_TAKEN', errors: [{ field: 'username', message: 'CONFLICT_USERNAME_TAKEN' }] }
    // fill valid form, submit
    expect(await screen.findByText('Tên đăng nhập này đã có người dùng.')).toBeInTheDocument();
  });
  it('blocks a 11-character password before calling the api', async () => {
    /* 'Cần ít nhất 12 ký tự.' and no request */
  });
  ```

  ```tsx
  // require-auth.test.tsx
  it('shows the forbidden page to staff on /users', async () => {
    /* me → STAFF; text 'Bạn không có quyền mở trang này.' */
  });
  it('sends a signed-out visitor to /login?next=/users', async () => {
    /* me → 401 */
  });
  ```

  Run: `pnpm --filter @motorent/admin test`. Kết quả đúng: FAIL.

- [ ] **Step 2: Viết `apiFetch`, các feature `auth` và `users`, và router theo mục Interfaces**

  - Màn hình Người dùng (`ADM-USER01`):
    - danh sách thẻ, mỗi thẻ có tên, tên đăng nhập, badge vai trò, badge "Đã khóa", lần đăng nhập cuối (định dạng theo `TIME_ZONE`);
    - nút "Thêm tài khoản".
  - Màn hình tạo, sửa tài khoản (`ADM-USER02`):
    - tạo mới: tên đăng nhập, tên hiển thị, mật khẩu, vai trò;
    - sửa: tên hiển thị, vai trò, công tắc "Đang hoạt động", và khối "Đặt lại mật khẩu" riêng.
  - Sau mỗi thao tác ghi thành công: hiện toast và invalidate `['users']`.
  - Lỗi không gắn với trường nào thì hiện toast `errors.<code>`.

- [ ] **Step 3: Chạy test, lint, typecheck và build; tất cả phải qua**

  Chạy 4 lệnh như ở Task 6 Step 6.

- [ ] **Step 4: Thử tay cả luồng ở máy**

  Chạy api (`pnpm --filter @motorent/api start:dev`) và admin (`pnpm --filter @motorent/admin dev`). Đăng nhập bằng `chu`, tài khoản tạo ở Task 5. Rồi:
  1. tạo nhân viên `lan`;
  2. đăng xuất, rồi đăng nhập bằng "Lan " trên khổ 375 px;
  3. kiểm tra không thấy "Người dùng", và gõ thẳng `/users` thì thấy trang không có quyền.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(admin): sign-in, session refresh and owner account management"
```

---

### Task 8: Đóng gói Docker và chạy thử như Production ở máy

**Files:**

- Create: `apps/api/Dockerfile`, `apps/admin/Dockerfile`, `apps/admin/Caddyfile`, `.dockerignore` (root)
- Delete: `apps/api/.dockerignore` (của SC2; build context giờ là root)
- Create: `infra/compose.yaml`, `infra/compose.local.yaml`, `infra/env.local.example`
- Create: `apps/admin/playwright.config.ts`, `apps/admin/e2e/accounts.spec.ts`
- Modify: `apps/admin/package.json` (script `e2e`)

**Interfaces:**

- Consumes: mọi thứ từ Task 3–7.
- Produces:
  - Từ `apps/api/Dockerfile` ra hai image:
    - `motorent-api` (target `runtime`): `node dist/main.js`, cổng 3000, user `node`;
    - `motorent-api-migrate` (target `migrate`): `pnpm exec prisma migrate deploy`. Image này có cả `tsx` để chạy `user:create-owner`.
  - Image `motorent-admin`:
    - Caddy ở cổng 8080, phục vụ `/srv`;
    - `/api/*` chuyển tới `{$API_UPSTREAM:api:3000}`.
  - `infra/compose.yaml`, project `motorent`:
    - service `postgres`, `migrate` (profile `tools`), `api`, `admin`;
    - mạng `internal` (postgres, api, migrate) và mạng `edge`. `edge` có `external: true`, tên lấy từ `${EDGE_NETWORK:-motorent-edge}`, gồm api và admin với alias `motorent-api` và `motorent-admin`;
    - `mem_limit`: postgres `512m`, api `384m`, migrate `384m`, admin `64m`;
    - image là `${IMAGE_REGISTRY}/motorent-api:${IMAGE_TAG}`, `${IMAGE_REGISTRY}/motorent-api-migrate:${IMAGE_TAG}` và `${IMAGE_REGISTRY}/motorent-admin:${IMAGE_TAG}`;
    - biến lấy từ `env_file: ${ENV_FILE}`, là đường dẫn tuyệt đối;
    - healthcheck: postgres dùng `pg_isready`, api gọi `/health/ready`. Nhờ vậy `up --wait` đợi được cả hai;
    - volume `pgdata` cho postgres.
  - `infra/compose.local.yaml`: build image từ source (`migrate` build target `migrate`), mở admin ở `127.0.0.1:8080`, `COOKIE_SECURE=false`.

- [ ] **Step 1: Viết `apps/api/Dockerfile`, build context là root của repo**

  ```dockerfile
  # syntax=docker/dockerfile:1
  FROM node:24.17.0-bookworm-slim AS base
  ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH HUSKY=0
  RUN corepack enable
  WORKDIR /repo

  # Every workspace manifest is copied so the frozen lockfile matches; only api and its deps get installed.
  FROM base AS build
  COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
  COPY apps/api/package.json apps/api/
  COPY apps/admin/package.json apps/admin/
  COPY packages/contracts/package.json packages/contracts/
  COPY packages/brand/package.json packages/brand/
  COPY apps/api/prisma apps/api/prisma
  COPY apps/api/prisma.config.ts apps/api/
  RUN pnpm install --frozen-lockfile --filter @motorent/api...
  COPY packages/contracts packages/contracts
  COPY apps/api apps/api
  RUN pnpm --filter @motorent/contracts build && pnpm --filter @motorent/api build

  FROM base AS prod-deps
  COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
  COPY apps/api/package.json apps/api/
  COPY apps/admin/package.json apps/admin/
  COPY packages/contracts/package.json packages/contracts/
  COPY packages/brand/package.json packages/brand/
  # --ignore-scripts: postinstall would run `prisma generate`, but the client is already compiled into dist.
  RUN pnpm install --prod --frozen-lockfile --ignore-scripts --filter @motorent/api...

  FROM build AS migrate
  WORKDIR /repo/apps/api
  CMD ["pnpm", "exec", "prisma", "migrate", "deploy"]

  FROM node:24.17.0-bookworm-slim AS runtime
  ENV NODE_ENV=production
  WORKDIR /repo
  COPY --from=prod-deps --chown=node:node /repo/node_modules ./node_modules
  COPY --from=prod-deps --chown=node:node /repo/apps/api/node_modules ./apps/api/node_modules
  COPY --from=prod-deps --chown=node:node /repo/packages/contracts/node_modules ./packages/contracts/node_modules
  COPY --from=build --chown=node:node /repo/packages/contracts/package.json ./packages/contracts/
  COPY --from=build --chown=node:node /repo/packages/contracts/dist ./packages/contracts/dist
  COPY --from=build --chown=node:node /repo/apps/api/dist ./apps/api/dist
  COPY --chown=node:node apps/api/package.json ./apps/api/
  WORKDIR /repo/apps/api
  USER node
  EXPOSE 3000
  HEALTHCHECK --interval=30s --timeout=3s --start-period=25s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
  CMD ["node", "dist/main.js"]
  ```

  `.dockerignore` ở root: `**/node_modules`, `**/dist`, `**/coverage`, `.git`, `.superpowers`, `docs`, `misc`, `**/.env*`, `!**/.env.example`, `apps/*/test-results`, `apps/*/playwright-report`.

- [ ] **Step 2: Viết `apps/admin/Dockerfile` và `apps/admin/Caddyfile`**

  - Dockerfile:
    - stage build dùng cùng base như trên: `pnpm install --frozen-lockfile --filter @motorent/admin...`, rồi build contracts, rồi `pnpm --filter @motorent/admin build`;
    - stage runtime là `caddy:2.11.8-alpine`, cùng bản Caddy đang chạy trên VPS. Chép `dist` vào `/srv` và `Caddyfile` vào `/etc/caddy/Caddyfile`.
  - Caddyfile:

  ```caddyfile
  # Caddy inside the admin container: static files of A2, /api/* to the api on the same origin.
  # Caddy of the VPS in front keeps HTTPS and basic auth.
  {
  	admin off
  	auto_https off
  	persist_config off
  	servers {
  		trusted_proxies static private_ranges
  	}
  }

  :8080 {
  	encode gzip

  	@site not path /api/*
  	header @site {
  		Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
  		X-Content-Type-Options nosniff
  		Referrer-Policy no-referrer
  		X-Robots-Tag "noindex, nofollow"
  	}

  	handle /robots.txt {
  		header Content-Type "text/plain; charset=utf-8"
  		respond "User-agent: *
  Disallow: /
  " 200
  	}

  	handle /api/* {
  		reverse_proxy {$API_UPSTREAM:api:3000}
  	}

  	handle {
  		root * /srv
  		@assets path /assets/*
  		header @assets Cache-Control "public, max-age=31536000, immutable"
  		header /index.html Cache-Control no-cache
  		try_files {path} /index.html
  		file_server
  	}
  }
  ```

- [ ] **Step 3: Viết `infra/compose.yaml`, `infra/compose.local.yaml` và `infra/env.local.example` theo mục Interfaces**

  `env.local.example` gồm:
  - `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`;
  - `DATABASE_URL`, trỏ tới host `postgres`;
  - `JWT_ACCESS_SECRET`, `COOKIE_SECURE=false`, `NODE_ENV=production`, `LOG_LEVEL=info`.

- [ ] **Step 4: Viết test Playwright, cho chạy và thấy test fail**

  ```ts
  // apps/admin/e2e/accounts.spec.ts — baseURL from E2E_BASE_URL (default http://127.0.0.1:8080)
  test('owner creates a staff account; staff cannot see accounts', async ({ page }) => {
    await page.goto('/users');
    await expect(page).toHaveURL(/\/login\?next=%2Fusers/);
    await page.getByLabel('Tên đăng nhập').fill('Chu ');
    await page.getByLabel('Mật khẩu').fill(process.env.E2E_OWNER_PASSWORD!);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page).toHaveURL(/\/users$/);

    await page.reload(); // deep link survives a reload (SPA fallback)
    await expect(page.getByRole('heading', { name: 'Người dùng' })).toBeVisible();

    await page.getByRole('link', { name: 'Thêm tài khoản' }).click();
    // fill lan2 / Lan / 12+ char password / STAFF, submit, expect toast, sign out

    // sign in as lan2 at 375×812
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.getByRole('link', { name: 'Người dùng' })).toHaveCount(0);
  });

  test('admin pages carry noindex and the CSP', async ({ request }) => {
    const res = await request.get('/');
    expect(res.headers()['x-robots-tag']).toBe('noindex, nofollow');
    expect(res.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  });
  ```

  Script `e2e` trong `apps/admin/package.json`: `playwright test`. Chạy trên chromium và webkit, vì nhân viên dùng iPhone.

  Run: `pnpm --filter @motorent/admin e2e` khi chưa có stack. Kết quả đúng: FAIL vì không kết nối được.

- [ ] **Step 5: Dựng stack ở máy và chạy e2e**

  ```bash
  docker network create motorent-edge
  cp infra/env.local.example infra/.env.local     # fill the passwords
  export ENV_FILE="$PWD/infra/.env.local" IMAGE_REGISTRY=local IMAGE_TAG=dev
  docker compose -p motorent-local -f infra/compose.yaml -f infra/compose.local.yaml up -d --build postgres
  docker compose -p motorent-local -f infra/compose.yaml -f infra/compose.local.yaml run --rm migrate
  docker compose -p motorent-local -f infra/compose.yaml -f infra/compose.local.yaml run --rm \
    -e OWNER_USERNAME=chu -e OWNER_DISPLAY_NAME="Chủ tiệm" -e OWNER_PASSWORD="$E2E_OWNER_PASSWORD" migrate pnpm user:create-owner
  docker compose -p motorent-local -f infra/compose.yaml -f infra/compose.local.yaml up -d api admin
  E2E_OWNER_PASSWORD=... pnpm --filter @motorent/admin e2e
  ```

  Kết quả đúng:
  - Playwright PASS trên chromium và webkit;
  - `docker stats --no-stream` cho thấy không container nào vượt giới hạn bộ nhớ.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "build: docker images, compose stack and admin end-to-end tests"
```

---

### Task 9: CI, triển khai lên VPS, sao lưu và thử khôi phục

> **Thứ tự làm (bạn quyết định ngày 2026-12-12):** làm hết phần ở máy trước.
>
> - Ngay bây giờ: bước 2–5. Gồm CI chạy trên GitHub, các script, `shellcheck`, và runbook (trong runbook có cả nội dung của bước 1).
> - Sau khi bạn xong DNS, VPS và AWS: bước 1 phần trên VPS, rồi bước 6–7.

**Files:**

- Create: `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`
- Create: `infra/caddy/motorent.caddy.example`, `infra/env.production.example`
- Create: `infra/scripts/remote-entry.sh`, `infra/scripts/deploy.sh`, `infra/scripts/backup-db.sh`, `infra/scripts/restore-check.sh`, `infra/scripts/smoke.sh`, `infra/cron/motorent-backup`
- Create: `docs/runbook/backup-restore.md`, `docs/runbook/vps-setup.md`
- Modify: `docs/phases/phase-1a/F1a.01-dang-nhap-tai-khoan.md`, `F1a.02-ha-tang.md` (trạng thái "Xong"), `docs/phases/README.md`

**Interfaces:**

- Consumes: image, compose và stack của Task 8.
- Produces:
  - Trên VPS:
    - `/opt/motorent/.env.production` (chmod 600, chỉ user `motorent` đọc được);
    - `/opt/motorent/releases/<sha>/infra`;
    - symlink `/opt/motorent/current` trỏ tới bản đang chạy;
    - file `/opt/motorent/current-tag` chứa sha đang chạy.
  - SSH: key của GitHub Actions có forced command `remote-entry.sh`. Lệnh duy nhất được nhận là `deploy <sha> <github-actor>`. Stdin gồm:
    - dòng đầu: `GITHUB_TOKEN` của job, có quyền `packages: read`. `deploy.sh` dùng token này để `docker login ghcr.io --password-stdin` trước khi pull, rồi `docker logout ghcr.io` ngay sau. Nhờ vậy VPS không phải giữ PAT nào, và token hết hạn khi job xong;
    - phần còn lại: gói tar của `infra/`.
  - `smoke.sh` chạy trong một container `curlimages/curl` gắn vào mạng `motorent-edge`. Thoát với mã 0 khi đủ ba điều:
    - `http://motorent-api:3000/health/ready` trả 200;
    - `http://motorent-admin:8080/` trả 200 và có `id="root"`;
    - `http://motorent-admin:8080/api/v1/auth/me` trả 401 với `"code":"AUTH_REQUIRED"`.
  - `backup-db.sh <label>`:
    - `pg_dump -Fc` từ container postgres ra file tạm;
    - đẩy lên `s3://$BACKUP_BUCKET/db/motorent-<UTC yyyymmddTHHMMSSZ>-<label>.dump` bằng container `amazon/aws-cli`, ghim bản;
    - thoát với mã khác 0 nếu bất kỳ bước nào lỗi.

- [ ] **Step 1: Chuẩn bị (việc của bạn, có Claude hỗ trợ qua SSH nếu bạn cho phép)**

  Làm theo `docs/runbook/vps-setup.md`. Viết file này trong bước này, gồm:
  1. Tạo user `motorent`:
     - thuộc nhóm `docker`, có home riêng, đăng nhập chỉ bằng key;
     - `authorized_keys` có dòng `command="/opt/motorent/bin/remote-entry.sh",no-port-forwarding,no-agent-forwarding,no-pty,no-X11-forwarding <public key của GitHub Actions>`.
  2. `/opt/motorent/bin/remote-entry.sh`: chép tay lần đầu. Các bản sau do chính `deploy.sh` cập nhật.
  3. `docker network create motorent-edge && docker network connect motorent-edge caddy`.
  4. (Không cần PAT cho GHCR: mỗi lần triển khai, job gửi `GITHUB_TOKEN` của nó qua stdin.)
  5. Tạo `/opt/motorent/.env.production` từ `infra/env.production.example`:
     - mật khẩu Postgres;
     - `JWT_ACCESS_SECRET` (64 ký tự ngẫu nhiên);
     - `COOKIE_SECURE=true`;
     - `BACKUP_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION=ap-southeast-1`;
     - `IMAGE_REGISTRY=ghcr.io/<tài khoản GitHub>`.
  6. Đặt Caddy, sau khi kit đã có dòng `import` (mục "Việc của bạn trước Task 9"):
     - chép `infra/caddy/motorent.caddy.example` thành `/etc/ao/caddy/sites.d/motorent.caddy`;
     - thay `<USER>` và `<BCRYPT_HASH>` bằng kết quả của `docker exec caddy caddy hash-password`;
     - `docker exec caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile`.
  7. Secret của GitHub: `VPS_HOST`, `VPS_PORT`, `VPS_USER=motorent`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS`.
  8. Đo RAM bằng `free -m` và `docker stats --no-stream`. Ghi kết quả vào runbook trước lần triển khai đầu (§6.2).

  `motorent.caddy.example`:

  ```caddyfile
  # Motorent sites, imported by the Caddyfile of the VPS. Basic auth stays on until Phase 1a goes live (spec §6.2).
  motorent-admin.t2g.io.vn {
  	basic_auth {
  		<USER> <BCRYPT_HASH>
  	}
  	reverse_proxy motorent-admin:8080
  }

  motorent-api.t2g.io.vn {
  	basic_auth {
  		<USER> <BCRYPT_HASH>
  	}
  	header X-Robots-Tag "noindex, nofollow"
  	reverse_proxy motorent-api:3000
  }
  ```

- [ ] **Step 2: Viết `ci.yml`**

  Dựa trên `ci.yml` của SC2: Corepack, cache store của pnpm, `concurrency`, `permissions: contents: read`. Có 3 job:
  1. `quality`: `pnpm install --frozen-lockfile`, rồi `pnpm --filter @motorent/contracts build`, rồi `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` (Testcontainers), `pnpm build`. Thêm `shellcheck infra/scripts/*.sh`.
  2. `images`: build hai image bằng `docker/build-push-action`, không push, cache `type=gha`.
  3. `stack-e2e`, chạy sau `images`: dựng stack như Task 8 Step 5, rồi chạy `pnpm --filter @motorent/admin exec playwright install --with-deps chromium webkit` và `pnpm --filter @motorent/admin e2e`.
     - `E2E_OWNER_PASSWORD` và `JWT_ACCESS_SECRET` là giá trị chỉ dùng cho test, sinh trong job bằng `openssl rand`.
     - Lỗi thì upload `playwright-report`.

- [ ] **Step 3: Viết `deploy.yml`**

  - `on: workflow_run` của workflow `CI`, `types: [completed]`, `branches: [main]`.
  - Job chỉ chạy khi `conclusion == 'success'` **và** biến repo `vars.DEPLOY_ENABLED == 'true'`. Trước khi VPS sẵn sàng, biến này chưa đặt, nên push lên `main` chỉ chạy CI.
  - `concurrency: deploy`, `cancel-in-progress: false`.
  - `permissions: contents: read, packages: write`.
  - Các bước:
    1. checkout đúng `head_sha`;
    2. đăng nhập GHCR bằng `GITHUB_TOKEN`;
    3. build và push `motorent-api:<sha>` (target `runtime`), `motorent-api-migrate:<sha>` (target `migrate`), `motorent-admin:<sha>`;
    4. ghi `VPS_KNOWN_HOSTS` vào `~/.ssh/known_hosts`;
    5. `{ printf '%s\n' "$GITHUB_TOKEN"; tar -czf - infra; } | ssh -p "$VPS_PORT" -i key "$VPS_USER@$VPS_HOST" "deploy <sha> $GITHUB_ACTOR"`.
  - `permissions` của job deploy có thêm `packages: read` cho token gửi sang VPS. Token chỉ đi qua stdin, không nằm trong lệnh hay log.
  - Trong compose, service `migrate` dùng image `motorent-api-migrate`.

- [ ] **Step 4: Viết các script**

  `remote-entry.sh`:
  - chỉ nhận `SSH_ORIGINAL_COMMAND` đúng mẫu `^deploy [0-9a-f]{40} [A-Za-z0-9-]{1,39}$`, lệnh khác thì thoát với mã 2;
  - đọc dòng đầu của stdin làm token và giữ trong biến, không ghi ra file;
  - giải nén phần còn lại vào `/opt/motorent/releases/<sha>/` (thư mục `infra/` nằm trong đó);
  - `docker login ghcr.io -u <actor> --password-stdin` bằng token đó, chạy `deploy.sh <sha>` của chính bản vừa giải nén, rồi `docker logout ghcr.io`. Logout chạy trong `trap`, nên chạy cả khi triển khai lỗi.

  `deploy.sh`. Thứ tự các bước ở đây là thứ tự §6.2 yêu cầu:

  ```bash
  #!/usr/bin/env bash
  # Deploys one release: back up, migrate, start, smoke-test, and roll back to the previous images on failure.
  set -euo pipefail
  SHA="$1"
  ROOT=/opt/motorent
  INFRA="$ROOT/releases/$SHA/infra"
  export ENV_FILE="$ROOT/.env.production"
  set -a; source "$ENV_FILE"; set +a
  PREV="$(cat "$ROOT/current-tag" 2>/dev/null || true)"
  compose() { IMAGE_TAG="$1" docker compose -p motorent -f "$INFRA/compose.yaml" "${@:2}"; }

  compose "$SHA" pull api admin migrate
  compose "$SHA" up -d --wait postgres
  if [ -n "$PREV" ]; then
    "$INFRA/scripts/backup-db.sh" "pre-$SHA"          # no backup, no migration
  fi
  compose "$SHA" run --rm migrate
  compose "$SHA" up -d --wait api admin
  if ! "$INFRA/scripts/smoke.sh"; then
    if [ -n "$PREV" ]; then
      compose "$PREV" up -d --wait api admin
      echo "Smoke test failed; rolled back to $PREV" >&2
    fi
    exit 1
  fi
  echo "$SHA" > "$ROOT/current-tag"
  ln -sfn "$ROOT/releases/$SHA" "$ROOT/current"
  install -m 755 "$INFRA/scripts/remote-entry.sh" "$ROOT/bin/remote-entry.sh"
  ls -1dt "$ROOT"/releases/*/ | tail -n +6 | xargs -r rm -rf    # keep 5 releases
  ```

  `backup-db.sh` và `smoke.sh`: viết theo mục Interfaces.

  `restore-check.sh <s3-key>`:
  1. tải bản dump về;
  2. chạy một container `postgres:17-alpine` tạm, không gắn mạng `edge`;
  3. `pg_restore --no-owner`;
  4. in số dòng của `users`, `sessions` và `audit_logs`;
  5. xóa container và file tạm, kể cả khi lỗi (`trap`).

  `infra/cron/motorent-backup`:

  ```
  # 03:00 Asia/Ho_Chi_Minh = 20:00 UTC
  0 20 * * * motorent /opt/motorent/current/infra/scripts/backup-db.sh nightly >> /var/log/motorent/backup.log 2>&1
  ```

  Cài bằng:

  ```bash
  install -d -o motorent -g motorent -m 750 /var/log/motorent
  install -m 644 infra/cron/motorent-backup /etc/cron.d/motorent-backup
  ```

  Ghi bước này vào `vps-setup.md`.

- [ ] **Step 5: Chạy `shellcheck` cho mọi script; phải sạch**

  Run: `docker run --rm -v "$PWD:/mnt" koalaman/shellcheck:stable infra/scripts/*.sh`. Kết quả đúng: không có cảnh báo.

- [ ] **Step 6: Lần triển khai đầu và các kiểm tra trên Production**

  1. Đẩy lên `main`. Kết quả đúng: CI xanh, rồi `deploy.yml` xanh.
  2. Tạo tài khoản chủ tiệm, một lần:
     ```bash
     docker compose -p motorent -f /opt/motorent/current/infra/compose.yaml run --rm -e OWNER_USERNAME=... -e OWNER_DISPLAY_NAME=... -e OWNER_PASSWORD=... migrate pnpm user:create-owner
     ```
  3. Từ máy của bạn:
     - `curl -I https://motorent-admin.t2g.io.vn/` trả 401 (basic auth);
     - có tài khoản basic auth thì mở được A2, đăng nhập được bằng tài khoản chủ tiệm.
  4. Thử quay về bản cũ:
     - tạm cho `smoke.sh` thất bại trong một commit thử, bằng cách đổi đường dẫn kiểm tra;
     - đẩy lên. Kết quả đúng: `deploy.yml` đỏ, log có `rolled back to <sha cũ>`, A2 vẫn chạy bản cũ;
     - revert commit đó.
  5. Chạy `backup-db.sh manual`, rồi `restore-check.sh <key vừa tạo>`. Kết quả đúng: in số dòng, `users` ≥ 1.
  6. Ghi ngày giờ và kết quả của lần thử khôi phục vào `docs/runbook/backup-restore.md`. Đây là điều kiện dùng thật của Phase 1a (§6.10).
  7. Sáng hôm sau: kiểm tra S3 có bản `-nightly.dump`.

- [ ] **Step 7: Cập nhật tiến độ và commit**

  - `F1a.01` và `F1a.02`: trạng thái "Xong".
  - `docs/phases/README.md`: Phase 1a "Đang làm".

```bash
git add -A
git commit -m "ci: deploy to the VPS with pre-deploy backup, smoke test and rollback"
```
