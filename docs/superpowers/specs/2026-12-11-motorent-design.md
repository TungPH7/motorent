# Thiết kế: hệ thống cho thuê xe máy ở Đà Nẵng (tên tạm "Red Ride")

- **Ngày:** 2026-12-11
- **Trạng thái:** đã duyệt ngày 2026-12-12
- **Nguồn:** `misc/brainstorm-prompt-1-organized.md` (ý tưởng gốc), `misc/customer-requirements-1.md` (yêu cầu của chủ tiệm), `misc/ac/*.png` (mốc hiệu năng và SEO), cuộc brainstorm từ 2026-12-06 tới 2026-12-11.
- **Bản mẫu đã duyệt:** thư mục [`2026-12-11-motorent-mockups/`](2026-12-11-motorent-mockups/). Mỗi file là một đoạn HTML của công cụ xem thử, mở thẳng bằng trình duyệt được.

**Cách đọc nhãn trong tài liệu:**

- **Đã chốt:** bạn quyết định, hoặc đồng ý với đề xuất.
- **Đề xuất của Claude:** Claude tự quyết để tài liệu đủ cho người làm; bạn sửa được. Mục 8 gom lại các đề xuất này.
- **Người làm quyết:** chi tiết kỹ thuật không làm thay đổi thứ được xây, kèm ràng buộc phải giữ.

---

## 1. Mục đích

Một tiệm cho thuê xe máy vừa mở ở Đà Nẵng có 3 xe và 1 nhân viên, và đang làm mọi thứ trên giấy. Chủ tiệm nêu các khó khăn sau (`misc/customer-requirements-1.md`):

- Hợp đồng viết tay; ảnh giấy tờ của khách (CCCD, hộ chiếu, bằng lái) không có chỗ lưu và quản lý.
- Không biết doanh thu theo ngày, tháng, năm.
- Cả chủ tiệm lẫn khách đều không biết xe nào đang trống, xe nào đã cho thuê. Chủ tiệm muốn khách vào web thấy được điều này.
- Nhân viên cần chụp hợp đồng và giấy tờ làm bằng chứng khi có sự cố (mất xe, hỏng xe, khách mất tích cùng xe…), rồi gửi ảnh lên hệ thống.
- Chủ tiệm muốn theo dõi từng xe: bảo dưỡng, sửa chữa, linh kiện đã thay, đang hỏng gì, số km, tới hạn thay nhớt chưa, doanh thu cộng dồn, mua mới hay cũ, còn bảo hành không.
- Chủ tiệm muốn biết nhân viên nào cho khách nào thuê xe nào, và mỗi khách đã thuê bao nhiêu lần.

Ý tưởng gốc của bạn thêm phần tiếp cận khách: một website cho khách du lịch nước ngoài, ưu tiên số một là trải nghiệm trên điện thoại và SEO, có 6 thứ tiếng, có cảnh 3D và hiệu ứng cuộn.

Hệ thống gồm ba phần:

- **A1:** trang web cho khách.
- **A2:** trang quản trị. A2 vừa là phần mềm vận hành tiệm, vừa là nơi quản lý nội dung cho A1.
- **A3:** api phục vụ A1, A2 và agent viết bài.

**Thành công nghĩa là:**

- chủ tiệm bỏ được sổ tay: mọi hợp đồng, ảnh giấy tờ, tiền cọc và doanh thu đều nằm trong A2;
- khách nước ngoài tìm thấy tiệm, thấy xe nào còn trống và nhắn tin cho tiệm bằng app họ quen dùng;
- mọi trang của A1 đạt các mốc ở mục 4.1.

## 2. Người dùng

| Ai             | Dùng gì                            | Ghi chú                                                                                                                                           |
| -------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Khách du lịch  | A1 trên điện thoại                 | Khách Hàn đông nhất, sau đó là khách Trung, Nhật, Âu, Mỹ, Úc và khách Việt. Họ thường đã ở Đà Nẵng hoặc nhắn tin từ tối hôm trước hay từ sân bay. |
| Chủ tiệm       | A2, mọi quyền                      | Xem doanh thu, báo cáo và cảnh báo; đăng nội dung.                                                                                                |
| Nhân viên      | A2 trên điện thoại                 | Làm thủ tục tại quầy hoặc khi giao xe tới khách sạn. Không xem được doanh thu và báo cáo.                                                         |
| Người viết     | A2, chỉ phần nội dung              | Người chủ tiệm thuê để viết bài. Chỉ viết và sửa bản nháp, không đăng được, không thấy dữ liệu khách hay tiền.                                    |
| Agent viết bài | api, bằng một tài khoản Người viết | Một subagent của Claude Code, mục 6.5.                                                                                                            |
| Bạn            | Toàn bộ                            | Người làm dự án.                                                                                                                                  |

## 3. Mục tiêu, việc không làm, điều coi là thất bại

**Mục tiêu**

- Thay sổ tay giấy bằng A2: xe, khách, đơn giữ xe, hợp đồng, ảnh, tiền cọc, doanh thu, nhật ký thao tác.
- A1 hiện trạng thái thật của từng xe, lấy từ lịch xe trong A2.
- A1 có 6 thứ tiếng (en, ko, fr, zh, ja, vi) và thêm được ngôn ngữ sau này mà không phải đổi cấu trúc.
- A1 đạt mốc hiệu năng và SEO ở mục 4.1 dù có cảnh 3D.
- Chủ tiệm tự quản lý nội dung web ở cả 6 thứ tiếng, và thuê được người viết.
- Mỗi Phase là một bản dùng được, phát hành độc lập (mục 6.10).

**Không làm (chưa làm)**

- Đặt xe hay giữ xe trên A1. Khách chỉ xem rồi nhắn tin. Bạn chọn vậy vì khách giữ xe rồi không tới, và đối thủ hay kẻ phá có thể cố tình đặt để giữ xe (Đã chốt).
- Thanh toán online, cọc bằng tạm giữ tiền trên thẻ, hợp đồng điện tử ký trên màn hình.
- Thuê một chiều sang thành phố khác, bán tour, bán đồ bảo hộ.
- Xuất hóa đơn, hóa đơn điện tử và khai thuế (đề xuất của Claude). A2 xuất được doanh thu ra file CSV để chủ tiệm hoặc kế toán dùng khi khai thuế. Với quy mô 3 xe, chủ tiệm nên hỏi kế toán xem hộ kinh doanh của mình có phải dùng hóa đơn điện tử không.
- Nút "Dịch tự động bằng AI" trong A2 (bạn bỏ, Đã chốt).
- Luồng phiếu "yêu cầu sửa bài" có nhiều trạng thái (bạn bỏ vì quá rườm rà, Đã chốt).
- Bộ công cụ ai-orchestrator, Jira và các lệnh `/ao-*` (Đã chốt, mục 6.11).

**Coi là thất bại, dù hệ thống vẫn chạy**

- Web ghi "không cần bằng lái" hoặc nói sai luật về bằng lái.
- Ảnh giấy tờ của khách xem được mà không cần quyền: có link công khai, hoặc Người viết xem được.
- 3D hay hiệu ứng làm trang chậm, kéo điểm xuống dưới mốc.
- Tiệm lại giữ bản gốc hộ chiếu hoặc CCCD của khách.
- Chủ tiệm và nhân viên phải đi qua những bước rườm rà. Mỗi luồng giữ số bước ít nhất.
- Người ngoài ghi được dữ liệu vào hệ thống qua A1.

## 4. Ràng buộc

### 4.1 Mốc hiệu năng và SEO của A1 (`misc/ac`)

Lighthouse 13 (PageSpeed Insights):

|                | Mobile (Moto G Power, Slow 4G) | Desktop |
| -------------- | ------------------------------ | ------- |
| Performance    | ≥ 99                           | 100     |
| Accessibility  | 100                            | ≥ 96    |
| Best Practices | 100                            | 100     |
| SEO            | 100                            | 100     |
| FCP            | ≤ 0,9 s                        | ≤ 0,2 s |
| LCP            | ≤ 2,0 s                        | ≤ 0,5 s |
| TBT            | ≤ 120 ms                       | ≤ 10 ms |
| CLS            | 0                              | ≤ 0,001 |
| Speed Index    | ≤ 1,1 s                        | ≤ 0,4 s |

TBT trên mobile ban đầu là ≤ 80 ms. Ngày 24/12/2026 chủ tiệm nâng lên ≤ 120 ms. Lý do: riêng phần khởi động JS của Next 16 và React 19 đã chặn khoảng 90–108 ms ở mọi trang khi Lighthouse mô phỏng trên máy CI, nên mốc 80 ms chỉ đạt nhờ may (`.superpowers/perf/tbt-root-cause.md` trong máy người làm). Từ ngày 30/12/2026 các mốc được đo mỗi đêm và không chặn merge nữa (xem cuối mục này).

Từ ngày 30/12/2026, CI chấm TBT bằng trung vị của 5 số đo (Đã chốt), mốc giữ nguyên. Trước đó CI lấy TBT của lượt "tiêu biểu", tức lượt gần trung vị nhất về FCP và thời điểm tương tác được. Hai số này chỉ chênh vài ms giữa các lượt, nên có khi CI lấy đúng lượt có TBT xấu nhất.

Cùng ngày, chủ dự án chốt đo với cỡ dữ liệu của tiệm: Lighthouse chạy trên một stack riêng, chỉ có các dòng xe mẫu, không có xe do e2e của A2 để lại (Đã chốt). Đổi lại, CI không còn báo sớm khi trang nặng lên vì nhiều dòng xe. Khi tiệm có khoảng 10 dòng xe trở lên thì cần làm nhẹ bảng giá: với 27 dòng, trang Prices có hơn 4.100 phần tử, một nửa là ô chữ, và TBT ở máy CI chậm là 121 ms.

**Độ mượt khi cuộn** (`misc/ac/p1.png`):

