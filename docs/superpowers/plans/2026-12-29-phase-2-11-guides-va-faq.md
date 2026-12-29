# Phase 2, plan 11: Guides là tờ báo, FAQ là hộp thư

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Làm từng task một, TDD.

**Goal:** cẩm nang thành blog đọc thích và đạt chuẩn SEO; hỏi đáp trả lời ngay, có chỗ gửi câu hỏi.

**Architecture:** hàm thuần xếp bài vào trang báo và chia nhóm câu hỏi; component server vẽ; JavaScript chỉ cho mục lục đang đọc và tờ giấy viết câu hỏi. Dữ liệu mới (chủ đề, tác giả, ngày đăng đầu, số phút đọc) do kế hoạch 8 trả.

**Tech Stack:** Next 16, next-intl, CSS Modules, JSON-LD.

**Spec:** `docs/superpowers/specs/2026-12-29-cac-trang-con-lai-design.md` §3, §4. Bản vẽ: `PaperList`, `PaperToday`, `PaperTopic`, `PaperTopicRoad`, `PaperArticle`, `PaperPlain`, `PaperFaq`, `PaperFaqMany`, kèm bản `Phone`, `Night` và `PaperListFrPhone`.

## Global Constraints

- **Bản vẽ là nguồn.** PNG và HTML nằm trong `.superpowers/design/con-lai/` (bản chép của canvas, không commit). Lấy đúng số đo, màu và chữ tiếng Anh từ file `.src.html` cùng tên. So từng khung ở 1440 và 390, sáng và tối, trước khi báo xong.
- Không nới ngưỡng Lighthouse, không hạ ngưỡng test. Trang chạy được khi không có JavaScript, trừ phần chọn.
- TypeScript strict, không `any`, không `eslint-disable`, không barrel file. JSX, logic, CSS ở file riêng.
- Token của trang nằm trong CSS Module của trang đó. Không thêm gì vào `styles/tokens.css` hay `base.css`. `check:stylesheets` phải qua.
- Đủ 6 ngôn ngữ trong `apps/web/messages/*.json`; chữ ko, zh, ja, fr là bản nháp tốt nhất có thể. Bố cục theo dòng chảy, không cố định chiều cao cho chữ.
- Tương phản 4,5:1 (3:1 từ 24 px) ở cả hai chế độ, có test token như `poster-tokens.test.ts`. Vùng bấm từ 44 px. Tôn trọng giảm chuyển động.
- Không bịa số liệu: dữ liệu trống thì bỏ phần đó. Không tên người thật, không biển số thật trong repo.

## Review Focus

1. Hôm nay chỉ có 3 bài, cùng một chủ đề: không có thanh chủ đề, không có phân trang, tờ báo vẫn đầy.
2. Tít rất dài, hoặc tiếng Nhật, Hàn, Trung (font không co hẹp được): không tràn khung.
3. Bài không có ảnh, bài không có tiêu đề cấp 2: không có khung trống, không có mục lục rỗng.
4. API trả chủ đề `null`: bài vẫn lên trang nhất, chỉ thiếu tên chủ đề.
5. FAQ cũ chỉ có tiêu đề cấp 2, trong bộ nhớ đệm hay bản nháp: vẫn hiện đúng câu hỏi.

---

### Task 1: Xếp trang báo, chủ đề, phân trang

**Files:** Create `apps/web/src/lib/articles/front-page.ts`, `guide-pages.ts`, `guide-topics.ts` (mỗi file một test). Modify `config/routes.ts`.

**Produces:**

```ts
export const GUIDES_PER_PAGE = 12;
export function guidePage<T>(
  entries: readonly T[],
  page: number,
): { items: T[]; page: number; pages: number } | null; // null: no such page
export interface FrontPage {
  lead: PublicArticleEntry; // the newest with a cover, else the newest
  photos: PublicArticleEntry[]; // the others with a cover, newest first
  colours: { topic: GuideTopic | null; entries: PublicArticleEntry[] }[]; // without a cover, by topic
}
export function frontPage(entries: readonly PublicArticleEntry[]): FrontPage;
export const TOPIC_SLUGS: Record<GuideTopic, string>; // road-trips, licence-and-law, renting-and-riding, food-and-going-out
export function topicOfSlug(slug: string): GuideTopic | null;
export function topicCounts(
  entries: readonly PublicArticleEntry[],
): { topic: GuideTopic; count: number }[]; // only topics with guides
// ROUTES.guidesPage(n) /guides/page/n (n = 1 → /guides), ROUTES.guideTopic(slug, n?) /guides/topics/slug[/page/n]
```

- [ ] Thanh chủ đề chỉ hiện từ 2 chủ đề trở lên. Phân trang chỉ hiện khi có trên 1 trang.
- [ ] `/guides/page/1` chuyển hướng 308 về `/guides`. Trang ngoài phạm vi, chủ đề lạ hay chưa có bài: 404. Bài có slug `page` hay `topics` không bị che (kiểm route).
- [ ] Commit `feat(web): how the guides fill the newspaper`.

### Task 2: Trang nhất và trang chủ đề

**Files:** Create `features/articles/components/paper/` (`paper-sheet`, `cement-tiles`, `paper-tokens.module.css` + test tương phản), `front-page/`, `topic-page/`, `guide-pager/`, `bike-ad/`; route `guides/page/[page]`, `guides/topics/[topic]`, `guides/topics/[topic]/page/[page]`. Xóa `guide-list-page/`.

