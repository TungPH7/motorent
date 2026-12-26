# Trang chủ sống (kế hoạch 5): thiết kế

Ngày 26/12/2026. Tài liệu này thay phần "xe 3D" ở §6.6.3 của thiết kế tổng `2026-12-11-motorent-design.md`. Các mục còn lại của §6.6 vẫn giữ.

**Ai đã quyết gì:**

- Anh (người dùng) đã chọn hướng "kết hợp" ngày 26/12: làm ảnh sống cho mọi xe trước, rồi thêm model 3D Evo nếu bản làm thử miễn phí đạt.
- Claude duyệt tài liệu này theo ủy quyền MVP anh giao ngày 24/12.

## 1. Mục đích

Ba mục đích, theo lời anh:

- Khách mở trang là thấy đúng chiếc xe mình muốn thuê, có logo hãng. Thương hiệu xe quyết định doanh số: khách tìm Honda, Yamaha hay VinFast. Xe trông không đúng thì khách bỏ đi.
- Trang "có sự sống": có chuyển động khi vừa vào trang, khi rê chuột, khi chạm hay nghiêng điện thoại, và khi cuộn.
- Trang phải độc đáo nhưng không chậm. Phần lớn khách là du khách dùng điện thoại, mạng không ổn định.

## 2. Mục tiêu, không làm, thất bại nếu

**Mục tiêu**

- Ảnh sống cho mọi dòng xe có ảnh, cả Honda, Yamaha và VinFast. Chủ tiệm tự tạo trong A2, không cần lập trình viên.
- Trang chủ đủ storyboard 9 khung (§6.6.3), lấy nội dung từ dữ liệu đã có: dòng xe, giá, bài CMS, đánh giá Google.
- Hiệu ứng khi vào trang, khi dùng chuột, khi kéo ngón tay, khi nghiêng máy (Android) và khi cuộn.

**Không làm trong kế hoạch này**

- Model 3D xoay 360°. Việc này là kế hoạch 5c, chỉ làm khi bản thử miễn phí đạt (mục 7).
- Điểm nhấn gắn vào từng bộ phận trên ảnh (pin, cốp, đèn).
- Con quay hồi chuyển trên iPhone, vì iPhone bắt hỏi quyền riêng. Trên iPhone, khách kéo ngón tay để nghiêng xe.
- Âm thanh, con trỏ chuột tùy biến.

**Thất bại nếu** (kể cả khi mọi thứ chạy đúng)

- Xe trông khác xe thật: méo, nhòe, mất logo, sai màu.
- Trang giật, máy nóng, tốn pin; khách phải chờ hiệu ứng xong mới đọc được nội dung, hoặc nội dung bị che.
- Mất điểm Google: LCP chậm hơn, hoặc trang bị xô lệch (CLS).

## 3. Ràng buộc

- **Mốc Lighthouse §4.1 giữ cho mọi trang.** Trang chủ được nới nếu đo thấy cần: TBT tối đa 250 ms, điểm perf tối thiểu 0,90 (anh cho phép ngày 26/12). LCP và CLS không nới.
- **Công cụ miễn phí, giấy phép thoáng:**
  - Depth Anything V2 Small (Apache-2.0) để đoán độ sâu của ảnh;
  - BiRefNet lite (MIT) để tách xe khỏi nền;
  - `@huggingface/transformers` (Apache-2.0) để chạy hai model trên ngay trong trình duyệt ở A2.
- **Thư viện ở A1:** không dùng three.js hay GSAP cho ảnh sống và hiệu ứng cuộn. Thay vào đó là một module WebGL nhỏ và CSS scroll-driven animations.
- **Ảnh của hãng** (ví dụ ảnh Evo đỏ của VinFast) nằm trong A2/S3 như mọi ảnh xe. Không commit vào repo. Chỉ chủ tiệm tải ảnh lên.
- **Quy tắc trong CLAUDE.md:**
  - đa ngôn ngữ 6 thứ tiếng;
  - token CSS;
  - tách file `*.tsx`, `use-*.ts`, `*.module.css`;
  - không dùng barrel file;
  - có test.
- **Khi khách bật giảm chuyển động, bật tiết kiệm dữ liệu, máy không có WebGL hoặc máy yếu:** chỉ hiện ảnh tĩnh, nội dung vẫn đầy đủ.