- Đo trên Chrome thật. Mobile: màn hình 390×844, CPU chậm 4 lần, mạng 4G, cuộn bằng chạm. Desktop: 1440×900, cuộn bằng chuột.
- Yêu cầu: 100 % khung hình đúng hạn, khung chậm nhất khoảng 18 ms, không có lần khựng trên 100 ms, không có lần giật trên 50 ms.

**10/10 mục kiểm tra SEO** (`misc/ac/seo-2.png`):

- Thu thập và lập chỉ mục: trang không bị chặn lập chỉ mục; mã HTTP thành công; link thu thập được; `robots.txt` hợp lệ; hreflang hợp lệ; canonical hợp lệ.
- Nội dung: có `<title>`, có meta description, chữ của link mô tả rõ đích đến, ảnh có `alt`.
- Khai báo cho crawler: `sitemap.xml`, `robots.txt`, canonical, Open Graph, Twitter card, và JSON-LD gồm Organization, một loại doanh nghiệp địa phương, ImageObject, PostalAddress, OpeningHoursSpecification, WebSite.
- **Đề xuất của Claude:** loại doanh nghiệp dùng `AutoRental` (một loại con của `LocalBusiness`), đúng nghề hơn `SportsActivityLocation` trong ảnh mẫu.

**Đề xuất của Claude:** các mốc trên áp dụng cho mọi loại trang công khai: trang chủ, danh sách xe, chi tiết xe, một bài viết, bảng giá. Lighthouse CI chạy trong GitHub Actions.

**Cách chạy CI (Đã chốt 30/12/2026).** Mục tiêu: mỗi phần A1, A2, api xong dưới 10 phút, nhiều nhất 15 phút, và tính năng lên web trong khoảng 10 phút sau khi gộp.

| Lúc                                          | Chạy gì                                                                                                  | Khi đỏ                        |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------- |
| Pull request (`ci.yml`)                      | Phần mà PR đụng tới, mỗi phần một máy: lint, kiểm kiểu, test, build; e2e của A1 và A2 trên Chromium      | Không deploy được             |
| Gộp vào `main` (`deploy.yml`)                | Không test lại. Chỉ deploy commit gộp từ một PR có CI xanh; sao lưu, kiểm nhanh, hỏng thì quay về bản cũ | Web giữ bản cũ                |
| 2 giờ sáng mỗi ngày, và khi cần (`full.yml`) | Mọi e2e trên Chromium, Safari (WebKit), Firefox; e2e đo lường; Lighthouse với các mốc ở trên             | Sửa trong ngày, không chặn ai |

Các mốc giữ nguyên. Đổi lại, lỗi riêng của Safari, Firefox hoặc một trang chậm có thể ở trên web tối đa khoảng một ngày. PR nào dễ làm trang chậm thì chạy thêm `gh workflow run full.yml --ref <nhánh>` trước khi gộp. Khi có nhiều người cùng làm, chuyển repo sang tài khoản tổ chức để dùng merge queue.

### 4.2 Ngôn ngữ

- 6 thứ tiếng: en, ko, fr, zh, ja, vi. Đường dẫn dùng `zh`, còn thẻ `lang` và `hreflang` dùng `zh-Hans`, như ADR-0004 của private-car-v1.
- Thêm ngôn ngữ mới chỉ là thêm dữ liệu và chuỗi dịch, không đổi lược đồ.

### 4.3 Quy tắc code (từ `CLAUDE.md` của SC1 và SC2)

- Trả lời và viết tài liệu bằng tiếng Việt có dấu; code viết bằng tiếng Anh.
- Đa ngôn ngữ từ ngày đầu, không viết cứng chuỗi hay giá trị.
- TypeScript strict, không dùng `any`, không dùng `eslint-disable`, không dùng barrel file.
- JSX, logic và style tách thành file riêng; theo token của design system.
- Luôn có test.

Người làm chép các quy tắc này vào `CLAUDE.md` của repo khi dựng dự án.

### 4.4 Pháp lý

Đã xác minh sơ bộ, chưa phải ý kiến luật sư. Mục 9 liệt kê những gì phải xác minh lại trước khi ra mắt.

- **Luật Căn cước 2023, Điều 7** cấm giữ thẻ căn cước trái pháp luật. Quy định xử phạt về xuất nhập cảnh cấm nhận cầm cố hộ chiếu. Vì vậy tiệm không giữ bản gốc giấy tờ.
- **Luật Trật tự, an toàn giao thông đường bộ 2024:** xe tới 125 cc hoặc 11 kW cần bằng hạng A1. Cả 3 xe của tiệm đều cần A1, kể cả VinFast Evo vì xe chạy được quá 50 km/h. Bằng lái quốc tế (IDP) phải theo Công ước 1968; IDP theo Công ước 1949 không được công nhận.
- **Bộ luật Dân sự, Điều 403:** phụ lục hợp đồng, dùng cho gia hạn.
- **Bộ luật Hình sự, Điều 175:** lạm dụng tín nhiệm chiếm đoạt tài sản, đưa vào hợp đồng để răn đe trường hợp khách biến mất cùng xe.
- **Dữ liệu cá nhân:** ảnh giấy tờ là dữ liệu cá nhân. Cần sự đồng ý của khách, lưu kín, phân quyền, ghi lại ai đã xem, và có thời hạn xóa. Ảnh lưu ở S3 Singapore, tức ngoài Việt Nam, nên phải kiểm tra quy định về chuyển dữ liệu ra nước ngoài.

### 4.5 Giấy phép và hạ tầng

- **Vitrea** là template thương mại. Bạn sẽ mua license; A2 chỉ dùng thật khi đã có license (điều kiện của Phase 1a).
- **VPS 4 GB** đang chạy private-car-v1. Dự án này chỉ chạy một môi trường Production trên đó.
- Chưa có tên tiệm, logo và tên miền chính thức (mục 6.9).

## 5. Các cách đã cân nhắc

### 5.1 Kiến trúc (Đã chốt: cách 1)

| Cách                                                           | Mô tả                                                                                                                               | Được                                                                                                                                                     | Mất                                                                                                                        |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **1. Ba app trong một monorepo pnpm** (chọn)                   | `apps/web`: Next.js 16 từ SC1. `apps/admin`: Vite + React, dựng giao diện Vitrea. `apps/api`: NestJS 11 từ SC2, Prisma, PostgreSQL. | Dùng đúng 2 template bạn đưa; code quản trị tách khỏi trang cần điểm 99; agent có một api rõ ràng; giống cấu trúc private-car-v1 nên chép được cách làm. | Ba app phải build và triển khai.                                                                                           |
| 2. Một app Next.js làm cả A1, A2 và api                        | Route group cho admin, route handler làm api.                                                                                       | Ít code, một lần triển khai.                                                                                                                             | Bỏ template NestJS; code admin và hiệu ứng kính của Vitrea nằm chung app với trang cần điểm 99; api cho agent kém rõ ràng. |
| 3. CMS có sẵn (Payload) cho bài viết, NestJS cho phần cho thuê |                                                                                                                                     | Có sẵn bản nháp, phiên bản, nhiều ngôn ngữ, phân quyền.                                                                                                  | Trang quản trị của Payload có giao diện riêng, nên A2 thành hai giao diện, không còn là Vitrea; phải bảo trì hai backend.  |

### 5.2 Các ngã rẽ khác đã chốt

| Quyết định              | Các lựa chọn                                                                             | Chọn                                   | Lý do                                                                                                                                |
| ----------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Ngôn ngữ của A3         | NestJS (TypeScript), Java Spring Boot như private-car-v1                                 | NestJS                                 | SC2 là template bạn đưa; cả 3 app cùng một ngôn ngữ và chung schema; tốn ít RAM hơn trên VPS chung; quy mô nhỏ.                      |
| Kho ảnh                 | AWS S3 Singapore, Cloudflare R2                                                          | S3 Singapore                           | Bạn chọn. Hai bên chung giao diện S3, nên đổi chỉ là đổi cấu hình. Ở quy mô này chi phí gần như bằng 0.                              |
| Môi trường              | Development + Staging + Production; chỉ một môi trường                                   | Một môi trường, cài đặt là Production  | Bạn không cần Staging. Thử code ở máy của bạn; bật Staging tạm khi có thay đổi lớn.                                                  |
| Quy trình làm           | Bộ công cụ ai-orchestrator; plugin superpowers                                           | superpowers                            | Bạn chưa từng yêu cầu dùng bộ công cụ kia; bộ đó còn bắt buộc có Staging.                                                            |
| Khách giữ xe thế nào    | A. xem rồi nhắn tin; B. gửi yêu cầu giữ xe; C. đặt và cọc online                         | A, kèm đơn giữ xe do nhân viên tạo (Y) | Người ngoài không ghi được dữ liệu, nên không ai đặt để phá được.                                                                    |
| Đảm bảo khi thuê        | A. giữ bản gốc giấy tờ; B. chụp giấy tờ + tiền cọc; C. chụp + tạm giữ tiền trên thẻ      | B                                      | Hợp pháp; các tiệm lớn đang chuyển sang làm vậy. Mỗi hợp đồng ghi loại đảm bảo, để sau này thêm C.                                   |
| Hợp đồng                | P. viết giấy rồi nhập vào A2; Q. A2 tạo, khách ký trên màn hình; R. A2 tạo, in ra ký tay | P                                      | Nhân viên giữ thói quen. Hợp đồng in sẵn song ngữ Việt–Anh.                                                                          |
| Khách không có bằng lái | L1. chỉ cho người có bằng; L2. cho thuê kèm cam kết tự chịu trách nhiệm; L3. kết hợp     | L2 (Claude đề xuất L3)                 | Bạn chọn sau khi biết rủi ro bị phạt và rủi ro khi có tai nạn. Web vẫn ghi đúng hạng bằng của từng xe.                               |
| Nội dung web            | C1. trong code; C2. trong A2 (CMS); C3. kết hợp                                          | C2                                     | Chủ tiệm có thể thuê người viết; agent chỉ là một người viết.                                                                        |
| Hướng giao diện A1      | A. ảnh Đà Nẵng làm nền; B. xe 3D trên nền trắng; C. khối đỏ chữ lớn                      | B, thêm phần ảnh điểm đi chơi của A    | Khách cần thấy ngay có xe gì, giá bao nhiêu, còn trống không. A có ảnh LCP nặng và nhìn chung chung; C khó với chữ Hàn, Nhật, Trung. |
| Font chữ Latin          | Asap, Nunito, Quicksand, Google Sans Flex                                                | Google Sans Flex                       | Bạn thích font của tasteskill.dev; font có dấu tiếng Việt và tiếng Pháp, giấy phép OFL.                                              |
| Nút liên hệ             | Thanh chat ở đáy màn hình; nút chat nổi                                                  | Nút chat nổi                           | Theo yêu cầu của bạn, mục 6.6.4.                                                                                                     |

