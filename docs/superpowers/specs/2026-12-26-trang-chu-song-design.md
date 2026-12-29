# Trang chủ sống (kế hoạch 5): thiết kế

Ngày 26/12/2026. Tài liệu này thay phần "xe 3D" ở §6.6.3 của thiết kế tổng `2026-12-11-motorent-design.md`. Các mục còn lại của §6.6 vẫn giữ.

**Ai đã quyết gì:**

- Anh (người dùng) đã chọn hướng "kết hợp" ngày 26/12: làm ảnh sống cho mọi xe trước, rồi thêm model 3D Evo nếu bản làm thử miễn phí đạt.
- Claude duyệt tài liệu này theo ủy quyền MVP anh giao ngày 24/12.
- **Cập nhật ngày 26/12, sau khi anh duyệt thiết kế vòng 5** trên canvas Claude Design: hero, section đảo, khung 4–9.
  - §5.4 và §5.7.1 được viết lại theo thiết kế đó.
  - §5.8 là phần bàn giao cho FE.
  - §7 chia lại kế hoạch: 5b hero và section đảo, 5c khung 4–9, 5d Evo 3D.
  - Kế hoạch 5a đã làm theo bản cũ (ảnh sống ở khung 1) và đã merge. Kế hoạch 5b chuyển ảnh sống của trang chủ từ hero xuống section đảo.

## 1. Mục đích

Ba mục đích, theo lời anh:

- Khách mở trang là thấy đúng chiếc xe mình muốn thuê, có logo hãng. Thương hiệu xe quyết định doanh số: khách tìm Honda, Yamaha hay VinFast. Xe trông không đúng thì khách bỏ đi.
- Trang "có sự sống": có chuyển động khi vừa vào trang, khi rê chuột, khi chạm hay nghiêng điện thoại, và khi cuộn.
- Trang phải độc đáo nhưng không chậm. Phần lớn khách là du khách dùng điện thoại, mạng không ổn định.

## 2. Mục tiêu, không làm, thất bại nếu

**Mục tiêu**

- Ảnh sống cho mọi dòng xe có ảnh, cả Honda, Yamaha và VinFast. Chủ tiệm tự tạo trong A2, không cần lập trình viên.
- Trang chủ đủ storyboard 9 khung (§6.6.3), lấy nội dung từ dữ liệu đã có: dòng xe, giá, bài CMS, đánh giá Google.
- Hiệu ứng khi vào trang, khi dùng chuột, khi kéo ngón tay, khi nghiêng máy và khi cuộn.

**Không làm trong kế hoạch này**

- Model 3D xoay 360°. Việc này là kế hoạch 5d, chỉ làm khi bản thử miễn phí đạt (mục 7).
- Điểm nhấn gắn vào từng bộ phận trên ảnh (pin, cốp, đèn).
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
| A. Model 3D thật (AI dựng từ ảnh, dọn trong Blender)     | Xoay đủ 360°                                                                  | AI miễn phí chưa chắc dựng giống Evo; chỉ có Evo; thêm khoảng 0,6 MB; nhiều công cụ | Để sau, ở kế hoạch 5d |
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

| Loại máy hoặc trạng thái   | Cách khách điều khiển                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Có chuột (`pointer: fine`) | Rê chuột                                                                                                            |
| Màn hình cảm ứng           | Kéo ngang. Dùng `touch-action: pan-y`, nên không chặn cuộn dọc                                                      |
| Android                    | Nghiêng máy (`deviceorientation`)                                                                                   |
| iPhone (iOS 13 trở lên)    | Nghiêng máy, sau khi khách chạm vào xe và cho phép (hỏi một lần mỗi lượt xem trang). Từ chối thì vẫn kéo ngang được |
| Không có thao tác nào      | Xe "thở" chậm, biên độ nhỏ, chu kỳ khoảng 6 giây                                                                    |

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