## 4. Các cách đã xét

| Cách                                                     | Được                                                                          | Mất                                                                                 | Kết luận              |
| -------------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------- |
| A. Model 3D thật (AI dựng từ ảnh, dọn trong Blender)     | Xoay đủ 360°                                                                  | AI miễn phí chưa chắc dựng giống Evo; chỉ có Evo; thêm khoảng 0,6 MB; nhiều công cụ | Để sau, ở kế hoạch 5c |
| B. Ảnh sống: ảnh thật, cộng bản đồ độ sâu và vùng xe     | Giống xe thật 100%, logo còn nguyên; mọi dòng xe đều có; nhẹ; chủ tiệm tự làm | Chỉ nghiêng được khoảng ±10°, không xoay hẳn                                        | Làm trước             |
| C. Kết hợp: B cho mọi xe, thêm A cho Evo nếu bản thử đạt | Có cả hai                                                                     | —                                                                                   | **Anh chọn cách này** |

Ba cách bị loại:

- **Chuỗi ảnh xoay 360° hoặc video chạy theo cuộn:** phải có model 3D hoặc ảnh chụp mọi góc, mà file lại nặng.
- **Xe vẽ cách điệu:** không ra đúng hãng.
- **Đoán độ sâu ngay trên máy khách:** mỗi khách phải tải model khoảng 20 MB.

## 5. Thiết kế

### 5.1 Bản đồ sống: dữ liệu và API

**Bản đồ sống là gì:**

- Mỗi ảnh dòng xe (`ownerType` là `BIKE_MODEL`) có thể kèm một **bản đồ sống**.
- Đó là một file PNG cùng tỷ lệ với ảnh, cạnh dài tối đa 1024 px, gồm hai kênh:
  - kênh R là độ sâu: càng gần càng sáng;
  - kênh A là vùng xe: 255 là xe, 0 là nền, viền có độ mờ dần.
- File nằm ở bucket công khai, cạnh ảnh gốc.

**Dữ liệu:**

- Bảng `photos` thêm cột `depth_storage_key`. Cột để trống khi ảnh chưa có bản đồ sống.
- API công khai thêm `depthUrl` vào mỗi ảnh của dòng xe, `null` khi chưa có.
- Thêm luôn `width` và `height` (đã có trong bảng), để web giữ đúng khung ảnh.

**API mới: `PUT /photos/:id/depth`**

- Quyền: những vai trò hôm nay được thêm ảnh dòng xe trong A2.
- Chỉ nhận ảnh có `ownerType` là `BIKE_MODEL`.
- Kiểm tra file trước khi nhận:
  - đúng chữ ký PNG;
  - dung lượng tối đa 2 MB;
  - cạnh dài tối đa 1024 px;
  - tỷ lệ khung khớp với ảnh gốc, sai lệch tối đa 1%.
- Lỗi trả `code` ổn định, như mọi API khác.
- Gửi lại thì thay file cũ.
- Ảnh gốc bị ẩn thì bản đồ sống ẩn theo.

### 5.2 Bản đồ sống: tạo trong A2

**Trên thẻ mỗi ảnh dòng xe** có trạng thái "Chưa có ảnh sống" hoặc "Đã có ảnh sống", kèm nút **"Làm ảnh sống"** (hoặc "Làm lại").

**Khi bấm nút, mọi việc chạy trong trình duyệt của chủ tiệm:**

1. Đọc ảnh gốc qua API, để canvas đọc được điểm ảnh.
2. Chạy BiRefNet lite để lấy vùng xe, và Depth Anything V2 Small để lấy độ sâu.
3. Gộp thành một PNG, rồi gửi lên `PUT /photos/:id/depth`.

**Tải model:**

- Lần đầu, A2 tải khoảng 100 MB model từ Hugging Face. Trình duyệt lưu lại, nên các lần sau chạy ngay.
- Màn hình hiện tiến trình và cho phép hủy.
- Phần chạy WebAssembly của ONNX Runtime được đóng gói cùng A2.
- CSP của A2 thêm các tên miền của Hugging Face vào `connect-src`.