## 6. Thiết kế

### 6.1 Kiến trúc

```
Khách ─► Caddy trên VPS ─► web (Next.js, A1) ─────────┐
Chủ tiệm, nhân viên ─► admin (SPA tĩnh, A2) ─ /api ─►  api (NestJS, A3) ─► PostgreSQL
Agent viết bài ─► api (tài khoản Người viết)            │
                                                         ├─► S3 Singapore, bucket riêng tư (ảnh giấy tờ, hợp đồng, tình trạng xe)
                                                         └─► S3 Singapore, bucket công khai (ảnh xe, ảnh bài viết, model 3D)
api ─► POST /api/revalidate của web sau mỗi thay đổi
GitHub Actions ─► VPS (build, triển khai, smoke test)
```

- **Monorepo pnpm:**
  - `apps/web`: lấy từ SC1 (Next 16, React 19, next-intl, next-themes, TanStack Query, zod 4, vitest, Playwright).
  - `apps/admin`: Vite + React.
  - `apps/api`: lấy từ SC2 (NestJS 11, Prisma 7 + pg, JWT, CASL, swagger, throttler, pino, jest, testcontainers).
  - **Đề xuất của Claude:** thêm `packages/contracts` chứa schema zod và kiểu dữ liệu dùng chung cho cả 3 app.
- **Style:** CSS thuần với token và CSS Modules, không Tailwind, như ADR-0003 của private-car-v1. Trên `<html>` có `data-mode` (light hoặc dark) và `data-holiday`.
- **Render và cache của web:** như ADR-0002 của private-car-v1. Route `[locale]` render lúc request; dữ liệu api nằm trong cache `'use cache'` có tag; api gọi web làm mới tag sau mỗi thay đổi. Web có trạng thái mới trong vòng 1 phút, thường là ngay lập tức.
- **Dữ liệu đa ngôn ngữ:** bảng `<thực thể>_translations` như ADR-0005 của private-car-v1 (mục 6.5).

### 6.2 Môi trường, triển khai và sao lưu (Đã chốt, chi tiết là đề xuất của Claude)

- **Máy của bạn:** chạy cả 3 app với dữ liệu giả, PostgreSQL và một kho tương thích S3 trong Docker. Người làm chọn MinIO hay LocalStack.
- **Production trên VPS:** một môi trường duy nhất.
  - Địa chỉ tạm ở mục 6.9.
  - **Trước Phase 1a:** mọi host có mật khẩu (basic auth), web gửi `noindex` và chặn crawler. Trong thời gian này Production cũng là chỗ thử, với dữ liệu giả. Trước khi vào 1a, xóa hết dữ liệu và ảnh giả (đề xuất của Claude).
  - **Từ Phase 1a** (Đã chốt): A2 có dữ liệu và ảnh giấy tờ thật, nên Production không còn là chỗ thử. Mọi việc thử làm ở máy của bạn hoặc trên Staging tạm.
    - **Đề xuất của Claude:** A2 và A3 bỏ basic auth vì đã có đăng nhập riêng. Web vẫn có mật khẩu và `noindex`.
  - **Từ Phase 1b:** bỏ mật khẩu ở web, mở cho Google.
- **Triển khai bằng GitHub Actions** khi merge vào `main`:
  1. Ở pull request: lint, kiểm kiểu, test, build, e2e trên Chromium (§4.1, "Cách chạy CI").
  2. Build image.
  3. Sao lưu database.
  4. Chạy migration.
  5. Khởi động bản mới.
  6. Smoke test: trang chủ ở cả 6 thứ tiếng trả 200, api health trả ok, admin tải được.
  7. Nếu lỗi thì chạy lại image cũ.

  Migration phải tương thích ngược theo kiểu mở rộng trước, thu gọn sau, để quay về image cũ mà không cần khôi phục database.

- **Sao lưu:** `pg_dump` mỗi đêm và trước mỗi lần triển khai, đẩy lên S3 (một bucket hoặc prefix riêng, mã hóa). Giữ 30 ngày. Người làm thử khôi phục một lần trước Phase 1a.
- **Staging tạm:** bật khi cần thử một thay đổi lớn trên máy chủ (ví dụ khi chuyển Phase), xong thì tắt. Staging tạm chỉ dùng dữ liệu giả và bucket ảnh riêng, không bao giờ chạm dữ liệu hay ảnh thật (đề xuất của Claude).
- **RAM:** đặt giới hạn bộ nhớ cho từng container, và đo RAM thực tế của VPS trước khi triển khai lần đầu.
- **Caddy:** VPS đã có Caddy do bộ công cụ của private-car-v1 quản lý. Người làm kiểm tra cách thêm 3 host mà không làm ảnh hưởng hay bị ghi đè cấu hình của private-car-v1.

### 6.3 Nghiệp vụ cho thuê (A2 + A3)

#### 6.3.1 Dữ liệu

- **Cơ sở và điểm giao nhận:** có trong dữ liệu ngay từ đầu (Đã chốt). Mỗi xe, hợp đồng và khoản thu gắn với một cơ sở. Khi mới có một cơ sở, giao diện ẩn ô chọn cơ sở.
- **Dòng xe** (ví dụ "VinFast Evo"; đề xuất của Claude tách dòng xe khỏi từng chiếc xe, vì 1–2 năm tới tiệm có khoảng 10 xe, nhiều chiếc cùng dòng):
  - loại xe (điện, tay ga, xe số);
  - thông số dạng số: cc hoặc W, tốc độ tối đa, cốp (lít), chiều cao yên, khối lượng, quãng đường cho xe điện;
  - hạng bằng lái theo luật;
  - ảnh (mỗi ảnh gắn được với một màu; ảnh không gắn màu dùng chung cho mọi màu), và model 3D cho Evo;
  - giá ngày, giá tuần, giá tháng, giá giờ (dùng cho giờ lẻ và trả trễ), mức tiền cọc;
  - mô tả 6 thứ tiếng, quản lý trong CMS.
- **Xe** (từng chiếc):
  - biển số, dòng xe, cơ sở;
  - màu (chọn trong danh sách cố định, web dịch tên màu ra 6 thứ tiếng) và năm sản xuất (bỏ trống được);
  - ngày mua, mua mới hay cũ, hạn bảo hành;
  - số km hiện tại;
  - trạng thái kỹ thuật: dùng được, hoặc đang bảo dưỡng.

  Trạng thái cho thuê không lưu trên xe mà tính từ lịch.

- **Khách hàng:** họ tên, quốc tịch, số hộ chiếu hoặc CCCD, số điện thoại hoặc WhatsApp, khách sạn đang ở tại Đà Nẵng, người liên hệ khẩn cấp; số lần thuê; lịch sử thuê.
- **Người lái**, tách khỏi người thuê (ví dụ một cặp đôi thuê chung một xe): họ tên; bằng lái có hay không; nếu có thì hạng, số, ngày cấp, ảnh bằng hoặc IDP 1968.
- **Đơn giữ xe** (Đã chốt):
  - do nhân viên tạo, gồm xe, khách, giờ nhận, giờ trả, nơi giao nếu có, nhân viên tạo và ghi chú;
  - trạng thái: đang giữ, đã thành hợp đồng, đã hủy;
  - A2 cảnh báo khi trùng lịch.
  - **Đề xuất của Claude:** đơn quá giờ nhận mà chưa thành hợp đồng thì A2 đánh dấu cho nhân viên xử lý, không tự hủy.
- **Hợp đồng:**
  - số hợp đồng in sẵn trên cuốn giấy; cơ sở; nhân viên lập; khách; người lái; xe;
  - giờ nhận, giờ trả dự kiến;
  - giá niêm yết A2 tự tính, số tiền thật ghi trên giấy, và dòng giảm giá hoặc phụ thu kèm lý do (mục 6.3.2);
  - phí giao xe kèm quãng đường;
  - tiền cọc: số tiền, tiền mặt hay chuyển khoản;
  - loại đảm bảo: hiện là "ảnh giấy tờ + tiền cọc";
  - đồ giao kèm: số mũ, áo mưa, bản sao đăng ký xe;
  - số km và mức xăng hoặc pin lúc giao;
  - cam kết tự chịu trách nhiệm khi người lái không có bằng hợp lệ;
  - ảnh (mục 6.3.3).
  - **Mỗi hợp đồng một xe** (đề xuất của Claude): khớp với tờ hợp đồng giấy, vì mỗi tờ có một biên bản giao xe và một biên bản trả xe. Nhóm khách thuê 2–3 xe thì mỗi xe một tờ. A2 có nút "Thêm xe cho cùng khách" để chép sẵn khách và người lái sang hợp đồng mới.
- **Phụ lục đổi xe** (đề xuất của Claude): khi xe hỏng giữa chừng và tiệm đổi xe khác, hợp đồng vẫn giữ nguyên. Phụ lục ghi tình trạng lúc trả của xe cũ và lúc giao của xe mới (giờ, km, ảnh), và chuyển phần lịch còn lại sang xe mới.
- **Phụ lục gia hạn** (đề xuất của Claude theo cách làm chuẩn ngành; bạn chưa phản đối):
  - Gắn vào hợp đồng gốc: không sửa hợp đồng gốc, không tạo hợp đồng mới.
  - Ghi: giờ trả cũ và mới, số tiền thêm, nhân viên làm, thời điểm làm, ảnh chụp tin nhắn khách xin gia hạn.
  - Trước khi lưu, A2 kiểm lịch xe. Nếu trùng đơn giữ của khách khác, A2 cảnh báo để nhân viên đổi xe cho đơn giữ đó hoặc từ chối gia hạn.