Bảng dưới đây theo thiết kế vòng 5 đã duyệt (§5.8). Mỗi khung là một đồ vật thật của chuyến đi: không dùng bộ icon, không dùng lưới thẻ, không đặt nhãn chữ hoa nhỏ trên tiêu đề, trừ hai chỗ thiết kế đã duyệt 28/12 vẽ rõ: hero ("DA NANG · MOTORBIKE RENTAL") và section đảo ("OUR BIKES TODAY").

| Khung             | Nội dung và nguồn                                                                                                                                                                                                                                                                                                                                                         | Chuyển động                                                                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Hero           | Sân khấu bo tròn, ảnh người lái xe do chủ tiệm tải lên trong A2: bản ngang cho máy tính, bản dọc cho điện thoại. H1 là LCP, nằm trong HTML của server. Đoạn dẫn. Thẻ giá ở góc trái dưới ("from {giá ngày thấp nhất} ₫ /day", kèm giá quy đổi). Trạng thái hôm nay. Nút xem xe. Nút chat chữ chạy vòng ở góc phải dưới. Chưa có ảnh thì dùng ảnh xe đầu trang như hôm nay | H1 không bị ẩn lúc đầu. Thẻ giá và chấm trạng thái hiện lần lượt; chữ quanh nút chat xoay chậm                                                     |
| 2–3. Section đảo  | "Three bikes, three corners of Da Nang." Danh sách dòng xe bên trái. Bên phải: mỗi xe đứng trên một đảo mây gắn với một góc Đà Nẵng. Ảnh đảo và địa danh do chủ tiệm chọn cho từng dòng xe trong A2. Xe là lớp ảnh sống, cắt nền theo mặt nạ ở cả hai chế độ                                                                                                              | Rê chuột hoặc nghiêng máy thì xe chuyển động (ảnh sống). Chọn xe khác thì đảo cũ rơi xuống, đảo mới bay lên. Không làm gì thì đảo bồng bềnh vài px |
| 4. Thuê thế nào   | Con đường chạy ngang trang; mỗi bước là một cột cây số đỏ trắng. Đồ vật của từng bước: đoạn chat đặt xe, tờ hợp đồng có con dấu đỏ "We never keep your passport", chiếc Evo kèm thẻ giấy "Hotel lobby 9:00", chìa khóa có thẻ đỏ. Viết trong code                                                                                                                         | Đường tự vẽ theo độ cuộn; cột cây số mọc lên lần lượt; con dấu "đóng" xuống; chiếc xe chạy dọc đường                                               |
| 5. Đi đâu chơi    | 3 bài cẩm nang mới nhất (`getGuideEntries`), mỗi bài là một tấm bưu thiếp: ảnh bìa (mặt trước và con tem), tiêu đề, mô tả trên dòng kẻ, ngày đăng trong dấu bưu điện "DA NANG". Không có bài nào thì ẩn khung này                                                                                                                                                         | Khung ảnh mở dần (clip-path); bưu thiếp nhấc lên khi rê chuột                                                                                      |
| 6. Giá và giao xe | Bảng giá in như hóa đơn nhiệt của tiệm, cùng nguồn với trang giá, kèm phí giao (miễn phí trong quãng đường cài đặt, mỗi km thêm theo cài đặt) và quy tắc trả trễ. Google Maps nhúng (tải khi cuộn tới) trong khung giấy gấp nếp, kèm câu giao miễn phí trong bao nhiêu km; bỏ vòng tròn (đổi ngày 28/12/2026)                                                             | Hóa đơn "in" ra từ trên xuống                                                                                                                      |
| 7. Bằng lái       | Cuốn IDP 1968 kẹp bằng lái (ô hạng bằng khoanh đỏ), đóng dấu xanh "Accepted in Vietnam". Cuốn IDP 1949 đóng dấu đỏ "Not accepted in Vietnam". Câu chữ dựng từ dữ liệu theo §5.7.5                                                                                                                                                                                         | Hai con dấu "đóng" xuống lần lượt                                                                                                                  |
| 8. Đánh giá       | Điểm Google (`GoogleRating` hiện có) là decal tròn dán trên cửa kính tiệm, dưới mái hiên sọc đỏ trắng; qua kính thấy mờ một chiếc xe của tiệm; biển "OPEN · MỞ CỬA". Không có điểm thì ẩn khung này                                                                                                                                                                       | Số điểm đếm lên một lần, sao tô dần                                                                                                                |
| 9. Hỏi đáp        | Tối đa 5 câu đầu của bài hỏi đáp trong CMS (`faq-sections`), mỗi câu là một cuống vé, mở ngay tại chỗ (`details`), kèm link tới trang hỏi đáp. Chân trang là thẻ tối bo góc theo bảng StoryC (28/12): tên tiệm, trang chính, nút chat, Privacy, ngôn ngữ                                                                                                                  | Câu trả lời mở tại chỗ                                                                                                                             |