- [ ] Có khối màu: khối đầu đứng cạnh bài chính, các khối sau đi từng cặp. Không có khối màu: hai bài ảnh đứng cạnh bài chính như `PaperToday`. Chỉ một bài: bài chính chiếm cả hàng.
- [ ] Trang chủ đề theo `PaperTopicRoad` khi bài có ảnh, theo `PaperTopic` khi không. Lời giới thiệu chủ đề nằm trong `messages`. "Quick answers" lấy hai câu đầu của FAQ, ẩn khi FAQ chưa có.
- [ ] Rao vặt xe lấy 3 dòng xe đầu cùng giá ngày thật.
- [ ] Mỗi trang có canonical, hreflang (chỉ ngôn ngữ có trang đó) và tiêu đề riêng ("Travel guides, page 2"). Sitemap có trang chủ đề và trang phân trang.
- [ ] Ảnh của bài chính tải ngay, `fetchPriority` cao; ảnh khác tải chậm.
- [ ] Commit `feat(web): the guides as a local newspaper`.

### Task 3: Trang bài viết và JSON-LD

**Files:** Modify `guide-page/`, `article-body/` (danh sách số, khung cảnh báo), `lib/seo/structured-data.ts`; Create `article-contents/` (mục lục), `related-guides/`, `lib/articles/headings.ts`.

- [ ] `headings(body)` trả tiêu đề cấp 2 kèm id ổn định, không trùng, chạy được với chữ không phải Latin. Mục lục chỉ hiện từ 2 tiêu đề; máy tính dính theo khi cuộn và tô mục đang đọc, điện thoại là `<details>`.
- [ ] Danh sách có số thành con đường với cột cây số; tên chặng là chữ đậm đầu mục, không có thì chỉ có nội dung. Chỉ áp cho trang cẩm nang, không cho FAQ hay trang chính sách.
- [ ] Đầu bài: đường dẫn, tít, mô tả, "By {tên}, Motorent" có link tới trang Giới thiệu khi trang đó đã đăng, ngày cập nhật, số phút đọc. Không có tác giả thì ghi tên tiệm.
- [ ] Bài không ảnh: tít trên nền màu chủ đề. Ảnh bìa đã hiện ở đầu thì không lặp lại trong thân bài.
- [ ] `blogPosting(...)` có headline, description, image, author (Person), publisher, `datePublished`, `dateModified`, `inLanguage`, `mainEntityOfPage`. Test: `dateModified` đúng ngày hiện trên trang; thiếu tác giả thì author là Organization; bản xem thử không có JSON-LD.
- [ ] Commit `feat(web): the guide page, its contents list and BlogPosting data`.

### Task 4: FAQ là hộp thư

**Files:** Modify `lib/articles/faq-sections.ts`, `home-faq.ts`, `app/[locale]/faq/page.tsx`; Create `features/articles/components/faq-letters/`, `question-slip/`; xóa `faq-body/`.

**Produces:** `faqSections(...)` trả `{ intro, groups: { title: string | null; intro: ArticleBlock[]; items: FaqItem[] }[] }`; `FaqItem` thêm `id: string`. Hàm `faqItems(sections)` trả danh sách phẳng cho trang chủ và JSON-LD.

- [ ] Tiêu đề cấp 2 có cấp 3 bên trong là nhóm; không có thì chính nó là câu hỏi, nằm trong nhóm `title: null`. Trộn cả hai vẫn đúng thứ tự.
- [ ] Tới 10 câu (`FAQ_OPEN_LIMIT`): mở sẵn hết, có danh sách câu hỏi theo nhóm ở đầu trang. Nhiều hơn: phong bì là `<details>`, câu đầu mở sẵn, đầu trang chỉ còn link tới nhóm. Mở địa chỉ `#id` thì mở đúng câu đó.
- [ ] Dấu bưu điện ghi ngày cập nhật của bài. Tem lấy lần lượt ảnh ba dòng xe và ảnh bìa cẩm nang; thiếu ảnh thì tem là một màu.
- [ ] Phiếu câu hỏi: ô nhập có nhãn thật, nút gửi mở WhatsApp với đúng chữ khách viết; để trống thì chỉ mở chat. Tiệm chưa bật WhatsApp thì dùng app đầu tiên đang bật; không app nào nhận chữ sẵn thì bỏ ô nhập. Web không lưu và không gửi chữ này vào đo lường.
- [ ] Commit `feat(web): the FAQ as letters`.

### Task 5: Kiểm và tài liệu

- [ ] e2e: trang nhất 3 bài, chủ đề, bài viết, mục lục, FAQ mở theo `#id`, phiếu câu hỏi; axe sáng và tối; không JavaScript vẫn đọc được hết.
- [ ] Sửa `docs/cms/` (cách chia nhóm FAQ, chủ đề, tác giả) và `.claude/agents/cms-writer.md`.
- [ ] So với bản vẽ ở 1440 và 390, sáng và tối. `docs/phases/phase-2/F2.17-guides-va-faq.md`, `README.md`, §6.5 và §6.6.6 của spec chính. Lint, typecheck, test, build, `check:stylesheets`.
