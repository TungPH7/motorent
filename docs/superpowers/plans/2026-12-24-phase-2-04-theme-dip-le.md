# Phase 2, kế hoạch 4: Theme dịp lễ — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** bốn theme dịp lễ tự bật và tự tắt theo ngày. Chủ tiệm cài theme trong A2. Theme áp cho cả A1 và A2.

| Theme        | Dịp                             |
| ------------ | ------------------------------- |
| `TET`        | Tết Nguyên Đán                  |
| `FIREWORKS`  | Lễ hội Pháo hoa Quốc tế Đà Nẵng |
| `MID_AUTUMN` | Trung thu                       |
| `CHRISTMAS`  | Giáng sinh và Năm mới           |

Theme đang bật làm ba việc:

- đổi nhóm màu nhấn;
- thêm lớp trang trí SVG/CSS sau chữ ở phần đầu trang chủ A1;
- thêm một dòng chúc mừng phía trên tiêu đề trang chủ, bằng 6 thứ tiếng.

**Architecture:**

- **contracts:**
  - tính ngày Tết và Trung thu theo âm lịch Việt Nam (múi giờ +7);
  - tính khoảng ngày của mỗi theme trong năm, và theme nào đang bật vào một ngày của tiệm.
- **A3:** lưu cài đặt theme cạnh cài đặt tiệm. `/public/site` trả `activeTheme`, tính theo ngày của tiệm.
- **A1 và A2:** đặt `data-theme` trên `<html>`, nên trang đúng màu ngay từ khung hình đầu. Token màu nhấn đổi theo `data-theme` × `data-mode`.