**Hiệu ứng dùng chung:**

- **Hiệu ứng cuộn** dùng CSS `animation-timeline: view()`. Trình duyệt không hỗ trợ thì nội dung hiện sẵn, không cần JavaScript.
- **Thanh tiến độ:** một con đường nhỏ có vạch giữa nằm dọc mép dưới màn hình, chiếc xe đỏ vẽ bằng SVG riêng chạy theo độ cuộn (`animation-timeline: scroll()`). Trình duyệt không hỗ trợ thì ẩn thanh này.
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

1. **Ảnh sống xuất hiện ở đâu** (sửa ngày 26/12 theo vòng 5):
   - Ở section đảo của trang chủ, và ở ảnh đầu của trang chi tiết dòng xe (`/[locale]/bikes/[slug]`). Hero không còn ảnh sống, vì hero là ảnh người lái xe.
   - Mỗi trang có tối đa **một** canvas WebGL. Section đảo dùng một canvas cho xe đang chọn; chọn xe khác thì canvas vẽ xe đó.
   - Trên đảo, xe luôn được cắt nền theo mặt nạ, ở cả hai chế độ, và canvas có nền trong suốt. Xe chưa có bản đồ sống thì đứng trên đảo trong một tấm ảnh viền trắng.
   - Ở chế độ tối, ảnh trên trang chi tiết chỉ được cắt nền ở những chỗ có ảnh sống.
   - Trang chi tiết giữ nguyên mốc §4.1.
2. **"Làm ảnh sống" chạy trên máy tính:**
   - Trên màn hình nhỏ hơn 64rem, A2 ẩn nút và ghi "Làm ảnh sống trên máy tính".
   - Nếu trình duyệt có WebGPU thì dùng WebGPU, không thì dùng WebAssembly.
   - Model được chọn theo chất lượng, không ép xuống bản nhỏ nhất.
3. **Ảnh bìa cẩm nang ở khung 5:** lấy ảnh đầu tiên trong thân bài (một thay đổi nhỏ ở API công khai, thuộc kế hoạch 5c). Bài không có ảnh thì hiện thẻ chữ, không có ảnh.
4. **Mốc Lighthouse của trang chủ:**
   - Điện thoại: được nới tới TBT 250 ms và perf 0,90.
   - Máy tính: được nới tới TBT 50 ms và perf 0,95. Anh cho phép nới ngày 26/12.
   - Cách tải module ảnh sống, cho mọi máy: khi khách tương tác lần đầu, hoặc 3 giây sau sự kiện `load` thì chờ trình duyệt rảnh, giống cách tải gtag.
   - LCP và CLS không nới.
5. **Câu chữ bằng lái ở khung 7:** dựng từ dữ liệu.
   - Liệt kê hạng bằng (A1, A) mà các dòng xe đang cho thuê cần, kèm tên xe.
   - Thêm các câu cố định về IDP theo Công ước 1968 và Công ước 1949.
   - Dòng xe có hạng `NONE` không được nhắc tên. Khung này **không bao giờ** viết "không cần bằng lái" (§3 của thiết kế tổng).

### 5.8 Bàn giao thiết kế vòng 5 (cho FE)