- **Biên bản trả xe:** giờ trả, số km, ảnh, phí trả trễ, các khoản trừ vào tiền cọc theo bảng phí, phí tới lấy xe, số tiền cọc hoàn lại.
- **Khoản thu:** tiền thuê, phí giao, phí trả trễ, phí hư hỏng hoặc mất đồ; khoản hoàn tiền thuê là số âm, kèm lý do.
  - Mỗi khoản có ngày thu, hình thức (tiền mặt hay chuyển khoản) và nhân viên thu.
  - Tiền cọc theo dõi riêng (thu, hoàn, khấu trừ) và không tính vào doanh thu. Phần cọc bị khấu trừ trở thành một khoản thu.
- **Bảng phí:** chủ tiệm tự đặt trong A2, ví dụ mất mũ, mất bản sao đăng ký. Các số trong hợp đồng mẫu của Himoto chỉ là ví dụ, không dùng.
- **Ảnh:** loại ảnh; thuộc bản ghi nào; người chụp; giờ server nhận; giờ chụp trong EXIF nếu có; khóa trên S3. Ảnh không sửa và không xóa được.
- **Nhật ký thao tác:** ai, lúc nào, làm gì, giá trị cũ và mới.
- **Người dùng và vai trò:** chủ tiệm, nhân viên, người viết.

#### 6.3.2 Quy tắc tính tiền (Đã chốt ngày 2026-12-11, trừ các chỗ ghi "đề xuất của Claude")

**Giá thuê**

- Chủ tiệm đặt cho mỗi dòng xe 4 giá: ngày, tuần, tháng và giờ. A1 hiện bảng giá ngày, tuần, tháng như bản mẫu.
- A2 suy ra **giá mỗi ngày theo mốc** của tổng số ngày thuê, rồi áp giá đó cho mọi ngày:

  | Tổng số ngày | Giá mỗi ngày   | Ví dụ Lead (150k / 900k / 2,5tr) |
  | ------------ | -------------- | -------------------------------- |
  | 1–6          | giá ngày       | 150.000 đ                        |
  | 7–29         | giá tuần ÷ 7   | ≈ 128.571 đ                      |
  | từ 30        | giá tháng ÷ 30 | ≈ 83.333 đ                       |

  Ví dụ: thuê 10 ngày thì tính 10 × 128.571 đ, làm tròn thành 1.286.000 đ.

- **Đề xuất của Claude:**
  - **Trần giá:** tổng tiền không vượt giá của mốc kế tiếp. Không có trần thì thuê 20 ngày (≈ 2,57tr) đắt hơn thuê 30 ngày (2,5tr). Có trần thì thuê 20–29 ngày trả 2,5tr. Nhờ trần, thuê thêm ngày không bao giờ làm tổng giảm, nên số tiền gia hạn không bao giờ âm.
  - Mốc được chọn theo số ngày tròn. Tổng tiền làm tròn tới 1.000 đ.
- 1 ngày là 24 giờ, tính từ giờ nhận xe.
- **Giờ lẻ:** thuê 30 giờ là 1 ngày cộng 6 giờ tính theo giá giờ. Phần giờ lẻ không quá giá 1 ngày của mốc đang áp dụng. Trần giá áp dụng cho cả phần giờ lẻ.
- **Trả trễ:** dưới 1 giờ thì không tính. Trễ hơn thì tính theo giá giờ, mỗi ngày trễ không quá giá 1 ngày.
- **Gia hạn:** tổng tiền tính lại theo tổng thời gian thuê mới, nên có thể sang mốc rẻ hơn. Khách trả phần chênh giữa tổng mới và số đã trả.
- **Trả xe sớm:** mặc định không hoàn tiền. Nếu chủ tiệm đồng ý hoàn, nhân viên ghi một khoản hoàn tiền kèm lý do.

**Tiền ghi trên giấy và giảm giá**

- Tờ hợp đồng giấy là bằng chứng. A2 hiện giá niêm yết tự tính; nhân viên nhập số tiền thật ghi trên giấy.
- Phần chênh thành một dòng **"giảm giá"**, lý do là bắt buộc. Nếu số trên giấy cao hơn giá niêm yết thì là dòng **"phụ thu"**, cũng có lý do (đề xuất của Claude).
- Chủ tiệm có danh sách mọi lần giảm giá, phụ thu và hoàn tiền, lọc được theo nhân viên.

**Thu tiền**

- Trả đủ tiền thuê lúc nhận xe. Gia hạn thì trả lúc gia hạn.
- Thuê từ 30 ngày: trả trước từng kỳ 30 ngày, vào đầu mỗi kỳ. Kỳ cuối ngắn hơn 30 ngày thì trả phần còn lại vào đầu kỳ đó.
- Chuyển khoản vào tài khoản của chủ tiệm; nhân viên chỉ ghi là khách đã chuyển. Tiền chuyển khoản không nằm trong số tiền mặt nhân viên đếm cuối ngày.
- **Hoàn cọc khách đã chuyển khoản** (đề xuất của Claude): nhân viên hoàn bằng tiền mặt ở quầy, hoặc báo chủ tiệm chuyển lại. A2 ghi hình thức hoàn.
- Phase 1 chỉ ghi sổ bằng VND. Khách trả ngoại tệ thì nhân viên quy đổi theo tỷ giá tiệm áp dụng, ghi số VND, và ghi chú loại và số ngoại tệ đã nhận để chủ tiệm đối chiếu khi đếm tiền.

**Doanh thu**

- Doanh thu của một ngày là tiền thực thu trong ngày đó, cả tiền mặt lẫn chuyển khoản, trừ các khoản hoàn tiền trong ngày.
- Tiền cọc không tính vào doanh thu, trừ phần cọc bị khấu trừ (mục 6.3.1).

**Phí giao xe** (Đã chốt):

- Trong 2 km thì miễn phí.
- Xa hơn thì mỗi km thêm 15.000 đ. Phần lẻ từ 500 m trở lên tính tròn 1 km.
- Công thức: `phí = 15.000 × làm_tròn_nửa_lên(quãng_đường − 2)` khi quãng đường lớn hơn 2 km. Ví dụ 3,4 km tính 15.000 đ, 3,6 km tính 30.000 đ.
- Hai con số 2 km và 15.000 đ là cài đặt chủ tiệm sửa được.
- **Quãng đường** (đề xuất của Claude): tính theo đường đi thực tế từ điểm giao nhận, không theo đường chim bay. A2 tự tính khi nhân viên nhập địa chỉ. Nhân viên sửa tay được, và A2 ghi lại lần sửa đó.
- **Tới lấy xe khi trả** (đề xuất của Claude, chưa xác nhận): tính theo cùng quy tắc.

#### 6.3.3 Luồng thao tác (Đã chốt theo cách P)

1. Tiệm dùng cuốn hợp đồng in sẵn song ngữ Việt–Anh, mỗi tờ có số in sẵn. Mỗi tờ gồm mặt hợp đồng, phụ lục điều khoản, biên bản giao xe và biên bản trả xe. Khi hai bản ngữ khác nhau thì bản tiếng Việt có giá trị.
2. Nhân viên viết tay, khách ký.
3. Ngay lúc giao xe, nhân viên nhập vào A2 trên điện thoại theo đúng thứ tự các ô trên tờ giấy.
4. **Ảnh bắt buộc để hoàn tất hợp đồng:** các mặt hợp đồng, hộ chiếu hoặc CCCD, 4 góc xe và đồng hồ km. Ảnh bằng lái hoặc IDP chụp nếu khách có.
5. Lưu xong, web chuyển xe sang trạng thái đang cho thuê. Số km lúc giao cập nhật km của xe.

**Khi mạng yếu** (đề xuất của Claude, làm rõ thêm cho quy tắc "ảnh bắt buộc trước khi lưu"):

- Nhân viên chụp ảnh ngay trong A2, nhưng phần thông tin (dữ liệu nhỏ) được lưu lên server trước. Hợp đồng ở trạng thái "thiếu ảnh" cho tới khi mọi ảnh bắt buộc đã lên server.
- Ảnh chờ trên điện thoại (IndexedDB) và tự gửi khi có mạng. Vì Safari trên iPhone không gửi ngầm được, A2 nhắc nhân viên giữ trang mở cho tới khi gửi xong, và gửi tiếp khi mở lại A2.
- Xe chuyển sang đang cho thuê ngay khi thông tin được lưu, không chờ ảnh.
- Hợp đồng còn thiếu ảnh sau 2 giờ thì chủ tiệm được báo.

6. Trả xe: nhân viên nhập giờ trả, số km, ảnh, các khoản trừ và số tiền cọc hoàn lại. Xe trống lại trên web.
7. **Đề xuất của Claude** (đã trình bày ngày 2026-12-08): khi trả xe có nút mở WhatsApp với tin soạn sẵn xin khách đánh giá trên Google. Lý do: đối thủ dẫn đầu nhờ số lượt đánh giá chứ không nhờ website.

**Mạng chập chờn** (đề xuất của Claude): ảnh được nén trên điện thoại trước khi gửi và tự gửi lại khi mạng có lại. A2 không làm chế độ offline đầy đủ.

#### 6.3.4 Kiểm soát cho chủ tiệm (Đã chốt, bạn đồng ý ngày 2026-12-08)

- A2 tự báo khi:
  - **thiếu số hợp đồng:** có số trên cuốn giấy đã dùng mà chưa nhập;
  - **số km không khớp:** km lúc giao khác km lần trả trước;
  - **lệch tiền cuối ngày:** mỗi nhân viên có bảng tiền mặt đã thu, tiền cọc đang giữ và tiền cọc đã hoàn. Cuối ngày nhân viên nhập số tiền mặt đếm được, A2 so với số dự kiến, và chủ tiệm bấm xác nhận khi nhận tiền (đề xuất của Claude: thiếu bước đếm tiền này thì không có gì để so).