**Xem trước:** nút "Xem thử" hiện ảnh sống ngay trong A2, dùng cùng bộ vẽ với A1 (mục 5.3). Chủ tiệm thấy kết quả trước khi khách thấy.

**Gợi ý ảnh:** A2 gợi ý dùng ảnh chụp trong studio, nền trơn, góc chéo 3/4. Ảnh như vậy cho ảnh sống đẹp nhất.

### 5.3 Ảnh sống ở A1

**Bộ vẽ chung:**

- Package mới `packages/living-photo`, không phụ thuộc React, dùng cho cả A1 và A2.
- Gồm: shader WebGL, phần tính toán đầu vào, và phần kiểm tra máy có đủ khả năng không.

**Lúc tải trang:**

- Ảnh tĩnh vẫn như hôm nay (`next/image`), giữ nguyên khung nên CLS bằng 0.
- Chế độ tối: CSS `mask-image` dùng kênh A của bản đồ sống để bỏ nền trắng của ảnh. Dưới xe có quầng đỏ nhạt (§6.6.5).

**Sau khi trang vẽ xong:**

- Khi trình duyệt rảnh, hoặc khi khách tương tác lần đầu, trang tải động module ảnh sống. Ngân sách: tối đa khoảng 10 KB gzip.
- Module tạo một `<canvas>` đè đúng khung ảnh. Chỉ khi khung hình đầu tiên đã vẽ xong mới ẩn ảnh tĩnh.

**Hiệu ứng của shader:**

- Dịch điểm ảnh theo độ sâu nhân với hướng nghiêng, tức hiệu ứng parallax. Phần hở ở mép được lấp bằng nền.
- Một vệt sáng chạy trên thân xe theo con trỏ. Pháp tuyến bề mặt suy ra từ độ sâu.
- Bóng hoặc quầng dưới xe dịch ngược chiều nghiêng.

**Đầu vào:**

| Loại máy hoặc trạng thái   | Cách khách điều khiển                                          |
| -------------------------- | -------------------------------------------------------------- |
| Có chuột (`pointer: fine`) | Rê chuột                                                       |
| Màn hình cảm ứng           | Kéo ngang. Dùng `touch-action: pan-y`, nên không chặn cuộn dọc |
| Android                    | Nghiêng máy (`deviceorientation`)                              |
| Không có thao tác nào      | Xe "thở" chậm, biên độ nhỏ, chu kỳ khoảng 6 giây               |

Mọi đầu vào đi qua một lò xo làm mượt chuyển động.

**Tiết kiệm pin:** canvas dừng vẽ khi nằm ngoài màn hình (IntersectionObserver) hoặc khi tab bị ẩn.

**Giữ ảnh tĩnh, không tải module, khi:**

- khách bật giảm chuyển động;
- khách bật tiết kiệm dữ liệu (Save-Data);
- máy không có WebGL;
- máy yếu. Ngưỡng do người làm chọn, ví dụ `deviceMemory` ≤ 2.

Ảnh chưa có bản đồ sống thì cũng giữ ảnh tĩnh.

### 5.4 Trang chủ 9 khung

Các tiêu đề kể chuyện viết trong code, không nằm trong CMS (quyết định số 7 ở §8 của thiết kế tổng), dịch đủ 6 thứ tiếng.