**Nguồn UI:** canvas Claude Design "Motorent trang chủ sống — Màn hình", https://claude.ai/artifact/AA9YfWziaAqvYsDiUmRJB1, bản `1798507658-506a`. Bản vẽ là gốc: đổi giao diện thì sửa bản vẽ trước, rồi web theo.

- Hero và section đảo: trang "Vòng 5 · Hero người lái + section đảo".
- Khung 4–9, chân trang, thanh tiến độ: trang "Vòng 5 · Khung 4–9 (bản nháp)", tên trang giữ từ lúc vẽ.
- Mỗi board có bản 1440 và 390, chế độ sáng và tối. Ghi chú đỏ là ý tưởng, ghi chú xanh là chuyển động.
- Số trên bản vẽ là số mẫu: giá, điểm Google, bài cẩm nang, câu hỏi.

**Ảnh do chủ tiệm tải lên trong A2** (không commit vào repo: ảnh hero có mặt người thật, ảnh đảo do AI tạo):

| Ảnh                   | Ở đâu trong A2                                  | Lưu thế nào                                         | Khi chưa có                                                  |
| --------------------- | ----------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------ |
| Hero ngang (máy tính) | Cài đặt → Trang chủ                             | Ảnh của tiệm, loại riêng, ảnh mới nhất được dùng    | Hero dùng ảnh xe đầu trang như hôm nay                       |
| Hero dọc (điện thoại) | Cài đặt → Trang chủ                             | Như trên                                            | Dùng bản ngang, cắt theo khung; không có cả hai thì như trên |
| Ảnh đảo của dòng xe   | Trang sửa dòng xe, cạnh phần Ảnh                | Ảnh của dòng xe, loại riêng, ảnh mới nhất được dùng | Xe đứng trên nền trời có mây vẽ bằng CSS                     |
| Địa danh của đảo      | Trang sửa dòng xe, chọn trong danh sách cố định | Cột enum của dòng xe; tên địa danh dịch trong code  | Không hiện dòng địa danh                                     |

**Thành phần mới ở A1** (tách `*.tsx`, `use-*.ts`, `*.module.css`):

- `HomeHero`: sân khấu bo tròn có hốc, ảnh `<picture>` hai nguồn (ngang, dọc) có `width` và `height`, thẻ giá, trạng thái, nút chính, nút chat vòng. Ảnh hero trang trí (`alt=""`), vì H1 đã nói nội dung.
- `RingChatButton`: chữ "CHAT ON {app} ·" chạy vòng quanh nút, mở ứng dụng chat đầu tiên của ngôn ngữ đó (cùng nguồn với dock chat). Từ 48rem trở lên, dock chat trên trang chủ chỉ hiện khi hero đã ra khỏi màn hình, để hai nút không chồng nhau. Trên điện thoại không có nút vòng: nút đầu tiên của dock (hình bong bóng, 56 px) hiện ngay từ đầu, các nút còn lại hiện khi hero đã ra khỏi màn hình (thiết kế đã duyệt 28/12).
- `IslandSection`: danh sách xe (máy tính), dải chọn xe (điện thoại), nút trước và sau kèm "01 / 03", sân khấu trời có mây, ảnh đảo, xe là `LivingPhoto` cắt nền.
- `LivingPhoto` thêm chế độ cắt nền: mặt nạ áp ở cả hai chế độ, nền canvas trong suốt, bóng đổ ngồi trên mặt đảo.
- Khung 4–9 (kế hoạch 5c): `RentSteps` (con đường, cột cây số, đoạn chat, hợp đồng, con dấu, chìa khóa), `GuidePostcards`, `PriceReceipt` và khung giấy cho `DeliveryMap`, `LicenceDesk`, `ShopDoorRating`, `FaqTickets`, `ScrollRoad`. Đồ vật vẽ bằng SVG và CSS riêng, không chép tài sản ngoài.

**Token mới** (thêm vào bộ token của A1, có giá trị sáng và tối):

