# Phase 2, plan 8: dữ liệu từng chiếc xe, chủ đề và tác giả cẩm nang

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Làm từng task một, TDD.

**Goal:** A2 lưu màu cố định, năm sản xuất, ảnh theo màu, chủ đề và tác giả cẩm nang; API công khai trả từng chiếc xe và siêu dữ liệu blog mà kế hoạch 9–11 cần.

**Architecture:** contracts (zod) là nguồn kiểu cho cả ba app. Mọi trường công khai mới có giá trị mặc định khi parse, để web mới chạy được với api cũ trong lúc deploy hay rollback.

**Tech Stack:** zod, Prisma/PostgreSQL, NestJS, React + react-hook-form (A2).

**Spec:** `docs/superpowers/specs/2026-12-29-cac-trang-con-lai-design.md` §2, §3.

## Global Constraints

- TypeScript strict, không `any`, không `eslint-disable`, không barrel file.
- Code và comment bằng tiếng Anh. Chữ của A2 ở `apps/admin/src/i18n/messages/vi.json`, không viết cứng.
- API trả mã lỗi ổn định. Mỗi thay đổi có dòng audit, action mới có nhãn trong `vi.json`.
- API công khai không trả id nội bộ, số km, ngày mua, ghi chú.
- Không tên người thật, không biển số thật trong repo. Test dùng tên giả như `Test Writer`.
- Mỗi task qua lint, typecheck và test của package đã sửa rồi mới commit (Conventional Commits).

## Review Focus

1. Dòng xe không có chiếc nào đang dùng: `units` là `[]`, trạng thái `MAINTENANCE` như cũ.
2. Màu gõ tự do cũ mà migration không nhận ra: migration dừng và báo rõ chữ đó, không đoán bừa.
3. API cũ trả thiếu trường mới: web vẫn parse được.
4. Đổi chủ đề của một bài không phải cẩm nang: bị từ chối bằng mã lỗi.
5. Bài tiếng Nhật, Trung không có dấu cách: số phút đọc vẫn hợp lý.

---

### Task 1: Màu cố định và năm sản xuất

**Files:**

- Create: `packages/contracts/src/bike-colors.ts` (+ `.test.ts`), `apps/api/prisma/migrations/20261229100000_bike_colors_and_years/migration.sql`
- Modify: `packages/contracts/src/fleet.ts`, `packages/contracts/package.json` (export mới, nếu package liệt kê từng file), `apps/api/prisma/schema.prisma`, `vehicles.service.ts`, `fleet.rules.ts`, form và các màn hiện màu xe trong `apps/admin/src/features/fleet`, tra cứu và hợp đồng nếu có hiện màu, `vi.json`, mọi fixture đang ghi màu tự do.

**Produces:**

- `BIKE_COLORS = ['RED','WHITE','BLACK','GREY','SILVER','BLUE','GREY_BLUE','GREEN','YELLOW','ORANGE','BROWN','PINK','CREAM'] as const`, `type BikeColor`, `bikeColorSchema`.
- `Vehicle.color: BikeColor`, `Vehicle.modelYear: number | null`; `MODEL_YEAR_MIN = 1990`. Năm tối đa = năm hiện tại + 1, tính lúc validate, không lúc nạp module. Khóa lỗi: `modelYearRange`.
- Prisma: `enum BikeColor`, `Vehicle.color BikeColor`, `Vehicle.modelYear Int? @map("model_year")`.

- [ ] Test contracts trước: `color: 'Đỏ'` bị từ chối, `'RED'` được nhận; năm 1989 và năm hiện tại + 2 bị từ chối kèm `modelYearRange`, `null` và năm hiện tại + 1 được nhận.
- [ ] Migration: đổi cột tại chỗ. So khớp chữ thường đã bỏ khoảng trắng hai đầu, cả tiếng Việt lẫn tiếng Anh. Từ ghép xét trước từ đơn (`xanh xám`, `xanh lá`, rồi mới tới `xanh`, là BLUE). Chữ không nhận ra thì `RAISE EXCEPTION` nêu chữ đó.
- [ ] A2: ô Màu là `SelectField` 13 màu (`fleet.colors.RED`…: Đỏ, Trắng, Đen, Xám, Bạc, Xanh dương, Xanh xám, Xanh lá, Vàng, Cam, Nâu, Hồng, Kem), xe mới bắt đầu ở lựa chọn trống "Chọn màu". Ô Năm sản xuất là `NumberField`, gợi ý "Bỏ trống nếu chưa rõ; web sẽ không ghi năm".
- [ ] e2e api: tạo và sửa xe với màu, năm; đọc lại đúng. Chạy migration trên DB có các chữ `Đỏ`, `trắng`, `Xanh xám`, `red`.
- [ ] Commit `feat: fixed colours and model years for bikes`.