| Khung              | Nội dung và nguồn                                                                                                                                                                                 | Chuyển động                                                                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Vừa mở trang    | H1 là LCP, nằm trong HTML của server. Đoạn dẫn. Chip thông số của xe đầu trang. Giá ngày kèm giá quy đổi. Trạng thái hôm nay. Nút xem xe. Ảnh sống của xe đầu trang (quy tắc `heroModel` hiện có) | Chip, giá và chấm trạng thái hiện lần lượt. **H1 không bị ẩn lúc đầu**, để giữ LCP. Giá đếm lên một lần. Chấm xanh "còn xe" nhịp như thở |
| 2. Xe điện         | 3 thông số của dòng xe điện đầu tiên: quãng đường, tốc độ tối đa, cốp. Lấy từ `rangeKm`, `topSpeedKmh`, `storageLiters`; thiếu số nào thì bỏ dòng đó                                              | Máy tính: ảnh sống ghim lại (`position: sticky`) và phóng to dần theo từng bước. Điện thoại: không ghim, các thẻ hiện lần lượt           |
| 3. Các xe của tiệm | Thẻ từng dòng xe kèm trạng thái (lưới xe hiện có)                                                                                                                                                 | Điện thoại: cuộn ngang, dừng đúng từng thẻ (scroll-snap). Máy tính: lưới; thẻ nghiêng nhẹ và có vệt sáng khi rê chuột                    |
| 4. Thuê thế nào    | 3 bước, và câu "Không giữ hộ chiếu của bạn" (viết trong code)                                                                                                                                     | Các bước hiện lần lượt khi cuộn tới                                                                                                      |
| 5. Đi đâu chơi     | 3 bài cẩm nang mới nhất (`getGuideEntries`), có ảnh bìa và link tới bài. Không có bài nào thì ẩn khung này                                                                                        | Khung ảnh mở dần (clip-path); ảnh trượt lệch tầng                                                                                        |
| 6. Giá và giao xe  | Bảng giá theo dòng xe, cùng nguồn với trang giá. Bản đồ 2 km (`DeliveryMap` hiện có, tải khi cuộn tới)                                                                                            | Theo bản đồ hiện có                                                                                                                      |
| 7. Bằng lái        | Cả 3 xe cần bằng A1. Khách nước ngoài cần IDP theo Công ước 1968, kèm bằng gốc. IDP theo Công ước 1949 không được công nhận (§3 của thiết kế tổng). Viết trong code                               | Không có hiệu ứng                                                                                                                        |
| 8. Đánh giá        | Điểm Google (`GoogleRating` hiện có)                                                                                                                                                              | Số sao đếm lên một lần                                                                                                                   |
| 9. Hỏi đáp         | Tối đa 5 câu đầu của bài hỏi đáp trong CMS (`faq-sections`), mở ngay tại chỗ (`details`), kèm link tới trang hỏi đáp. Chân trang giữ như hiện có                                                  | Câu trả lời mở tại chỗ                                                                                                                   |

**Hiệu ứng dùng chung:**

- **Hiệu ứng cuộn** dùng CSS `animation-timeline: view()`. Trình duyệt không hỗ trợ thì nội dung hiện sẵn, không cần JavaScript.
- **Thanh tiến độ:** một chiếc xe máy nhỏ, vẽ bằng SVG riêng, chạy dọc mép dưới màn hình theo độ cuộn (`animation-timeline: scroll()`). Trình duyệt không hỗ trợ thì ẩn thanh này.
- **Theme dịp lễ** (`ThemeDecor`, kế hoạch 4) giữ nguyên ở khung 1.
- **Chuyển trang** từ thẻ xe sang trang chi tiết, ảnh xe bay sang (React `ViewTransition`, đang là tính năng thử nghiệm của Next 16).
  - Việc này tùy chọn và làm cuối cùng.
  - Bỏ nếu không ổn định trong e2e.

### 5.5 Kiểm thử

- **Unit test:**
  - lò xo làm mượt và cách chuyển đầu vào thành hướng nghiêng;
  - phần kiểm tra máy có đủ khả năng không;
  - gộp độ sâu và vùng xe thành RGBA ở A2;
  - API kiểm file PNG;
  - từng khung của trang chủ: render đúng dữ liệu, và ẩn khung khi thiếu dữ liệu.
- **e2e A1:**
  - Có bản đồ sống: canvas xuất hiện, ảnh tĩnh ẩn đi, không có lỗi trong console, CLS bằng 0.
  - Bật giảm chuyển động: chỉ có ảnh tĩnh.
  - Fixture e2e có một bản đồ sống PNG thật, để Lighthouse đo đúng trường hợp nặng nhất.
- **e2e A2:**
  - Bộ tạo bản đồ được thay bằng hàm giả. CI không tải 100 MB model.
  - Kiểm luồng bấm nút, tải lên và cập nhật trạng thái.
- **Kiểm bằng mắt:** Claude tự kiểm trên Chrome thật (profile An) với ảnh Evo đỏ, ở cả hai chế độ sáng và tối, trên điện thoại và máy tính. Ảnh chụp màn hình gửi anh.

### 5.6 Nội dung ban đầu