**Tech Stack:** như các kế hoạch trước. Không thêm thư viện: thuật toán âm lịch tự viết, có test so với ngày đã biết.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md` §6.6.5 "Theme dịp lễ" (bảng 4 theme và 5 quy tắc), bản mẫu `docs/superpowers/specs/2026-12-11-motorent-mockups/05-che-do-toi-theme-le.html`.

## Vị trí trong Phase 2

| #     | Kế hoạch                      | Trạng thái           |
| ----- | ----------------------------- | -------------------- |
| 1–3   | CMS, nội dung, agent viết bài | Xong                 |
| **4** | **Theme dịp lễ** (này)        | Đang làm             |
| 5     | Trang chủ 3D                  | Chờ nguồn model (§9) |
| 6     | Đo lường và Naver             | Chưa làm             |

**Không có trong kế hoạch này:**

- **Chủ tiệm tự sửa dòng chúc mừng:** câu cố định trong file dịch, người bản ngữ duyệt.
- **Xem thử một theme trước ngày:** A2 chỉ hiện mẫu màu.
- **Trang trí ở trang khác trang chủ:** các trang khác chỉ đổi màu nhấn.
- **Trang trí trong A2:** A2 chỉ đổi màu nhấn.

## Global Constraints

Mọi ràng buộc chung của Phase 1 và các kế hoạch trước vẫn giữ:

- **Ngôn ngữ và i18n:** tài liệu tiếng Việt, code tiếng Anh. i18n ở cả A1, A2, A3: api trả `code`, giao diện dịch.
- **TypeScript:** strict, không `any`, không `eslint-disable`.
- **Cấu trúc code:** không barrel; tách `thing.tsx`, `use-thing.ts`, `thing.module.css`.
- **CSS:** CSS thuần với token; mọi màu, cỡ, thời lượng là token.
- **Xong là:** có test cho mọi thay đổi; một task chỉ xong khi qua lint, typecheck, test và build.
- **Commit:** Conventional Commits; tiêu đề ≤ 100 ký tự, chữ đầu viết thường; mỗi dòng body ≤ 100 ký tự.
- **Repo và dữ liệu:**
  - kiểu xuống dòng LF (`.gitattributes`);
  - migration chỉ mở rộng;
  - nhật ký thao tác ghi trong cùng transaction;
  - chỉ dùng dữ liệu giả.
- **Hiệu năng (§4.1):** trang trí không làm tăng LCP hay CLS.
  - Không ảnh, không JS cho trang trí.
  - SVG/CSS nằm `position: absolute` trong khung có sẵn kích thước.
  - Chuyển động chỉ dùng `transform` và `opacity`; khi khách bật giảm chuyển động (`prefers-reduced-motion: reduce`) thì đứng yên.
- **Tương phản:** màu nhấn của mỗi theme đạt 4.5:1 trên nền và bề mặt, ở cả sáng lẫn tối (`tokens-contrast.test.ts`).
- **Không chép CSS hay asset của Vitrea.** Bản mẫu 05 là của dự án, lấy giá trị và hình được.

## Quyết định của kế hoạch này (đề xuất của Claude, spec không nói)

- **Tết, Trung thu và Giáng sinh lặp lại mỗi năm.**
  - Cài đặt lưu khoảng ngày dưới dạng **độ lệch (số ngày) so với một ngày mốc**:
    - Tết: mùng 1 tháng Giêng;
    - Trung thu: rằm tháng 8;
    - Giáng sinh: 25/12.
  - Nhờ vậy theme tự bật lại năm sau mà chủ tiệm không phải nhập lại.
  - A2 hiện khoảng ngày của lần tới (hoặc lần đang diễn ra) dưới dạng ngày. Chủ tiệm sửa ngày, A2 đổi lại thành độ lệch.
- **Mặc định:**
  - Tết: từ 7 ngày trước mùng 1 (khoảng 23 tháng Chạp) tới mùng 7;
  - Trung thu: từ 7 ngày trước rằm tới rằm;
  - Giáng sinh: 20/12 tới 1/1, theo spec;
  - ba theme này bật sẵn.
- **Pháo hoa** lưu ngày bắt đầu và kết thúc cụ thể. Theme chỉ bật khi đã có ngày và ngày còn tới. Mặc định tắt, chưa có ngày.
- **Hai theme trùng ngày:** theme đứng trước trong `THEME_KEYS` (`TET`, `FIREWORKS`, `MID_AUTUMN`, `CHRISTMAS`) thắng. A2 cảnh báo khi hai theme đang bật trùng ngày trong 12 tháng tới.
- **"Theme đang bật":** do A3 tính theo ngày của tiệm (`shopDateOf`). A1 đọc qua `/public/site`, nên đổi theme muộn tối đa bằng thời gian cache của A1 (45 giây). A2 cũng đọc `/public/site`, nên trang đăng nhập cũng có màu theme.
- **Màu:** mỗi theme có `--color-accent` và `--color-accent-tint`, bản sáng và bản tối, lấy từ bản mẫu 05.
  - Logo và nút giữ đỏ thương hiệu.
  - Không có theme thì màu nhấn là đỏ của chữ nhấn hiện tại.
- **Giới hạn độ lệch:** −45 tới +45 ngày; ngày bắt đầu không sau ngày kết thúc. Khoảng của pháo hoa dài tối đa 90 ngày.

## Review Focus

1. **Ngày Tết và Trung thu sai một ngày** ở năm âm lịch có tháng nhuận, hay ở năm Việt Nam khác Trung Quốc (2007: Việt Nam 17/2, Trung Quốc 18/2). Test ở Task 1.
2. **Theme bắc qua năm mới** (Giáng sinh 20/12–1/1, Tết rơi vào cuối tháng 1 mà bắt đầu từ tháng 1): ngày 1/1 vẫn là Giáng sinh; ngày 15/1 năm có Tết sớm vẫn tính đúng. Test ở Task 1.
3. **Nửa đêm giờ tiệm:** 23:59 ngày 1/1 giờ tiệm còn Giáng sinh, 00:00 ngày 2/1 thì hết, dù giờ UTC khác. Test ở Task 2.
4. **Trang trí làm hỏng hiệu năng hay truy cập:**

- không ảnh, không JS;
- `aria-hidden`;
- không bắt chuột;
- đứng yên khi giảm chuyển động;
- Lighthouse vẫn qua khi theme bật.

Test ở Task 6 và Task 7. 5. **Chủ tiệm tắt theme đang bật:** A1 hết theme trong vòng thời gian cache, không cần deploy. Test ở Task 7.

## File structure

```
packages/contracts/src/
  lunar.ts (+ test): vietnameseNewYear(year), midAutumn(year)
  themes.ts (+ test): THEME_KEYS, schema cài đặt, themeOccurrence, activeThemeOn, mặc định
  public-site.ts: activeTheme; settings: themes trong ShopSettings