### Task 2: Ảnh theo màu

**Files:** `packages/contracts/src/photos.ts`, `audit.ts`, `schema.prisma` + migration `20261229110000_photo_color`, `apps/api/src/modules/photos/*`, `apps/admin/src/features/fleet/components/bike-model-photos/*`, `vi.json`.

**Consumes:** `BikeColor`, `bikeColorSchema` (Task 1).
**Produces:** `Photo.color: BikeColor | null`; `PUT /photos/:id/color` body `{ color: BikeColor | null }` (`photoColorRequestSchema`) trả `Photo`; audit `PHOTO_COLOR_SET`. Chỉ ảnh `BIKE_MODEL`, chỉ người sửa được dòng xe, theo đúng cách `setDepthMap` kiểm tra.

- [ ] Test e2e api: đặt màu, bỏ màu; ảnh hợp đồng bị từ chối; nhân viên bị 403; đặt lại đúng màu cũ không thêm dòng audit.
- [ ] A2: dưới mỗi ảnh đang hiện có ô chọn "Màu xe trong ảnh", lựa chọn đầu là "Dùng cho mọi màu"; đổi là lưu ngay, lỗi thì trả về giá trị cũ và hiện toast.
- [ ] Commit `feat: a colour for each model photo`.

### Task 3: API công khai trả từng chiếc xe

**Files:** `packages/contracts/src/availability.ts`, `public-site.ts` (+ test), `apps/api/src/modules/public-site/public-site.service.ts`, `apps/api/test/public-site.e2e-spec.ts`.

**Produces:**

```ts
export const publicBikeUnitSchema = z.object({
  plate: z.string(),
  color: bikeColorSchema,
  modelYear: z.int().nullable(),
  availability: modelAvailabilitySchema,
});
// publicBikeModelSchema: units: z.array(publicBikeUnitSchema).default([])
// publicBikeModelSchema.photos[]: color: bikeColorSchema.nullable().default(null)
```

- [ ] Trạng thái một chiếc = `modelAvailability` với đúng một xe. Không viết quy tắc thứ hai.
- [ ] Thứ tự `units`: `AVAILABLE_TODAY`, `BACK_ON` theo ngày tăng dần, `MAINTENANCE`; bằng nhau thì theo biển số. Hàm thuần `sortUnits` trong `public-site.rules.ts`, có test.
- [ ] Test e2e: dòng có 4 xe (còn, đang thuê tới ngày N, đang bảo dưỡng, đã ngừng dùng) trả đúng 3 `units`, đúng thứ tự; mỗi unit chỉ có bốn khóa. Số query không tăng theo số xe.
- [ ] Sửa comment "no plates, no ids" và §6.4, §6.3.1 của spec chính cho đúng quy tắc mới.
- [ ] Commit `feat: the public api lists each bike of a model`.

### Task 4: Chủ đề, tác giả, ngày đăng đầu, số phút đọc

**Files:** `packages/contracts/src/articles.ts`, `public-articles.ts`, Create `packages/contracts/src/reading-time.ts` (+ test), `audit.ts`, `errors.ts` nếu cần mã mới, `schema.prisma` + migration `20261229120000_guide_topics`, `apps/api/src/modules/articles/*`, `apps/api/test/articles.e2e-spec.ts`, `public-articles.e2e-spec.ts`, `tools/cms-writer` (fixture và chữ khi thiếu chủ đề).

**Produces:**