- Sau khi phát hành, ảnh bìa của dòng Evo trên production nên là ảnh Evo Đỏ tươi chụp trong studio của VinFast (góc 3/4, nền trắng).
- Đăng nhập A2 cần mật khẩu của chủ tiệm. Claude không gõ mật khẩu: chủ tiệm (hoặc anh) đăng nhập A2 trong Chrome profile An, rồi Claude tải ảnh lên và bấm "Làm ảnh sống".

### 5.7 Các điểm chốt sau khi người kiểm đọc thiết kế (Claude quyết)

1. **Ảnh sống xuất hiện ở đâu:**
   - Ở khung 1 của trang chủ, và ở ảnh đầu của trang chi tiết dòng xe (`/[locale]/bikes/[slug]`). Nhờ vậy Honda và Yamaha cũng có ảnh sống.
   - Mỗi trang có tối đa **một** canvas WebGL. Khung 2 dùng lại canvas của khung 1.
   - Thẻ xe ở khung 3 và ở trang danh sách chỉ nghiêng và có vệt sáng bằng CSS, không dùng WebGL, không tải bản đồ sống.
   - Ở chế độ tối, ảnh chỉ được cắt nền ở những chỗ có ảnh sống.
   - Trang chi tiết giữ nguyên mốc §4.1.
2. **"Làm ảnh sống" chạy trên máy tính:**
   - Trên màn hình nhỏ hơn 64rem, A2 ẩn nút và ghi "Làm ảnh sống trên máy tính".
   - Nếu trình duyệt có WebGPU thì dùng WebGPU, không thì dùng WebAssembly.
   - Model được chọn theo chất lượng, không ép xuống bản nhỏ nhất.
3. **Ảnh bìa cẩm nang ở khung 5:** lấy ảnh đầu tiên trong thân bài (một thay đổi nhỏ ở API công khai, thuộc kế hoạch 5b). Bài không có ảnh thì hiện thẻ chữ, không có ảnh.
4. **Mốc Lighthouse của trang chủ:**
   - Điện thoại: được nới tới TBT 250 ms và perf 0,90.
   - Máy tính: được nới tới TBT 50 ms và perf 0,95. Anh cho phép nới ngày 26/12.
   - Cách tải module ảnh sống, cho mọi máy: khi khách tương tác lần đầu, hoặc 3 giây sau sự kiện `load` thì chờ trình duyệt rảnh, giống cách tải gtag.
   - LCP và CLS không nới.
5. **Câu chữ bằng lái ở khung 7:** dựng từ dữ liệu.
   - Liệt kê hạng bằng (A1, A) mà các dòng xe đang cho thuê cần, kèm tên xe.
   - Thêm các câu cố định về IDP theo Công ước 1968 và Công ước 1949.
   - Dòng xe có hạng `NONE` không được nhắc tên. Khung này **không bao giờ** viết "không cần bằng lái" (§3 của thiết kế tổng).

## 6. Phần để người làm quyết

- Toán học của shader, các tham số chuyển động, và ngưỡng nhận diện máy yếu, miễn đạt mục 3.
- Tên cột, tên route, cấu trúc package và thư mục.
- Câu chữ 6 thứ tiếng, theo cách làm ở §6.4. Các bản ko, zh, ja, fr là bản nháp, chờ người bản ngữ duyệt như trước.

## 7. Chia thành các kế hoạch

| Kế hoạch                  | Nội dung                                                                                                                          | Điều kiện để bắt đầu                                                                                                    |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **5a. Ảnh sống**          | Cột dữ liệu, API PNG, A2 tạo bản đồ sống, package `living-photo`, ảnh sống ở khung 1 và trang chi tiết của A1, chế độ tối cắt nền | Làm ngay                                                                                                                |
| **5b. Trang chủ 9 khung** | Khung 2–9, hiệu ứng cuộn và rê chuột, thanh tiến độ, tùy chọn chuyển trang; chỉnh mốc Lighthouse của trang chủ nếu đo thấy cần    | Sau khi 5a đã merge                                                                                                     |
| **5c. Evo 3D xoay 360°**  | Model từ AI miễn phí, nút "Xoay 360°" trên ảnh sống của Evo                                                                       | Chỉ khi bản thử đạt. Cần anh đăng nhập Hugging Face miễn phí trong Chrome profile An, vì tài khoản ẩn danh không đủ GPU |