apps/api/
  prisma: cột site_themes (JSONB, null = mặc định); migration …_site_themes
  src/modules/settings/*: GET trong settings, PUT /settings/themes; public-site: activeTheme
apps/admin/src/
  features/settings/components/themes-page/* (+ use-themes-page.ts, module.css)
  app/active-theme/* (đặt data-theme từ /public/site); styles/tokens.css (màu theo theme)
apps/web/src/
  styles/tokens.css (màu theo theme); app/[locale]/layout.tsx (data-theme)
  components/theme-decor/{tet,fireworks,mid-autumn,christmas}-decor.tsx + module.css
  features/site/components/home-page/* (dòng chúc mừng, lớp trang trí); messages/*.json
docs/phases/phase-2/{README.md, F2.08-theme-dip-le.md}
```

---

### Task 1: Âm lịch và lịch theme trong contracts

**Files:**

- Create: `packages/contracts/src/lunar.ts` (+ `lunar.test.ts`), `packages/contracts/src/themes.ts` (+ `themes.test.ts`).

**Interfaces:**

- **`lunar.ts`** (theo thuật toán âm lịch Việt Nam của Hồ Ngọc Đức, múi giờ +7):
  - `vietnameseNewYear(year: number): IsoDate` — ngày dương của mùng 1 tháng Giêng năm âm lịch bắt đầu trong năm dương `year`;
  - `midAutumn(year: number): IsoDate` — rằm tháng 8 âm lịch trong năm `year`;
  - `IsoDate` là chuỗi `YYYY-MM-DD`; dùng kiểu có sẵn trong contracts nếu đã có.
- **`themes.ts`:**
  - `THEME_KEYS = ['TET', 'FIREWORKS', 'MID_AUTUMN', 'CHRISTMAS'] as const`, `ThemeKey`; thứ tự này là thứ tự ưu tiên khi trùng ngày;
  - `THEME_OFFSET_MIN = -45`, `THEME_OFFSET_MAX = 45`, `FIREWORKS_MAX_DAYS = 90`;
  - `recurringThemeSchema = z.strictObject({ enabled: z.boolean(), startOffset: int, endOffset: int })`: hai số trong khoảng; `startOffset <= endOffset`;
  - `datedThemeSchema = z.strictObject({ enabled: z.boolean(), startsOn: isoDate | null, endsOn: isoDate | null })`:
    - hai ngày cùng có hoặc cùng `null`;
    - `startsOn <= endsOn`;
    - dài tối đa 90 ngày;
    - `enabled` với ngày `null` được phép (không bật gì);
  - `themeSettingsSchema = z.strictObject({ TET: recurring, FIREWORKS: dated, MID_AUTUMN: recurring, CHRISTMAS: recurring })`, `ThemeSettings`;
  - `DEFAULT_THEME_SETTINGS`:
    - `TET { enabled: true, startOffset: -7, endOffset: 6 }`;
    - `FIREWORKS { enabled: false, startsOn: null, endsOn: null }`;
    - `MID_AUTUMN { enabled: true, startOffset: -7, endOffset: 0 }`;
    - `CHRISTMAS { enabled: true, startOffset: -5, endOffset: 7 }`;
  - `themeAnchor(key: 'TET' | 'MID_AUTUMN' | 'CHRISTMAS', year: number): IsoDate`;
  - `themeOccurrences(settings: ThemeSettings, key: ThemeKey, around: IsoDate): { startsOn: IsoDate; endsOn: IsoDate }[]` — các lần diễn ra của năm trước, năm nay và năm sau so với `around`. Pháo hoa có tối đa một lần.
  - `activeThemeOn(settings: ThemeSettings, date: IsoDate): ThemeKey | null` — theme đang bật đầu tiên theo thứ tự ưu tiên có một lần diễn ra chứa `date` (tính cả hai đầu);
  - `nextOccurrence(settings, key, date): { startsOn; endsOn } | null` — lần đang diễn ra, hoặc lần kế tiếp; A2 dùng để hiện ngày;
  - `offsetsFromDates(key, startsOn, endsOn): { startOffset; endOffset }` — A2 đổi ngày chủ tiệm nhập thành độ lệch so với mốc của lần đó;
  - `themeOverlaps(settings, from: IsoDate): { first: ThemeKey; second: ThemeKey }[]` — các cặp theme đang bật trùng ngày trong 365 ngày từ `from`.

- [ ] **Step 1: Viết test:**
  - **`vietnameseNewYear`:**
    - 2024 → `2024-02-10`;
    - 2025 → `2025-01-29`;
    - 2026 → `2026-02-17`;
    - 2027 → `2027-02-06`;
    - 2028 → `2028-01-26`;
    - 2029 → `2029-02-13`;
    - 2030 → `2030-02-02` (Việt Nam; Trung Quốc là ngày 3);
    - 2007 → `2007-02-17` (Việt Nam; Trung Quốc là ngày 18);
    - 1985 → `1985-01-21` (Việt Nam).
  - **`midAutumn`:**
    - 2024 → `2024-09-17`;
    - 2025 → `2025-10-06`;
    - 2026 → `2026-09-25`;
    - 2027 → `2027-09-15`;
    - 2028 → `2028-10-03`;
    - 2029 → `2029-09-22`;
    - 2030 → `2030-09-12`.
  - **`activeThemeOn` với mặc định:**
    - `2026-12-20` → `CHRISTMAS`; `2027-01-01` → `CHRISTMAS`; `2027-01-02` → `null`;
    - `2027-01-30` → `TET` (Tết 6/2, bắt đầu 30/1); `2027-01-29` → `null`; `2027-02-12` → `TET`; `2027-02-13` → `null`;
    - `2026-09-18` → `MID_AUTUMN`; `2026-09-25` → `MID_AUTUMN`; `2026-09-26` → `null`.
  - **Pháo hoa:** `startsOn 2027-05-31`, `endsOn 2027-07-12`, bật → `2027-06-01` là `FIREWORKS`; tắt → `null`; ngày `null` → không bao giờ.
  - **Trùng ngày:** Giáng sinh `endOffset 45` và Tết bắt đầu sớm → `TET` thắng; `themeOverlaps` trả cặp đó.
  - **`offsetsFromDates`:** `offsetsFromDates('TET', '2027-01-30', '2027-02-12')` → `{ -7, 6 }`, và `CHRISTMAS` qua năm (`2026-12-20` → `2027-01-01`) → `{ -5, 7 }`.
  - **Schema:**
    - `startOffset > endOffset` → lỗi;
    - độ lệch 46 → lỗi;
    - pháo hoa 91 ngày → lỗi;
    - một ngày có, một ngày `null` → lỗi.
- [ ] **Step 2: Chạy.** Lệnh: `pnpm --filter @motorent/contracts test`. Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Tính ngày bằng số ngày Julius và kinh độ Mặt Trời/trăng mới, như thuật toán của Hồ Ngọc Đức, với `timeZone = 7`. Cộng trừ ngày trên `IsoDate` bằng UTC, không dùng giờ máy.
- [ ] **Step 4: Chạy lại.** Lệnh: `pnpm --filter @motorent/contracts lint && pnpm --filter @motorent/contracts typecheck && pnpm --filter @motorent/contracts test && pnpm --filter @motorent/contracts build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(contracts): lunar dates and the holiday theme calendar`

---

### Task 2: A3 — lưu cài đặt theme và trả theme đang bật

**Files:**

- Create: migration `apps/api/prisma/migrations/20261224120000_site_themes/`.
- Modify:
  - `apps/api/prisma/schema.prisma`: `ShopSettings.siteThemes Json? @map("site_themes")`;
  - `apps/api/src/modules/settings/{settings.service.ts, settings.controller.ts, settings.defaults.ts}`;
  - module public-site;
  - `packages/contracts/src/{settings.ts, public-site.ts, audit.ts}` (hay nơi đang định nghĩa `ShopSettings`);
  - `apps/admin/src/i18n/messages/vi.json`.
- Test: `apps/api/test/settings.e2e-spec.ts` (hay e2e của cài đặt đang có), `apps/api/test/public-site.e2e-spec.ts`.

**Interfaces:**

- **`ShopSettings`** có thêm `themes: ThemeSettings`. Cột `null` thì đọc ra `DEFAULT_THEME_SETTINGS`.
- **`PUT /api/v1/settings/themes`:**
  - chỉ chủ tiệm (CASL như `/settings/chat`);
  - body là `themeSettingsSchema`;
  - ghi trong một transaction, kèm nhật ký `SETTINGS_THEMES_UPDATED` với `before` và `after`;
  - trả `ShopSettings`.
- **`publicSiteSchema`** thêm `activeTheme: z.enum(THEME_KEYS).nullable()`. A3 tính bằng `activeThemeOn(settings.themes, shopDateOf(clock.now()))`.

- [ ] **Step 1: Viết test e2e:**
  - **Đọc lần đầu:** `GET /settings` trả `themes` bằng `DEFAULT_THEME_SETTINGS`.
  - **Lưu:** `PUT /settings/themes` lưu được, có nhật ký; nhân viên và người viết bị `403`; body sai (`startOffset > endOffset`) → `400`.
  - **Theme đang bật:** đặt đồng hồ (Clock giả, như các e2e đang làm) ở `2026-12-24T10:00:00+07:00` → `/public/site` có `activeTheme: 'CHRISTMAS'`. Tắt Giáng sinh → `null`.
  - **Nửa đêm giờ tiệm:**
    - `2027-01-01T16:59:00Z` (23:59 ngày 1/1 giờ tiệm) → `CHRISTMAS`;
    - `2027-01-01T17:00:00Z` (00:00 ngày 2/1) → `null`.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- settings public-site`. Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Migration chỉ thêm cột cho phép null. Đọc cột bằng `themeSettingsSchema.safeParse`; hỏng thì dùng mặc định và ghi log cảnh báo.
- [ ] **Step 4: Chạy lại.** Lệnh:

  ```bash
  pnpm --filter @motorent/contracts build
  cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build
  cd ../admin && pnpm lint && pnpm typecheck && pnpm test
  cd ../web && pnpm lint && pnpm typecheck && pnpm test
  ```

  Expected: PASS.

- [ ] **Step 5: Commit** — `feat(api): holiday theme settings and today's theme on the public site`

---

### Task 3: A2 — màn hình "Theme dịp lễ"

**Files:**

- Create: `apps/admin/src/features/settings/components/themes-page/{themes-page.tsx, use-themes-page.ts, themes-page.module.css}` (+ test).
- Modify:
  - `apps/admin/src/app/app-routes.tsx` (route `settings/themes`, chủ tiệm);
  - trang Cài đặt (thêm liên kết, như "Kênh chat");
  - `apps/admin/src/lib/settings/*` (mutation `updateThemes`);
  - `vi.json`.

**Interfaces:**

- **Bốn thẻ, theo thứ tự `THEME_KEYS`.** Mỗi thẻ có:
  - tên theme;
  - công tắc "Bật";
  - mẫu màu nhấn sáng và tối;
  - khoảng ngày.
- **Theme lặp lại:**
  - Hai ô ngày "Từ" và "Đến" hiện lần đang diễn ra hoặc lần tới (`nextOccurrence`). Khi lưu, đổi thành độ lệch (`offsetsFromDates`).
  - Nút "Đặt lại theo mặc định" trả về độ lệch mặc định. Với Tết và Trung thu, nhãn là "Điền theo âm lịch".
  - Dòng phụ:
    - Tết: "Mùng 1 Tết năm {year}: {date}";
    - Trung thu: "Rằm tháng Tám năm {year}: {date}".
- **Pháo hoa:** hai ô ngày cụ thể. Có ghi chú: "Lễ hội thường từ cuối tháng 5 tới giữa tháng 7; nhập ngày mỗi năm."
- **Trạng thái mỗi thẻ:** nhãn "Đang bật" khi đó là `activeTheme`; nếu không, "Lần tới: {from} – {to}". Pháo hoa chưa có ngày thì "Chưa có ngày".
- **Cảnh báo trùng ngày:** `themeOverlaps` khác rỗng thì hiện "{a} và {b} trùng ngày; {a} được ưu tiên."
- **Lưu và lỗi:**
  - lưu cả bốn thẻ một lần;
  - lỗi ô từ api hiện dưới ô;
  - lỗi theo luật của schema hiện ngay khi nhập (zod resolver như các form khác).
- Ngày hiện theo định dạng ngày của A2 (giờ tiệm).

- [ ] **Step 1: Viết test (MSW):**
  - **"shows the next Tết from the lunar calendar":** đồng hồ giả `2026-12-24`, mặc định → thẻ Tết hiện "Từ 30/01/2027 Đến 12/02/2027" và dòng "Mùng 1 Tết năm 2027: 06/02/2027".
  - **"saves dates as offsets":** đổi "Đến" của Tết thành `14/02/2027` rồi lưu → body `PUT` có `TET: { enabled: true, startOffset: -7, endOffset: 8 }`.
  - **"marks the active theme":** `activeTheme: 'CHRISTMAS'` → thẻ Giáng sinh có "Đang bật".
  - **"warns about an overlap":** Giáng sinh `endOffset: 45` → có cảnh báo trùng với Tết.
  - **"refuses fireworks longer than 90 days":** lỗi hiện dưới ô, không có request.
  - **Phân quyền:** route chỉ cho chủ tiệm (test route như các trang cài đặt khác).
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): the owner sets the holiday themes`

---

### Task 4: Màu theo theme ở A1 và A2

**Files:**

- Modify:
  - `apps/web/src/styles/tokens.css` (+ `tokens-contrast.test.ts`);
  - `apps/web/src/app/[locale]/layout.tsx` (`data-theme` trên `<html>`);
  - các module CSS của A1 đang dùng `--color-brand-text` cho chữ nhấn mà bản mẫu 05 đổi theo theme;
  - `apps/admin/src/styles/tokens.css`;
  - A2: thêm thành phần đặt `data-theme` (`apps/admin/src/app/active-theme/{active-theme.tsx, use-active-theme.ts}` + test), gắn ở gốc app (chạy cả ở trang đăng nhập).

**Interfaces:**

- **Hằng số:** `THEME_ATTRIBUTE_NAME = 'data-theme'` trong contracts `themes.ts` (hay config của từng app). Giá trị là `ThemeKey` viết thường gạch nối: `tet`, `fireworks`, `mid-autumn`, `christmas`. Hàm `themeAttributeValue(key)` trong contracts.
- **A1:**
  - `--color-accent` và `--color-accent-tint` trên `:root`, bằng màu chữ nhấn hiện tại;
  - mỗi theme ghi đè trong `:root[data-theme='tet']` và `:root[data-theme='tet'][data-mode='dark']`;
  - giá trị lấy từ bản mẫu 05 (`--accent`, `--accent-tint`) cho từng theme, sáng và tối;
  - các chỗ "chữ nhấn" chuyển sang `--color-accent`: dòng nhỏ trên tiêu đề, giá nổi bật, chip, link nhấn. Logo và nút giữ `--color-brand`;
  - layout đặt `data-theme` từ `site.activeTheme` khi render trên server. Không có theme thì không có thuộc tính.
- **A2:**
  - token `--accent-text` và `--accent-soft` đổi theo `data-theme` (sáng và tối), cùng giá trị như A1;
  - `--accent` (nút) giữ đỏ;
  - `ActiveTheme` đọc `activeTheme` từ query `/public/site` (staleTime như các query cài đặt), rồi đặt hoặc gỡ `data-theme` trên `document.documentElement`.

- [ ] **Step 1: Viết test:**
  - **`tokens-contrast.test.ts` của A1:** mỗi theme × mỗi chế độ, `--color-accent` đạt 4.5:1 trên `--color-bg` và `--color-surface` (đọc giá trị từ `tokens.css` như test hiện có làm).
  - **A1 layout:** `activeTheme: 'TET'` → `<html data-theme="tet">`; `null` → không có thuộc tính.
  - **A2 `ActiveTheme`:** MSW trả `activeTheme: 'MID_AUTUMN'` → `document.documentElement.dataset.theme === 'mid-autumn'`; trả `null` → không có thuộc tính.
  - **`css-values.test.ts`:** không còn màu viết cứng mới (test sẵn có).
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.** Một màu bản mẫu không đạt 4.5:1 thì chỉnh đậm hay nhạt ít nhất có thể để đạt, rồi ghi lý do trong comment cạnh token.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/web && pnpm lint && pnpm typecheck && pnpm test && pnpm build`, rồi `cd ../admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web,admin): accent colours follow the holiday theme`

---

### Task 5: Dòng chúc mừng trên trang chủ A1

**Files:**

- Modify:
  - `apps/web/src/features/site/components/home-page/*`;
  - `apps/web/messages/{vi,en,ko,zh,ja,fr}.json` (nhóm `themes.greeting`).

**Interfaces:**

- Khi có theme, phía trên tiêu đề trang chủ có một dòng `<p>` với lời chúc của theme, màu `--color-accent`. Không có theme thì không có dòng.
- Câu chữ (bản nháp, chờ người bản ngữ duyệt):

  | key          | vi                                  | en                                  |
  | ------------ | ----------------------------------- | ----------------------------------- |
  | `TET`        | Chúc mừng năm mới!                  | Happy Lunar New Year!               |
  | `FIREWORKS`  | Mùa pháo hoa Đà Nẵng đã về!         | Da Nang fireworks season is here!   |
  | `MID_AUTUMN` | Trung thu vui vẻ!                   | Happy Mid-Autumn Festival!          |
  | `CHRISTMAS`  | Giáng sinh an lành, năm mới vui vẻ! | Merry Christmas and Happy New Year! |

  Viết ko, zh, ja, fr theo cùng ý, tự nhiên trong từng thứ tiếng.

- Dòng chúc mừng không thành LCP:
  - chữ nhỏ;
  - nằm trong cùng khối với tiêu đề;
  - không đổi chiều cao khung đầu trang khi có hay không có theme. Chỗ cho dòng chúc mừng luôn được giữ sẵn: dùng `min-height` bằng token, hoặc đặt dòng chúc mừng vào chỗ của dòng nhỏ trên tiêu đề, theo bản mẫu 05.

- [ ] **Step 1: Viết test:**
  - `activeTheme: 'TET'`, ngôn ngữ `ko` → có lời chúc tiếng Hàn phía trên `h1`;
  - `null` → không có;
  - mọi ngôn ngữ có đủ 4 lời chúc (test kiểm file dịch, như các test i18n đang có).
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/web && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): a holiday greeting above the home page title`

---

### Task 6: Trang trí theo theme ở trang chủ A1

**Files:**

- Create: `apps/web/src/components/theme-decor/{theme-decor.tsx, tet-decor.tsx, fireworks-decor.tsx, mid-autumn-decor.tsx, christmas-decor.tsx, theme-decor.module.css}` (+ test).
- Modify: `apps/web/src/features/site/components/home-page/*` (đặt `ThemeDecor` sau chữ, trong khung đầu trang).

**Interfaces:**

- **`ThemeDecor({ theme }: { theme: ThemeKey | null })`:** render `null` khi không có theme. Nếu có, render một `<div aria-hidden="true">` với SVG inline của theme đó:
  - Tết: cành mai, cánh mai rơi;
  - pháo hoa: chùm pháo trên nền trời đêm;
  - Trung thu: trăng, đèn ông sao;
  - Giáng sinh: tuyết rơi.

  Hình vẽ theo bản mẫu 05.

- **CSS của lớp trang trí:**
  - `position: absolute; inset: 0; pointer-events: none; z-index` dưới chữ;
  - `overflow: hidden` trong khung đầu trang;
  - không `<img>`, không `background-image: url(...)`, không JS;
  - chuyển động bằng `@keyframes` chỉ đổi `transform` và `opacity`, thời lượng là token;
  - `@media (prefers-reduced-motion: reduce) { animation: none }`.
- Màu của trang trí là token, có bản sáng và tối.
- Lớp trang trí không làm tăng kích thước JS của trang: là server component, không có `'use client'`.

- [ ] **Step 1: Viết test:**
  - mỗi theme render SVG có `aria-hidden="true"`, không có `img`;
  - `null` → không render gì;
  - **`theme-decor.module.css`:**
    - có khối `prefers-reduced-motion: reduce` tắt animation;
    - mọi `@keyframes` chỉ chứa `transform` và `opacity` (đọc file CSS, như `css-values.test.ts` đọc token);
  - **file không có `'use client'`:** test đọc nguồn, hoặc lint rule có sẵn.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Cài đặt.**
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/web && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(web): holiday decorations behind the home page title`

---

### Task 7: E2e, Lighthouse khi có theme, và tài liệu

**Files:**

- Modify:
  - seed của stack e2e: bật pháo hoa với ngày phủ ngày chạy CI, hoặc đặt theme đang bật qua A2 trong một spec. Chọn cách không làm lệch các test đang có;
  - `apps/admin/e2e/site-settings.spec.ts` (hay spec mới `themes.spec.ts`);
  - `apps/web/e2e/*` (spec trang chủ);
  - cấu hình Lighthouse CI nếu cần;
  - `docs/phases/phase-2/README.md`.
- Create: `docs/phases/phase-2/F2.08-theme-dip-le.md`.

**Interfaces:**

- **E2e A2:**
  - chủ tiệm mở "Theme dịp lễ";
  - đặt pháo hoa từ hôm nay tới 30 ngày sau, bật, lưu;
  - A1 (`/en`) có `html[data-theme="fireworks"]` và lời chúc tiếng Anh, sau tối đa thời gian cache. Dùng `expect.poll` như các spec cài đặt đang làm;
  - tắt pháo hoa → A1 hết theme;
  - spec trả cài đặt về như cũ khi xong.
- **Lighthouse:** trang chủ `/en` có theme bật vẫn đạt mốc §4.1. Nếu Lighthouse chạy trên stack đã seed theme thì đủ; nếu không, thêm một lượt đo trang chủ khi có theme.
- **F2.08:** route, màn hình, quy tắc (độ lệch, ưu tiên, nửa đêm giờ tiệm) và checklist theo Task 1–6.
- **Việc ngoài code:**
  - người bản ngữ duyệt 4 lời chúc ở ko, zh, ja, fr;
  - chủ tiệm nhập ngày pháo hoa mỗi năm.
- **README Phase 2:** hàng 4 link tới kế hoạch này, "Đang làm"; thêm F2.08.

- [ ] **Step 1: Viết test e2e.**
- [ ] **Step 2: Chạy.** Ổ C: dưới 10 GB trống thì để CI chạy e2e.
- [ ] **Step 3: Viết tài liệu.** Hàng 4 và F2.08 chỉ chuyển "Xong" khi CI của PR xanh hết.
- [ ] **Step 4: Chạy lại toàn bộ.** Lệnh: `pnpm lint && pnpm typecheck && pnpm test && pnpm build` ở gốc. Expected: PASS.
- [ ] **Step 5: Commit** — `test(e2e): a holiday theme turns on and off from A2; docs for plan 4`