- Nhân viên sửa được chỗ nhập sai, nhưng mọi lần sửa đều được ghi lại.
- Chủ tiệm xem danh sách giảm giá, phụ thu và hoàn tiền (mục 6.3.2).
- Nhân viên không xem được doanh thu và báo cáo.
- Chủ tiệm xem được số lượt đang cho người không có bằng hợp lệ thuê, để nắm mức rủi ro.
- **Tra phạt nguội:** từ biển số và thời điểm, tra ra hợp đồng và khách tương ứng.

#### 6.3.5 Các màn hình A2 cho phần vận hành (đề xuất của Claude)

Đăng nhập; Hôm nay (xe sắp giao, sắp trả, đơn giữ, cảnh báo); Lịch xe; Đơn giữ xe; Hợp đồng (tạo, xem, gia hạn, trả xe); Khách hàng; Dòng xe và xe; Doanh thu theo ngày, tháng, năm, theo xe, theo nhân viên, kèm danh sách giảm giá, phụ thu, hoàn tiền và nút xuất CSV (chỉ chủ tiệm); Tiền cuối ngày; Nhật ký; Cài đặt (thông tin tiệm, giờ mở cửa, kênh chat, giá, phí giao, bảng phí, theme dịp lễ); Người dùng.

Mỗi màn hình có một mã riêng, ví dụ `ADM-RENT01` hay `USR-HOME01`, ghi trong file tính năng (mục 6.11).

### 6.4 Trạng thái xe trên A1

- Tính theo dòng xe, từ lịch của các xe trong dòng: đơn giữ, hợp đồng, bảo dưỡng. Dòng xe chỉ coi là đang cho thuê khi mọi chiếc dùng được đều đang cho thuê.
- **Xe còn trong tay khách không bao giờ là "còn hôm nay"** (chủ dự án duyệt ngày 29/12/2026, thay quy tắc cũ "xe trả trễ chỉ bận tới bây giờ"). Đơn giữ chưa giao xe thì chỉ bận trong giờ đã giữ. Đổi xe giữa chừng thì chỉ chiếc khách đang giữ là còn trong tay khách.
- Có ba trạng thái:
  - **"Còn xe hôm nay"**;
  - **"Đang cho thuê"**, kèm ngày trống sớm nhất, có ba cách nói:
    - khách hẹn trả lát nữa: "Đang cho thuê, có lại trong hôm nay"; nếu xe đã có người giữ tiếp trong vòng một ngày thuê thì lấy ngày trống sau lượt đó;
    - về ngày khác: "Đang cho thuê, có lại từ thứ Sáu 12/12";
    - mọi chiếc dùng được đều quá hẹn trả: "Đang cho thuê", không kèm ngày, vì chưa biết khi nào xe về. Còn chiếc nào có ngày về thì lấy ngày sớm nhất;
  - **"Đang bảo dưỡng"**.
- Web cũng nói trạng thái của từng chiếc đang dùng (không kể xe đã ngừng dùng), theo đúng quy tắc này áp cho riêng chiếc đó. Mỗi chiếc hiện biển số đầy đủ (chủ dự án quyết ngày 29/12; việc này nằm trong danh sách luật sư duyệt), màu, năm sản xuất và trạng thái. Không hiện mã nội bộ, số km, ngày mua, ghi chú. Thứ tự: xe còn hôm nay, rồi xe có lại sớm nhất, rồi xe quá hẹn chưa có ngày về, rồi xe đang bảo dưỡng; bằng nhau thì theo biển số.
- Khách chọn một chiếc ở danh sách xe hay ở trang dòng xe (thiết kế 29/12):
  - tin nhắn chat ghi sẵn dòng xe, màu, năm và biển số; xe đang cho thuê có ngày về thì ghi thêm "từ ngày…", xe quá hẹn thì hỏi khi nào thuê được;
  - địa chỉ trang giữ chiếc đã chọn (`?bike=<biển số>`), nên đổi thứ tiếng hay tải lại trang không mất. Sự kiện web tự gửi cho GA4 và Ads không mang tham số này;
  - màu chưa có ảnh thì hiện hình dáng xe tô màu đó, không lấy ảnh màu khác thay vào.
- Bạn đã chê câu kiểu "Trống hôm nay · đã đặt từ 8/12" là khó hiểu. Người làm viết câu cho cả 6 thứ tiếng, với quy tắc: luôn nói rõ hôm nay có xe không, và khi nào có lại.
- Web cập nhật trong vòng 1 phút sau khi nhân viên lưu đơn giữ, hợp đồng, trả xe hoặc bảo dưỡng.

### 6.5 Nội dung web (CMS trong A2, Đã chốt C2)

- **Mỗi bài có 6 tab, mỗi thứ tiếng một tab.** Mỗi tab có tiêu đề, đường dẫn (slug), mô tả cho Google và nội dung.
  - Nội dung là các khối: chữ, ảnh, video, bản đồ, ô lưu ý, nút chat, và con số lấy từ A2.
  - Ảnh tải lên một lần và dùng chung cho cả 6 tab; chú thích và `alt` viết riêng từng thứ tiếng.
  - Video chỉ hiện ảnh bìa, khách bấm vào mới tải, kể cả video YouTube, để giữ mốc hiệu năng.
- **Bài viết không ghi cứng con số.** Giá, phí giao, tiền cọc, giờ mở cửa đều chèn từ A2, nên chủ tiệm đổi giá thì mọi bài ở cả 6 thứ tiếng đổi theo.
- **"Xem thử"** mở đúng trang A1 với bản nháp, bằng chế độ nháp của Next.js có token ký. Trang xem thử có `noindex` và không tính vào GA4.
- **"Đăng"** đưa bài lên web trong khoảng 1 phút.
- **Khi bản tiếng Việt được sửa**, 5 tab còn lại hiện nhãn "Bản tiếng Việt đã thay đổi". Web vẫn hiện bản cũ của các thứ tiếng đó. Chủ tiệm tắt được nhãn khi chỉ sửa lỗi chính tả.
- **Mỗi lần đăng lưu một phiên bản**, khôi phục được.
- **Bản dịch thiếu** (theo ADR-0005 của private-car-v1): trang chỉ có ở các thứ tiếng đã đăng. Thứ tiếng chưa có thì trả 404 và không có trong sitemap hay hreflang.
- **Quyền:**
  - chủ tiệm viết, sửa và đăng mọi thứ tiếng;
  - người viết chỉ làm bản nháp;
  - agent dùng một tài khoản người viết, với token riêng thu hồi được, gọi cùng api mà A2 dùng.
- **Vẫn để trong code (next-intl):** chữ cố định của giao diện như menu, nút, nhãn, thông báo lỗi. **Đề xuất của Claude:** các tiêu đề kể chuyện của trang chủ cũng để trong code, vì chúng gắn với hiệu ứng.
- **Loại nội dung trong CMS:** cẩm nang (điểm đi chơi, bằng lái, luật giao thông, mùa mưa…), hỏi đáp, điều khoản thuê xe 6 thứ tiếng (có ghi bản ký là bản Việt–Anh), giới thiệu, chính sách bảo mật, mô tả dòng xe.
- **Chủ đề và tác giả của cẩm nang:** mỗi cẩm nang thuộc một trong bốn chủ đề (Cung đường, Luật và giấy tờ, Kinh nghiệm thuê xe, Ăn chơi Đà Nẵng). Tên tác giả thì tùy chọn, bỏ trống được. Chưa có chủ đề thì không đăng được. Chỉ người có quyền đăng bài mới đổi được chủ đề và tác giả, và thay đổi hiện trên web ngay, không qua bản nháp.
- **Cách chia nhóm của trang hỏi đáp:** tiêu đề cấp 2 có tiêu đề cấp 3 bên trong là tên một nhóm, mỗi tiêu đề cấp 3 là một câu hỏi. Tiêu đề cấp 2 không có tiêu đề cấp 3 vẫn là một câu hỏi. Trang hỏi đáp cần ít nhất một tiêu đề cấp 2 mới đăng được.
- **Ảnh bìa của cẩm nang** là ảnh đầu tiên trong nội dung. Trang đọc đưa ảnh đó lên đầu và không hiện lại trong bài.
- **Xe mới lên web ngay:** khi dòng xe chưa có mô tả, web dùng một câu mẫu ghép từ thông số, đã dịch sẵn 6 thứ tiếng.
- **Agent viết bài** (tạo ở bước lập kế hoạch): viết cả 6 thứ tiếng; kèm bản dịch ngược sang tiếng Việt cho các bài tiếng Hàn, Trung, Nhật, Pháp; theo một bảng thuật ngữ chung; dùng từ khóa SEO riêng cho từng thứ tiếng (ví dụ tiếng Hàn "다낭 오토바이 렌트").

### 6.6 A1, trang web cho khách

#### 6.6.1 Các trang

| Trang                                                      | Phase 1b (bản gọn)                              | Phase 2 (đầy đủ)                                                                 |
| ---------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------- |
| Trang chủ                                                  | Ảnh tĩnh của Evo thay cho 3D, danh sách xe, giá | Storyboard 9 khung, ảnh sống (thiết kế 26/12)                                    |
| Danh sách xe, chi tiết dòng xe                             | Có, kèm trạng thái thật                         | Thêm mô tả từ CMS; khách chọn đúng chiếc theo màu, năm, biển số (thiết kế 29/12) |
| Bảng giá và giao xe                                        | Bảng giá theo gói                               | Thêm bản đồ vùng 2 km miễn phí, chỉ tải khi khách cuộn tới                       |
| Điều khoản thuê xe                                         | —                                               | 6 thứ tiếng                                                                      |
| Hỏi đáp, cẩm nang, giới thiệu, liên hệ, chính sách bảo mật | —                                               | Từ CMS                                                                           |

**Đề xuất của Claude:** Phase 1b cần thêm một trang chính sách bảo mật tối thiểu, vì nút chat có thể đưa khách sang app bên thứ ba.