- nền sân khấu hero, trời và mây của section đảo, bóng mặt đảo;
- giấy (hóa đơn, bưu thiếp, hợp đồng), mực con dấu đỏ và xanh, nếp gấp bản đồ, vạch đường, cột cây số;
- kính cửa, ánh đèn trong tiệm ban đêm, chữ neon.

**Chuyển động** (CSS scroll-driven; bật giảm chuyển động thì đứng yên, nội dung hiện đủ):

| Chỗ           | Chuyển động                                                         | Thời lượng gợi ý           |
| ------------- | ------------------------------------------------------------------- | -------------------------- |
| Hero          | Thẻ giá và chấm trạng thái hiện lần lượt; chữ quanh nút chat xoay   | 400 ms mỗi phần; vòng 20 s |
| Đảo           | Đảo cũ rơi xuống, đảo mới bay lên; bồng bềnh lên xuống 6 px khi yên | 600 ms; chu kỳ 6 s         |
| Khung 4       | Đường tự vẽ; cột cây số mọc; con dấu đóng; xe chạy theo đường       | Theo độ cuộn; dấu 180 ms   |
| Khung 5       | Ảnh bưu thiếp mở dần; nhấc lên khi rê chuột                         | Theo độ cuộn; 200 ms       |
| Khung 6       | Hóa đơn in ra; vòng bút đỏ tự vẽ                                    | Theo độ cuộn; 800 ms       |
| Khung 7       | Hai con dấu đóng lần lượt                                           | 180 ms, cách nhau 300 ms   |
| Khung 8       | Điểm đếm lên, sao tô dần; vệt phản chiếu lướt qua kính khi rê chuột | 900 ms                     |
| Khung 9       | Nút cuống vé xoay, câu trả lời trượt xuống                          | 200 ms                     |
| Thanh tiến độ | Xe chạy theo độ cuộn                                                | Theo độ cuộn               |

**Responsive:** mốc 390, 768 và 1440 như các trang khác.

- Hero dọc dưới 48rem.
- Danh sách xe ở section đảo thành dải chọn ngang dưới 48rem.
- Khung 4: con đường chạy dọc bên trái dưới 48rem.
- Khung 5: bưu thiếp vuốt ngang, dừng đúng từng tấm.

## 6. Phần để người làm quyết

- Toán học của shader, các tham số chuyển động, và ngưỡng nhận diện máy yếu, miễn đạt mục 3.
- Tên cột, tên route, cấu trúc package và thư mục.
- Câu chữ 6 thứ tiếng, theo cách làm ở §6.4. Các bản ko, zh, ja, fr là bản nháp, chờ người bản ngữ duyệt như trước.

## 7. Chia thành các kế hoạch

| Kế hoạch                    | Nội dung                                                                                                                                              | Điều kiện để bắt đầu                                                                                                    |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **5a. Ảnh sống**            | Cột dữ liệu, API PNG, A2 tạo bản đồ sống, package `living-photo`, ảnh sống ở khung 1 và trang chi tiết của A1, chế độ tối cắt nền                     | Đã merge ngày 26/12 (PR #17)                                                                                            |
| **5b. Hero và section đảo** | Ảnh hero và ảnh đảo tải lên trong A2, địa danh của đảo, API công khai; hero mới; section đảo với ảnh sống cắt nền; dock chat nhường chỗ nút chat vòng | Sau khi 5a đã merge                                                                                                     |
| **5c. Khung 4–9**           | Khung 4–9, ảnh bìa cẩm nang, thanh tiến độ, hiệu ứng cuộn, tùy chọn chuyển trang; chỉnh mốc Lighthouse của trang chủ nếu đo thấy cần                  | Sau khi 5b đã merge                                                                                                     |
| **5d. Evo 3D xoay 360°**    | Model từ AI miễn phí, nút "Xoay 360°" trên ảnh sống của Evo                                                                                           | Chỉ khi bản thử đạt. Cần anh đăng nhập Hugging Face miễn phí trong Chrome profile An, vì tài khoản ẩn danh không đủ GPU |