- `GUIDE_TOPICS = ['ROAD_TRIPS','LICENCE_LAW','RENTING_RIDING','FOOD_OUT'] as const`, `type GuideTopic`, `guideTopicSchema`; `GUIDE_AUTHOR_MAX = 60`.
- `guideDetailsSchema = z.strictObject({ topic: guideTopicSchema.nullable(), authorName: z.string().trim().max(GUIDE_AUTHOR_MAX) })`.
- `Article.guide: GuideDetails | null` (null khi không phải cẩm nang).
- `PUT /articles/:id/guide` body `guideDetailsSchema` trả `Article`; quyền `Update` trên `ArticlePublication`; audit `ARTICLE_GUIDE_SET`; bài khác loại trả 422.
- `publishProblems(draft, target, guide: GuideDetails | null)`; mã mới `TOPIC_REQUIRED`, `field: 'topic'`.
- `publicArticleEntrySchema` thêm: `topic: guideTopicSchema.nullable().default(null)`, `authorName: z.string().default('')`, `firstPublishedAt: timestampSchema.nullable().default(null)`, `readingMinutes: z.int().min(1).nullable().default(null)`.
- `readingMinutes(body: ArticleBody): number`: 200 từ mỗi phút cho chữ có dấu cách, 500 ký tự mỗi phút cho chữ Hán và kana, cộng hai phần, làm tròn lên, ít nhất 1. Tiếng Hàn đếm theo từ.

- [ ] DB: `Article.topic GuideTopic?`, `Article.authorName String @default("") @map("author_name")`. Migration đặt `ROAD_TRIPS` cho mọi cẩm nang đang có (ba bài đang chạy đều là cung đường).
- [ ] `firstPublishedAt` là `publishedAt` nhỏ nhất trong các phiên bản của bài ở ngôn ngữ đó, đọc trong một query. `readingMinutes` tính cùng lượt đọc nội dung với ảnh bìa.
- [ ] Test e2e: đăng cẩm nang thiếu chủ đề bị từ chối với `TOPIC_REQUIRED`; Người viết bị 403 ở `PUT guide`; danh sách công khai có đủ bốn trường; đăng lần hai giữ `firstPublishedAt`, đổi `publishedAt`; bản xem thử cũng có chủ đề và tác giả.
- [ ] Commit `feat: topics, authors and reading time for guides`.

### Task 5: A2, chủ đề và tác giả trong màn soạn cẩm nang

**Files:** Create `apps/admin/src/features/content/components/guide-details/` (`guide-details.tsx`, `use-guide-details.ts`, `guide-details.module.css`, `guide-details.test.tsx`); Modify `article-editor.tsx`, `articles-api.ts`, `publish-problems.ts`, `vi.json`.

**Consumes:** `PUT /articles/:id/guide`, `Article.guide` (Task 4).

- [ ] Khối "Chủ đề và tác giả" nằm giữa tiêu đề trang và các tab, chỉ hiện với cẩm nang đã lưu: ô chọn Chủ đề (Cung đường, Luật và giấy tờ, Kinh nghiệm thuê xe, Ăn chơi Đà Nẵng), ô Tác giả (gợi ý "Tên thật của người viết, hiện dưới tiêu đề bài"), nút Lưu, và câu "Thay đổi hiện trên web ngay". Người viết chỉ xem.
- [ ] Khi đăng thiếu chủ đề, thanh đăng hiện câu dịch của `TOPIC_REQUIRED`.
- [ ] Lưu khối này không làm mất chữ đang gõ dở trong tab.
- [ ] Commit `feat(admin): the topic and the author of a guide`.

### Task 6: Tài liệu và kiểm cuối

- [ ] `docs/phases/phase-2/F2.14-du-lieu-tung-xe.md` (theo mẫu F2.13), các dòng 8–11 và F2.14 trong `README.md`, dòng "Luật sư duyệt việc web hiện đầy đủ biển số" ở mục Ngoài code, hướng dẫn trong `docs/cms/`.
- [ ] `corepack pnpm lint`, `typecheck`, `test`, `build` ở gốc repo đều qua; e2e của api qua.
- [ ] Commit `docs: plan 8, bike data and guide topics`.