#### 6.6.2 Đường dẫn và đa ngôn ngữ (đề xuất của Claude, theo ADR-0004 của private-car-v1)

- Mọi đường dẫn có tiền tố ngôn ngữ: `/en`, `/ko`, `/fr`, `/zh`, `/ja`, `/vi`.
- `/` chuyển 308 tới `/en`, không đoán ngôn ngữ.
- Một danh sách ngôn ngữ duy nhất trong cấu hình, dùng chung cho route, sitemap, hreflang (có `x-default` là `/en`) và bộ chọn ngôn ngữ.
- Slug của bài viết khác nhau theo từng thứ tiếng.

#### 6.6.3 Trang chủ: storyboard 9 khung (Đã chốt; bản mẫu `03-trang-chu-storyboard.html`)

| Khung                  | Nội dung                                                                                                                    | Chuyển động                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 1. Vừa mở trang        | Tiêu đề; ảnh sống của xe đầu trang (rê chuột, kéo, nghiêng máy); chip thông số; giá VND kèm giá quy đổi; trạng thái hôm nay | Chữ hiện trước, ảnh sống tải sau                |
| 2. Giới thiệu xe điện  | Pin, tốc độ, cốp                                                                                                            | Ảnh sống ghim lại và phóng to dần (máy tính)    |
| 3. Các xe của tiệm     | Thẻ từng dòng xe với trạng thái rõ ràng                                                                                     | Thẻ trượt ngang                                 |
| 4. Thuê thế nào        | 3 bước, và "Không giữ hộ chiếu của bạn"                                                                                     | Hiện lần lượt                                   |
| 5. Đi đâu chơi         | Hải Vân, Sơn Trà, Hội An…                                                                                                   | Ảnh trượt lệch tầng, khung ảnh mở dần (masking) |
| 6. Giá và giao xe      | Bảng giá, bản đồ 2 km                                                                                                       | Bản đồ tải khi cuộn tới                         |
| 7. Bằng lái            | A1, IDP 1968, nói đúng sự thật                                                                                              | Không hiệu ứng                                  |
| 8. Đánh giá            | Điểm và nhận xét Google                                                                                                     | Thẻ trượt ngang                                 |
| 9. Hỏi đáp, chân trang |                                                                                                                             | Câu trả lời mở tại chỗ                          |

**Ảnh sống, 3D và hiệu năng:** đổi ngày 26/12/2026, xem `2026-12-26-trang-chu-song-design.md`. Tóm tắt:

- Tiêu đề H1 là LCP và nằm trong HTML của server.
- Xe ở trang chủ là **ảnh sống**: ảnh thật của dòng xe, cộng bản đồ độ sâu và vùng xe do A2 tạo. Ảnh tĩnh cùng kích thước có trước, nên CLS bằng 0.
- Không dùng three.js hay GSAP: hiệu ứng cuộn bằng CSS scroll-driven animations, ảnh sống bằng một module WebGL nhỏ tải sau khi trang vẽ xong.
- Khi khách bật giảm chuyển động, tiết kiệm dữ liệu, hoặc máy yếu: chỉ có ảnh tĩnh, nội dung giữ nguyên.
- Model 3D Evo xoay 360° là kế hoạch 5c, chỉ làm khi bản thử miễn phí đạt.
- Hiệu ứng học từ repo iPhone và MacBook, chỉ học chuyển động, không học màu hay bố cục.

#### 6.6.4 Nút chat nổi (Đã chốt; bản mẫu `04-nut-chat.html`)

- Các nút tròn xếp dọc ở **góc phải dưới**. Không có thanh ở đáy màn hình.
- Hiện tối đa 2 app: **WhatsApp luôn có**, cộng một app theo ngôn ngữ của trang.

  | Ngôn ngữ | App thứ hai |
  | -------- | ----------- |
  | en, fr   | Messenger   |
  | ko       | KakaoTalk   |
  | ja       | LINE        |
  | zh       | WeChat      |
  | vi       | Zalo        |

  Chủ tiệm đổi được trong A2, và bật/tắt từng kênh, nhập số hoặc ID.

- **Nút "+"** nằm trên 2 app. Bấm vào thì các app còn lại hiện ra kèm tên app, cùng nút **Gọi điện**. Nút "+" xoay thành ×, có `aria-expanded`.
- **Tin nhắn soạn sẵn** theo ngôn ngữ, có tên xe, ở các app cho phép. WeChat không cho, nên bấm WeChat sẽ mở một bảng có mã QR và ID.
- **Cuộn xuống thì ẩn, cuộn lên thì hiện.** Không dùng thư viện:
  - lắng nghe scroll ở chế độ passive, mỗi khung hình tính một lần bằng `requestAnimationFrame`;
  - ngưỡng 8 px, nên rung tay không làm nút nhấp nháy;
  - chỉ đổi `transform` và `opacity`;
  - ở gần đầu trang thì luôn hiện; khi ẩn thì đóng danh sách;
  - khi khách bật giảm chuyển động thì chỉ mờ dần.

#### 6.6.5 Giao diện (Đã chốt; bản mẫu `01`, `02`, `05`)

- **Màu:** đỏ và trắng.
  - Đỏ thương hiệu `#E11D2E`, dùng cho logo, nút và chữ nhấn ở chế độ sáng.
  - Chế độ tối: nền `#111113` (gần đen, không đen hẳn), bề mặt `#1D1D21`. Chữ đỏ sáng hơn, khoảng `#FF5A6A`, để đủ tương phản. Logo và nút vẫn `#E11D2E`.
  - Ở chế độ tối, ảnh xe được cắt nền nhờ bản đồ sống, và dưới xe có quầng sáng đỏ nhạt thay cho bóng đổ.
  - Màu trạng thái xe: xanh lá là còn xe, cam là đang cho thuê.
- **Font:**
  - Google Sans Flex: trục ROND cố định 100, độ đậm 400–900.
  - Tự lưu file font trên web qua `next/font/local`, chỉ subset latin và vietnamese, khoảng 60 + 13 KB woff2.
  - Chữ Hàn, Nhật, Trung dùng font sẵn có của máy, chọn theo `:lang()`, như private-car-v1.
- **Sáng/tối:**
  - Lần đầu vào, trang theo cài đặt của máy khách.
  - Nút mặt trăng/mặt trời nằm trong trình đơn "EN · Language" (trên điện thoại là nút trình đơn) để đổi, trình duyệt nhớ lựa chọn. Lúc trình đơn đóng thì không thấy nút (thiết kế đã duyệt 28/12).
  - Trang đúng màu ngay từ khung hình đầu, không chớp.
- **Theme dịp lễ:**

  | Theme                           | Thời gian                                                           | Trang trí                  | Màu nhấn |
  | ------------------------------- | ------------------------------------------------------------------- | -------------------------- | -------- |
  | Tết Nguyên Đán                  | Theo âm lịch                                                        | Hoa mai, cánh mai rơi      | Vàng kim |
  | Lễ hội Pháo hoa Quốc tế Đà Nẵng | Thường từ cuối tháng 5 tới giữa tháng 7; chủ tiệm nhập ngày mỗi năm | Pháo hoa trên nền trời đêm | Xanh tím |
  | Trung thu                       | Theo âm lịch                                                        | Trăng, đèn ông sao         | Cam      |
  | Giáng sinh và Năm mới           | 20/12 tới 1/1                                                       | Tuyết rơi                  | Xanh lá  |
  - Mỗi theme có ngày bắt đầu và kết thúc trong A2, và tự bật, tự tắt. Ngày Tết và Trung thu được điền sẵn theo âm lịch.
  - Chủ tiệm tắt được bất kỳ theme nào. Mỗi lúc chỉ có một theme.
  - Theme chỉ đổi nhóm màu nhấn, thêm lớp trang trí SVG/CSS nằm sau chữ, và một dòng chúc mừng ngắn phía trên tiêu đề (có 6 thứ tiếng).
  - Trang trí không làm tăng LCP hay CLS, và đứng yên khi khách bật giảm chuyển động.
  - Mỗi theme có bản sáng và bản tối. A2 dùng cùng theme.

- **Giá quy đổi** (đề xuất của Claude): hiện giá VND kèm giá ước tính "≈" theo ngôn ngữ: ko KRW, ja JPY, zh CNY, fr EUR, en USD, vi không quy đổi. Tỷ giá cập nhật mỗi ngày; người làm chọn nguồn tỷ giá.
- **Đánh giá Google** (khung 8): người làm chọn cách lấy dữ liệu, phải tuân điều khoản của Google Maps Platform (ghi nguồn, giới hạn lưu cache). Nếu cách lấy tự động không ổn, chủ tiệm nhập số sao và số lượt trong A2.

#### 6.6.6 SEO và công cụ tìm kiếm

- Mỗi trang ở mỗi thứ tiếng có title, meta description, canonical, hreflang, Open Graph, Twitter card. Có sitemap kèm alternate và `robots.txt`.
- **JSON-LD:** WebSite, Organization, `AutoRental` có PostalAddress và OpeningHoursSpecification, ImageObject, BreadcrumbList.
  - Trang hỏi đáp có `FAQPage`. Google đã bỏ kết quả FAQ mở rộng từ 07/05/2026, nhưng đánh dấu vẫn hợp lệ và máy khác vẫn đọc.
  - Mỗi cẩm nang có `BlogPosting`: tiêu đề, mô tả, ảnh, tác giả, ngày đăng, ngày sửa, nhà xuất bản. Hai ngày khớp với ngày hiện trên trang.
- **Trang chủ đề của cẩm nang** (`/guides/topics/road-trips`) và các trang sau của danh sách (`/guides/page/2`) có địa chỉ thật và canonical của chính nó. Chủ đề chưa có bài ở một thứ tiếng thì trả 404 và không có trong sitemap.
- **Đề xuất của Claude về công cụ tìm kiếm:**
  - **Phase 1b:**
    - Đăng ký Google Search Console và Bing Webmaster Tools (Bing cũng cấp kết quả cho DuckDuckGo và Yahoo bản Mỹ), dùng IndexNow để báo trang mới.
    - Yahoo Nhật dùng kết quả của Google nên không cần làm thêm.
  - **Phase 2:** Naver Search Advisor, cho khách Hàn.
  - **Về sau:** Baidu. Kỳ vọng thấp với trang đặt ngoài Trung Quốc.
  - **Ngoài code, nên làm ngay, không cần chờ Phase nào:** chủ tiệm tạo hồ sơ Google Business Profile, vì đối thủ dẫn đầu nhờ lượt đánh giá trên Google Maps.
- **Trình duyệt:** Chrome, Safari, Edge, Firefox. Playwright test trên chromium, webkit và firefox.

#### 6.6.7 Đo lường và quảng cáo (Phase 2)

- GA4 và Google Ads. Một lượt chuyển đổi là một lần bấm nút chat hoặc nút gọi, vì web không nhận đặt xe.
- **Đề xuất của Claude về cookie:**
  - Dùng Google Consent Mode v2.
  - Khách ở EEA, Anh và Thụy Sĩ mặc định bị từ chối và thấy một banner nhỏ xin đồng ý. Khách ở nơi khác mặc định được đồng ý.
  - Banner nằm đè lên trang nên không gây CLS, và không che nút chat.
- Mã đo lường không được đẩy TBT vượt mốc của §4.1 (120 ms trên mobile). Người làm chọn cách tải và chứng minh bằng Lighthouse.
- Trang xem thử, A2 và địa chỉ tạm không gửi dữ liệu về GA4.

#### 6.6.8 Truy cập (accessibility)

- Đạt WCAG 2.2 AA, Lighthouse Accessibility 100 trên mobile.
- Kiểm tương phản cho cả 2 chế độ sáng/tối nhân 5 theme (mặc định và 4 dịp lễ).

### 6.7 A2: giao diện

- Dùng nguyên giao diện Vitrea, theo tài liệu trích xuất ở `D:\Document\1Khoahoc\4LapTrinh\AI-for-coding\my-pro\design-extract\vitrea`, sau khi bạn mua license.
- **Đề xuất của Claude** (đã trình bày ngày 2026-12-06, bạn không phản đối): đổi màu nhấn xanh lam của Vitrea sang đỏ cho khớp với A1. Vitrea có sẵn bản sáng và tối.
- Theme dịp lễ ở A2 chỉ đổi màu nhấn và thêm một chút trang trí ở thanh đầu trang.
- **Ưu tiên điện thoại 375 px**, vì nhân viên làm thủ tục bằng điện thoại.
- **Ngôn ngữ của A2** (đề xuất của Claude): tiếng Việt ở Phase 1, nhưng chuỗi vẫn đi qua i18n theo quy tắc của repo.
- **Font:** Vitrea dùng Urbanist. Người làm kiểm tra Urbanist có đủ dấu tiếng Việt không; nếu thiếu thì A2 dùng Google Sans Flex.

### 6.8 Bảo mật và dữ liệu cá nhân

- **Ảnh giấy tờ, hợp đồng và tình trạng xe** nằm ở bucket S3 riêng tư:
  - chặn mọi truy cập công khai, mã hóa phía S3;
  - chỉ mở được qua link ký có hạn vài phút, sau khi api đã kiểm quyền;
  - api ghi lại ai đã xem ảnh nào.
- **Ảnh xe, ảnh bài viết và model 3D** nằm ở bucket công khai. Web phục vụ qua `next/image`.
- **Tải ảnh** (đề xuất của Claude): nén trên điện thoại, cạnh dài khoảng 1600 px. Gửi bằng link ký để tải lên, rồi api ghi lại thông tin ảnh. Xóa GPS trong EXIF, giữ giờ chụp. Ước tính khoảng 1 GB ảnh mỗi năm.
- **Phân quyền ở api bằng CASL:**
  - người viết không chạm được dữ liệu khách, hợp đồng, ảnh giấy tờ hay tiền;
  - nhân viên không xem được doanh thu và báo cáo.
- **Đăng nhập:** dùng JWT của SC2, lưu token trong cookie httpOnly, giới hạn số lần thử bằng throttler. Người làm quyết định thêm chi tiết như khóa tài khoản và 2FA cho chủ tiệm.
- **Sự đồng ý của khách:** có điều khoản trong hợp đồng giấy (mục đích, thời hạn lưu) và trang chính sách bảo mật trên A1.
- **Thời hạn lưu ảnh giấy tờ:** chưa chốt (mục 9).

### 6.9 Thương hiệu tạm (Đã chốt)

- **Tên tạm:** "Red Ride". Tìm nhanh trên web chưa thấy tiệm nào ở Đà Nẵng dùng tên này; chưa tra cứu nhãn hiệu.
- **Logo tạm:** ô vuông đỏ bo góc có chữ "R" trắng, cạnh đó là chữ "Red Ride" viết bằng Google Sans Flex đậm. Vẽ bằng SVG; favicon là ô đỏ đó.
- **Địa chỉ tạm**, đặt theo tên dự án nên giữ nguyên khi đổi tên tiệm:
  - A1: `motorent.t2g.io.vn`
  - A2: `motorent-admin.t2g.io.vn`
  - A3: `motorent-api.t2g.io.vn`

  Bạn cần trỏ 3 tên này về VPS, trừ khi `t2g.io.vn` đã có bản ghi `*`.

- **Đổi tên sau này phải dễ:**
  - tên tiệm, tên ngắn, số điện thoại, địa chỉ sửa trong A2;
  - logo nằm ở một thư mục tài sản thương hiệu duy nhất;
  - tên miền đặt trong biến môi trường;
  - không có chỗ nào viết cứng tên tiệm.
- **Chốt tên, logo và tên miền chính thức là điều kiện ra mắt Phase 1b.** A2 dùng thật từ Phase 1a ở địa chỉ tạm được. Nếu chủ tiệm muốn mở A1 sớm hơn thì mở ở địa chỉ tạm; sau này chuyển hướng 301 và báo đổi địa chỉ với Google Search Console.

### 6.10 Các Phase (Đã chốt)

**Phase 1: Cho thuê không cần sổ tay**, phát hành làm 2 đợt (Đã chốt ngày 2026-12-11). Lý do tách: để chủ tiệm bỏ sổ tay sớm, không phải chờ tên miền, cuốn hợp đồng in hay điểm Lighthouse của A1.

**Phase 1a: A2 và A3 dùng thật**

- **A2 và A3:**
  - đăng nhập với 2 vai trò: chủ tiệm và nhân viên;
  - cơ sở và điểm giao nhận (ẩn khi chỉ có một);
  - dòng xe và xe: thông tin, giá ngày, tuần, tháng và giá giờ, ảnh, mua mới hay cũ;
  - khách hàng, đơn giữ xe;
  - hợp đồng nhập từ giấy, kèm ảnh bắt buộc; tiền cọc tách khỏi doanh thu; phí giao theo km; giảm giá, phụ thu và hoàn tiền kèm lý do;
  - phụ lục gia hạn, phụ lục đổi xe, trả xe;
  - lịch xe;
  - doanh thu theo ngày, tháng, năm, xuất CSV (chỉ chủ tiệm);
  - tra cứu nhân viên nào cho khách nào thuê xe nào, mỗi khách đã thuê mấy lần;
  - cảnh báo cho chủ tiệm, tiền cuối ngày, tra phạt nguội, nhật ký thao tác;
  - cài đặt tiệm, giá, phí.
- **A1** vẫn đóng: có mật khẩu và `noindex`.
- **Ngoài code:** mẫu hợp đồng giấy song ngữ Việt–Anh.
  - **Đề xuất của Claude:** mẫu phải xong trước khi làm màn hình nhập hợp đồng, vì A2 theo thứ tự các ô trên tờ giấy.
  - Cuốn in không chặn 1a: chưa có cuốn thì tiệm dùng hợp đồng giấy đang có. Cảnh báo "thiếu số hợp đồng" chạy từ khi có cuốn in số sẵn.
- **Điều kiện dùng thật** (Đã chốt):
  - đã có license Vitrea;
  - đã xác minh các quy định về lưu ảnh giấy tờ: sự đồng ý của khách, việc ảnh nằm ở S3 Singapore, thời hạn lưu (mục 9);
  - sao lưu và khôi phục đã chạy thử.
- **Hệ quả:** từ ngày đầu có ảnh giấy tờ thật, Production không còn là chỗ thử (mục 6.2).

**Phase 1b: A1 công khai**

- **A1 bản gọn:**
  - trang chủ dùng ảnh tĩnh;
  - danh sách xe kèm trạng thái thật, trang chi tiết dòng xe, bảng giá;
  - nút chat, 6 thứ tiếng, sáng/tối;
  - SEO cơ bản, chính sách bảo mật tối thiểu.
- **A2:** cài đặt kênh chat: số hoặc ID, bật/tắt từng kênh. App theo ngôn ngữ dùng bảng mặc định ở mục 6.6.4.
- **Ngoài code:** in cuốn hợp đồng sau khi luật sư rà mẫu; hồ sơ Google Business Profile (khuyến nghị).
- **Điều kiện ra mắt:**
  - đã chốt tên, logo và tên miền chính thức (Đã chốt);
  - các trang của A1 đạt mốc ở mục 4.1 (Đã chốt);
  - các điểm pháp lý còn lại ở mục 9 đã xác minh, nhất là câu chữ về bằng lái trên web (đề xuất của Claude).

**Phase 2: Trang web đầy đủ và CMS**

- **A1:**
  - trang chủ 3D theo storyboard;
  - điểm đi chơi, bản đồ giao xe 2 km, bằng lái, đánh giá Google, hỏi đáp, điều khoản 6 thứ tiếng, cẩm nang;
  - theme dịp lễ;
  - GA4, Google Ads, banner cookie;
  - Naver Search Advisor.
- **A2:**
  - CMS (6 tab, xem thử, đăng, phiên bản, nhãn bản dịch đã cũ);
  - vai trò người viết và agent viết bài;
  - cài đặt theme dịp lễ, và đổi app chat theo từng ngôn ngữ.

**Phase 3: Chăm sóc xe**

- **Sổ xe:**
  - số km, nhắc thay nhớt khi tới hạn;
  - đã sửa gì, đã thay linh kiện nào, đang hỏng gì;
  - chi phí bảo dưỡng, hạn bảo hành.
- Doanh thu cộng dồn và lãi của từng xe (doanh thu trừ chi phí).
- Báo cáo theo nhân viên và theo khách.

**Về sau, khi cần:** thêm cơ sở hoặc điểm giao nhận (dữ liệu đã có từ Phase 1), thêm ngôn ngữ, SEO sâu hơn cho Naver, Baidu và Yahoo Nhật, cọc bằng thẻ.

### 6.11 Quy trình làm và theo dõi tiến độ (Đã chốt)

- **Không dùng** bộ công cụ ai-orchestrator, Jira hay các lệnh `/ao-*`.
- **Build bằng plugin superpowers:** tài liệu thiết kế này → kế hoạch cho từng Phase (`superpowers:writing-plans`) → code theo TDD → review trước khi merge.
- **Theo dõi bằng file trong repo:**

  ```
  docs/phases/README.md                   bảng tổng: Phase, trạng thái, ngày phát hành
  docs/phases/phase-1a/README.md          mục tiêu, phạm vi, điều kiện phát hành
  docs/phases/phase-1a/F1.03-hop-dong.md  mỗi tính năng: mô tả, mã màn hình,
                                          checklist (api, admin, web, test), trạng thái
  ```

- **Trạng thái** chỉ có 4 mức: Chưa làm, Đang làm, Xong, Đã phát hành.
- **Đề xuất của Claude:** mỗi đợt phát hành có một tag: 1a là `v1.0.0`, 1b là `v1.1.0`, Phase 2 là `v2.0.0`, Phase 3 là `v3.0.0`.

### 6.12 Công cụ hỗ trợ

- **MCP:** chrome-devtools và Playwright, đã có trong `.mcp.json`.
- **Skill dùng khi làm:**
  - `nextjs-seo`, `core-web-vitals`, `performance`, `accessibility`;
  - các skill `emil:*` cho chuyển động;
  - `web-design-system-extractor` để học hiệu ứng từ repo iPhone và MacBook;
  - các skill `nestjs-*`, `prisma-client-api`, `vercel-react-best-practices`.
- **Agent viết bài:** mục 6.5.
- **Lighthouse CI** trong GitHub Actions.
- Thêm `.superpowers/` vào `.gitignore` khi tạo repo.

## 7. Phần để người làm quyết

Người làm tự chọn các mục dưới đây, nhưng phải giữ ràng buộc đi kèm:

- **Thư viện trình soạn thảo theo khối** của CMS: phải xuất ra dữ liệu có cấu trúc (không phải HTML tự do) để web render được bằng component của mình.
- **Nguồn tỷ giá; cách lấy đánh giá Google; dịch vụ tính quãng đường:** phải có chi phí gần bằng 0 ở quy mô này và tuân điều khoản của nhà cung cấp.
- **Tham số của ảnh sống và ngưỡng nhận diện máy yếu** (thiết kế 26/12): phải đạt các mốc ở mục 4.1.
- **Cách tải mã GA4 và Ads:** TBT trong mốc của §4.1 (≤ 120 ms trên mobile).
- **MinIO hay LocalStack** ở máy của bạn.
- **Tên bảng, tên route, cấu trúc thư mục bên trong từng app:** theo quy tắc ở mục 4.3.
- **Câu chữ trạng thái xe ở 6 thứ tiếng:** theo quy tắc ở mục 6.4.

## 8. Các quyết định Claude tự đưa ra, bạn kiểm tra giúp khi đọc

1. Tách **dòng xe** khỏi **từng chiếc xe**; A1 hiện trạng thái theo dòng xe.
2. Đơn giữ quá giờ nhận thì chỉ đánh dấu, không tự hủy.
3. Cách tính ngày (24 giờ), trả trễ (dưới 1 giờ thì miễn, sau đó tính theo giờ, mỗi ngày không quá giá 1 ngày), và tính lại theo mốc khi gia hạn.
4. Quãng đường giao xe tính theo đường đi thực tế, nhân viên sửa tay được; tới lấy xe khi trả cũng tính phí theo cùng quy tắc.
5. Nút xin đánh giá Google qua WhatsApp khi trả xe.
6. A1 Phase 1b có thêm trang chính sách bảo mật tối thiểu.
7. Các tiêu đề kể chuyện của trang chủ nằm trong code, không nằm trong CMS.
8. Dùng `AutoRental` trong JSON-LD; danh sách công cụ tìm kiếm theo từng Phase.
9. Consent Mode v2: chỉ khách ở EEA, Anh và Thụy Sĩ thấy banner.
10. Giá quy đổi theo ngôn ngữ của trang.
11. A2 dùng màu nhấn đỏ, tiếng Việt ở Phase 1.
12. Triển khai, sao lưu 30 ngày và smoke test như mục 6.2; migration tương thích ngược.
13. Mốc Lighthouse áp dụng cho mọi loại trang công khai và chặn merge khi trượt.
14. Điều kiện ra mắt 1b có thêm phần pháp lý còn lại, nhất là câu chữ về bằng lái.
15. `packages/contracts` dùng chung schema zod.
16. Mạng yếu: lưu thông tin hợp đồng trước, ảnh gửi sau với trạng thái "thiếu ảnh", báo chủ tiệm sau 2 giờ.
17. Mỗi hợp đồng một xe; nút "Thêm xe cho cùng khách"; phụ lục đổi xe.
18. Nhân viên đếm tiền mặt cuối ngày, chủ tiệm xác nhận khi nhận.
19. Không làm hóa đơn hay khai thuế; doanh thu xuất được ra CSV.
20. Trần giá: tổng tiền không vượt giá của mốc kế tiếp, để thuê 20 ngày không đắt hơn thuê 30 ngày. Mốc chọn theo số ngày tròn; tổng làm tròn tới 1.000 đ.
21. Số trên giấy cao hơn giá niêm yết thì ghi "phụ thu"; hoàn cọc đã chuyển khoản bằng tiền mặt ở quầy hoặc nhờ chủ tiệm chuyển lại; ghi chú loại và số ngoại tệ.
22. Chi tiết của việc tách 1a/1b:
    - xóa dữ liệu giả trước 1a;
    - từ 1a, A2 và A3 bỏ basic auth, web vẫn đóng;
    - Staging tạm không chạm dữ liệu thật;
    - mẫu hợp đồng xong trước màn hình nhập hợp đồng, cuốn in không chặn 1a;
    - cài đặt kênh chat chuyển sang 1b.

## 9. Còn mở và phải kiểm tra trước khi ra mắt

Nhờ luật sư cho phần pháp lý nếu được.

- **Trước Phase 1a:**
  - quy định về lưu ảnh giấy tờ: cách xin sự đồng ý của khách, và chuyển dữ liệu cá nhân ra nước ngoài (ảnh lưu ở S3 Singapore);
  - thời hạn lưu ảnh giấy tờ sau khi hợp đồng kết thúc, và cách xóa;
  - dữ liệu thật của tiệm, chủ tiệm nhập vào A2: giá ngày, tuần, tháng, giờ; mức cọc; bảng phí; giờ mở cửa; địa chỉ.
- **Trước Phase 1b:**
  - mức phạt khi giao xe cho người không đủ điều kiện lái;
  - quy định xử phạt việc nhận cầm cố hộ chiếu;
  - rà mẫu hợp đồng song ngữ, trước khi in cuốn;
  - câu chữ về bằng lái trên web;
  - số và ID các kênh chat.
- **Trước Phase 2:** nguồn model 3D của VinFast Evo. Đã chốt ngày 26/12/2026: trang chủ dùng ảnh sống từ ảnh thật; model 3D để kế hoạch 5c.

## 10. Tham chiếu

- **Ý tưởng và yêu cầu:** `misc/brainstorm-prompt-1-organized.md`, `misc/customer-requirements-1.md`, `misc/ac/`, `misc/inspiration-designs/` (bị thay bởi quyết định màu đỏ trắng).
- **Template:**
  - SC1: `D:\Document\1Khoahoc\4LapTrinh\nextjs\00-tungph7-codebase1-ui-nextjs16`
  - SC2: `D:\Document\1Khoahoc\4LapTrinh\nestjs\00-tungph7-codebase1-api-nestjs`
- **private-car-v1** (`../private-car-v1/docs/adr/`), chỉ chép cách làm, không chép quy trình hay công cụ:
  - ADR-0002: render và cache của web;
  - ADR-0003: token CSS và theme;
  - ADR-0004: đường dẫn và ngôn ngữ;
  - ADR-0005: bảng bản dịch;
  - `docs/design-system/web.md`: chồng font theo `:lang()`.
- **Vitrea:** `D:\Document\1Khoahoc\4LapTrinh\AI-for-coding\my-pro\design-extract\vitrea`
- **Học chuyển động:**
  - `D:\Document\1Khoahoc\4LapTrinh\AI-for-coding\my-pro\iphone`
  - `D:\Document\1Khoahoc\4LapTrinh\AI-for-coding\my-pro\gsap_macbook_landing`
- **Bản mẫu:**
  - `2026-12-11-motorent-mockups/01-huong-giao-dien.html`: 3 hướng, đã chọn B;
  - `02-font-google-sans-flex.html`;
  - `03-trang-chu-storyboard.html`: 9 khung. Khung 1–9 trong bản mẫu còn thanh chat ở đáy; thanh này đã được thay bằng nút chat nổi;
  - `04-nut-chat.html`;
  - `05-che-do-toi-theme-le.html`.
- **Ba xe:**
  - VinFast Evo: xe điện đổi pin, 70 km/h, 2.450 W, cốp 12 L;
  - Honda Lead 2015: tay ga 124,9 cc, cốp khoảng 37 L, cần đo lại trên xe thật;
  - Yamaha Sirius: xe số khoảng 110 cc.
