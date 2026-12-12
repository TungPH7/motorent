# Phase 1a, kế hoạch 4/6: Hợp đồng và ảnh — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ngay lúc giao xe, nhân viên nhập hợp đồng giấy vào A2 trên điện thoại, theo đúng thứ tự các ô trên tờ giấy. A2 tính giá niêm yết, ghi giảm giá hoặc phụ thu kèm lý do, ghi tiền cọc tách khỏi khoản thu, rồi nhận các ảnh bắt buộc qua một hàng chờ chịu được mạng yếu. Hợp đồng chiếm lịch của xe và biến đơn giữ thành "đã thành hợp đồng". Chủ tiệm thêm được ảnh cho dòng xe.

**Architecture:**

- `packages/contracts` có thêm các quy tắc thuần: dòng điều chỉnh giá, tiền thuê kỳ đầu của hợp đồng dài, hạng bằng có đủ cho dòng xe không, và các loại ảnh còn thiếu.
- A3 có thêm 3 module:
  - `storage`: S3, gồm một bucket riêng tư và một bucket công khai.
  - `contracts`: hợp đồng, khoản thu, tiền cọc, dòng điều chỉnh.
  - `photos`: nhận ảnh qua api, cho xem bằng link ký có hạn.
- Hàm kiểm tra trùng lịch chuyển ra `common/schedule/`. Từ đây nó xét cả hợp đồng đang thuê; hợp đồng quá giờ trả mà chưa trả xe vẫn chiếm xe tới "bây giờ".
- A2 có thêm 2 phần:
  - `lib/photos`: nén ảnh, đọc giờ chụp, hàng chờ trong IndexedDB.
  - Feature `contracts`: form lập hợp đồng, trang hợp đồng, danh sách.
- Các mảnh form dùng chung với đơn giữ chuyển ra `components/rental/`.

**Tech Stack:** như các kế hoạch trước, thêm:

- **api:** `@aws-sdk/client-s3` và `@aws-sdk/s3-request-presigner`. Multer có sẵn trong `@nestjs/platform-express`.
- **admin:** `exifr` (đọc giờ chụp trong EXIF); `fake-indexeddb` (chỉ dùng cho test).
- **Docker:** image `adobe/s3mock:5.2.3`, đóng vai S3 ở máy và trong test.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md` (đã duyệt 2026-12-12). Kế hoạch trước: `2026-12-12-phase-1a-0{1,2,3}-*.md`.

## Vị trí trong Phase 1a

| #     | Kế hoạch                           | Kết quả dùng được                                                                                    |
| ----- | ---------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1     | Nền móng                           | Đăng nhập, tài khoản, nhật ký thao tác (phần ghi), triển khai, sao lưu                               |
| 2     | Xe, giá và cài đặt                 | Cơ sở, dòng xe, xe, 4 mức giá và hàm tính giá, bảng phí, phí giao, cài đặt tiệm                      |
| 3     | Khách, đơn giữ, lịch xe            | Khách, người lái, đơn giữ (cảnh báo trùng lịch, đánh dấu quá giờ), lịch xe, tính quãng đường giao xe |
| **4** | **Hợp đồng và ảnh** (tài liệu này) | Mẫu hợp đồng giấy, hợp đồng từ giấy, ảnh (S3), tiền cọc, khoản thu, giảm giá, phụ thu; ảnh dòng xe   |
| 5     | Gia hạn, đổi xe, trả xe            | Các phụ lục, biên bản trả xe, khấu trừ cọc, hoàn tiền, tới lấy xe                                    |
| 6     | Kiểm soát và hoàn thiện            | Hôm nay, doanh thu, tiền cuối ngày, cảnh báo, tra cứu, phạt nguội, xem nhật ký                       |

**Không có trong kế hoạch này** (để khỏi làm hai lần):

- **Kế hoạch 5:** gia hạn, đổi xe, trả xe, hoàn cọc, khấu trừ cọc, hoàn tiền thuê.
  - Hợp đồng ở đây chỉ có trạng thái `ACTIVE`. Trạng thái `RETURNED` thêm ở kế hoạch 5.
  - Không có thao tác sửa giờ trả hay đổi xe của hợp đồng.
- **Kế hoạch 6:**
  - Báo chủ tiệm khi hợp đồng thiếu ảnh sau 2 giờ, khi thiếu số hợp đồng, khi số km không khớp.
  - Danh sách giảm giá, phụ thu, hoàn tiền cho chủ tiệm; doanh thu.
  - Ở đây dữ liệu đã đủ cho các việc đó: ảnh có giờ server nhận, hợp đồng có `paperNumber` và `pickupOdometerKm`, mỗi dòng điều chỉnh có người lập.
- **Thời hạn lưu và cách xóa ảnh giấy tờ** (§9): còn mở, chờ luật sư. Ở đây ảnh không sửa và không xóa được, đúng §6.3.1.
- **A1 hiển thị ảnh dòng xe:** Phase 1b. Ở đây chủ tiệm tải ảnh lên bucket công khai và xem trong A2.

## Global Constraints

Mọi ràng buộc chung của các kế hoạch trước vẫn giữ nguyên:

- tiếng Việt cho tài liệu, code bằng tiếng Anh; i18n;
- TypeScript strict; không barrel; tách JSX, logic và style; CSS token;
- test cho mọi thay đổi; Conventional Commits;
- giờ lưu UTC, hiển thị theo `Asia/Ho_Chi_Minh`;
- mọi thay đổi ghi nhật ký trong cùng transaction;
- dữ liệu trong test và tài liệu là dữ liệu giả.

Thêm cho kế hoạch này, chép từ spec:

- **Hợp đồng** (§6.3.1):
  - số hợp đồng in sẵn trên cuốn giấy; cơ sở; nhân viên lập; khách; người lái; xe;
  - giờ nhận, giờ trả dự kiến;
  - giá niêm yết A2 tự tính, số tiền thật ghi trên giấy, và dòng giảm giá hoặc phụ thu kèm lý do;
  - phí giao xe kèm quãng đường;
  - tiền cọc: số tiền, tiền mặt hay chuyển khoản;
  - loại đảm bảo: hiện là "ảnh giấy tờ + tiền cọc";
  - đồ giao kèm: số mũ, áo mưa, bản sao đăng ký xe;
  - số km và mức xăng hoặc pin lúc giao;
  - cam kết tự chịu trách nhiệm khi người lái không có bằng hợp lệ;
  - ảnh.
- **Mỗi hợp đồng một xe** (§6.3.1): nhóm khách thuê 2–3 xe thì mỗi xe một tờ. A2 có nút "Thêm xe cho cùng khách" để chép sẵn khách và người lái sang hợp đồng mới.
- **Tiền ghi trên giấy** (§6.3.2): tờ hợp đồng giấy là bằng chứng. A2 hiện giá niêm yết tự tính; nhân viên nhập số tiền thật ghi trên giấy. Phần chênh thành một dòng "giảm giá", lý do là bắt buộc. Nếu số trên giấy cao hơn giá niêm yết thì là dòng "phụ thu", cũng có lý do.
- **Thu tiền** (§6.3.2):
  - Trả đủ tiền thuê lúc nhận xe.
  - Thuê từ 30 ngày thì trả trước từng kỳ 30 ngày, vào đầu mỗi kỳ.
  - Chuyển khoản vào tài khoản của chủ tiệm; nhân viên chỉ ghi là khách đã chuyển.
  - Khách trả ngoại tệ thì nhân viên quy đổi, ghi số VND, và ghi chú loại và số ngoại tệ đã nhận.
- **Khoản thu** (§6.3.1):
  - tiền thuê, phí giao (các loại khác ở kế hoạch 5);
  - mỗi khoản có ngày thu, hình thức (tiền mặt hay chuyển khoản) và nhân viên thu;
  - tiền cọc theo dõi riêng (thu, hoàn, khấu trừ) và không tính vào doanh thu.
- **Ảnh** (§6.3.1, §6.3.3, §6.8):
  - Mỗi ảnh có: loại ảnh; thuộc bản ghi nào; người chụp; giờ server nhận; giờ chụp trong EXIF nếu có; khóa trên S3.
  - Ảnh không sửa và không xóa được.
  - **Ảnh bắt buộc để hoàn tất hợp đồng:** các mặt hợp đồng, hộ chiếu hoặc CCCD, 4 góc xe và đồng hồ km. Ảnh bằng lái hoặc IDP chụp nếu khách có.
  - Nén trên điện thoại, cạnh dài khoảng 1600 px. Xóa GPS trong EXIF, giữ giờ chụp.
  - Ảnh giấy tờ, hợp đồng và tình trạng xe nằm ở bucket S3 riêng tư: chặn mọi truy cập công khai, mã hóa phía S3, chỉ mở được qua link ký có hạn vài phút sau khi api đã kiểm quyền, api ghi lại ai đã xem ảnh nào. Ảnh xe nằm ở bucket công khai.
- **Mạng yếu** (§6.3.3):
  - Phần thông tin được lưu lên server trước. Hợp đồng ở trạng thái "thiếu ảnh" cho tới khi mọi ảnh bắt buộc đã lên server.
  - Ảnh chờ trên điện thoại (IndexedDB) và tự gửi khi có mạng. A2 nhắc nhân viên giữ trang mở cho tới khi gửi xong, và gửi tiếp khi mở lại A2.
  - Xe chuyển sang đang cho thuê ngay khi thông tin được lưu, không chờ ảnh.
- **Lưu xong:** số km lúc giao cập nhật km của xe (§6.3.3).
- **Nhân viên sửa được chỗ nhập sai, nhưng mọi lần sửa đều được ghi lại** (§6.3.4).
- **Mẫu hợp đồng giấy song ngữ Việt–Anh phải xong trước màn hình nhập hợp đồng**, vì A2 theo thứ tự các ô trên tờ giấy. Khi hai bản ngữ khác nhau thì bản tiếng Việt có giá trị (§6.10, §6.3.3).
- **Ưu tiên điện thoại 375 px** (§6.7).

## Quyết định của kế hoạch này (đề xuất của Claude, spec không nói hoặc để người làm chọn)

- **Kho S3 ở máy: Adobe S3Mock** (`adobe/s3mock:5.2.3`, Apache-2.0), không dùng MinIO hay LocalStack.
  - Spec §7 để người làm chọn giữa MinIO và LocalStack, nhưng cả hai đều không còn dùng tự do được: MinIO bản cộng đồng ngừng phát hành image từ tháng 10/2025 và repo đã bị archive; LocalStack từ tháng 3/2026 bắt buộc auth token gắn với tài khoản, kể cả trong CI.
  - S3Mock chạy cả trong Testcontainers lẫn stack local. Bucket được tạo sẵn bằng biến `COM_ADOBE_TESTING_S3MOCK_STORE_INITIAL_BUCKETS`.
  - Production dùng S3 thật ở `ap-southeast-1`, gồm hai bucket; người dùng tạo theo runbook.
- **Ảnh lên server qua api, không dùng link ký để tải lên.**
  - Spec §6.8 ghi "gửi bằng link ký để tải lên", đánh dấu là đề xuất của Claude.
  - Gửi qua api thì: không cần CORS ở kho S3 nào; api kiểm loại file và ghi thông tin ảnh trong cùng một request (không có file mồ côi); hàng chờ chỉ cần một cách gửi.
  - Khoảng 1 GB mỗi năm, api chịu được.
  - Xem ảnh vẫn bằng link ký có hạn 5 phút, đúng §6.8. CSP của A2 thêm origin của S3 qua biến `PHOTO_ORIGINS` của Caddy.
- **Mỗi ảnh có `clientId`** (UUID, do điện thoại tạo). Gửi lại cùng `clientId` thì api trả ảnh đã có (200), không tạo bản thứ hai. Nhờ vậy hàng chờ gửi lại sau khi mất mạng giữa chừng không sinh ảnh trùng.
- **Nén ảnh trong trình duyệt:**
  - Dùng `createImageBitmap` với `imageOrientation: 'from-image'`, vẽ lên canvas có cạnh dài tối đa 1600 px, xuất JPEG chất lượng 0,82.
  - Vẽ lại lên canvas thì bỏ toàn bộ EXIF, nên GPS mất. Giờ chụp đọc bằng `exifr` trước khi nén rồi gửi kèm. Không có múi giờ trong EXIF thì coi là giờ Đà Nẵng.
  - Api chỉ nhận JPEG, nhận diện bằng 3 byte đầu `FF D8 FF`, tối đa 5 MB.
- **Ảnh bằng lái thuộc về người lái** (dùng lại ở các lần thuê sau). Các ảnh khác thuộc về hợp đồng. Ảnh dòng xe thuộc về dòng xe, nằm ở bucket công khai; chủ tiệm ẩn được ảnh dòng xe nhưng không xóa được.
- **Số hợp đồng giấy** bắt buộc và duy nhất theo `paperNumberKey`: chỉ giữ chữ và số, viết hoa (`"a 0123"` và `"A-0123"` là một). Cuốn in số sẵn chưa có thì nhân viên ghi số của tờ giấy đang dùng; cảnh báo "thiếu số" (kế hoạch 6) chỉ chạy khi có cuốn in.
- **Tiền trên giấy gồm hai số:** tiền thuê và phí giao. Mỗi số khác giá niêm yết sinh một dòng điều chỉnh (`RENT` hoặc `DELIVERY`, `DISCOUNT` hoặc `SURCHARGE`, số tiền dương). Hai dòng dùng chung một ô lý do, bắt buộc khi có dòng nào.
- **Tiền thu lúc giao xe:**
  - Phí giao trên giấy thu đủ.
  - Tiền thuê mặc định là `firstPeriodRentVnd`: cả số trên giấy nếu thuê tối đa 30 ngày; nếu dài hơn thì tỉ lệ 30 ngày trên tổng thời gian, làm tròn tới 1.000 đ. Nhân viên sửa được.
  - Các kỳ sau thu bằng nút "Thu tiền" trên trang hợp đồng.
- **Bằng lái hợp lệ:** thứ tự `NONE < A1 < A`. Bằng của người lái phải từ hạng của dòng xe trở lên (dòng xe `NONE` thì ai cũng lái được). Có người lái không đủ thì hợp đồng đánh dấu `unlicensedDriver` và bắt buộc tick ô cam kết.
- **Khách phải có giấy tờ** (loại và số) mới lập được hợp đồng. Form cho bổ sung ngay tại chỗ.
- **Trùng lịch khi lập hợp đồng** dùng cùng cơ chế cảnh báo và `acknowledgeConflicts` như đơn giữ. Dữ liệu trên máy có thể chậm hơn thực tế, ví dụ xe đã trả nhưng chưa nhập.
  - Hợp đồng `ACTIVE` chiếm xe trong khoảng `[pickupAt, max(returnAt, now))`.
  - Lập từ một đơn giữ thì bỏ qua chính đơn đó; đơn chuyển sang `CONVERTED` và nhận `contractId`.
- **Sửa hợp đồng** (`PATCH`) chỉ cho các ô nhập sai không làm đổi lịch hay tiền: số hợp đồng, người lái, đồ giao kèm, số km, mức xăng hoặc pin, ghi chú. Đổi giờ hay đổi xe là phụ lục (kế hoạch 5).
- **Mức xăng hoặc pin** lưu là phần trăm (0–100). Ô nhập là thanh trượt có các nấc 0, 25, 50, 75, 100, khớp với cách đánh dấu trên giấy.

## Review Focus

Những tình huống spec không nói rõ nhưng dễ gây khó chịu nhất cho người dùng thật. Mỗi dòng có test ở task được ghi kèm.

1. **Mạng rớt giữa chừng khi gửi ảnh** (sóng yếu ở bãi xe):
   - Gửi lại không sinh ảnh trùng.
   - Đóng tab rồi mở lại thì ảnh vẫn còn trong hàng chờ và tự gửi tiếp.
   - Hợp đồng đã lưu trước khi gửi ảnh.
   - Ảnh bị api từ chối (không phải JPEG) thì hiện lỗi cho nhân viên chụp lại, không gửi lại mãi.

   Test ở Task 4, Task 5, Task 8.

2. **Số hợp đồng gõ khác kiểu** ("a 0123" với "A-0123"): là cùng một số, trả 409 ở ô số hợp đồng, không có hai hợp đồng cùng số (Task 1, Task 3).
3. **Hợp đồng quá giờ trả mà chưa trả xe:** xe vẫn bận. Giữ xe hay lập hợp đồng mới có giờ chồng lên "bây giờ" thì bị cảnh báo; lịch hiện thanh đó với nhãn "Quá giờ trả" (Task 3, Task 7).
4. **Số trên giấy khác giá niêm yết:**
   - Thiếu lý do thì không lưu được, lỗi nằm ở ô lý do.
   - Số bằng nhau thì không có dòng điều chỉnh.
   - Thuê 45 ngày thì tiền thu lúc giao là kỳ 30 ngày đầu, không phải cả số.

   Test ở Task 1, Task 3, Task 6.

5. **Người lái không đủ bằng cho dòng xe** (bằng A1 với xe trên 125 cc, hoặc không có bằng): bắt buộc tick ô cam kết, hợp đồng được đánh dấu. Bằng A lái xe A1 là hợp lệ (Task 1, Task 3, Task 6).

---

## Cấu trúc file

```
docs/hop-dong/mau-hop-dong.md         bản nháp mẫu hợp đồng giấy song ngữ (chờ luật sư rà)
packages/contracts/src/
├── contracts.ts            hợp đồng, khoản thu, cọc, điều chỉnh, quy tắc (+ contracts.test.ts)
├── photos.ts               loại ảnh, ảnh bắt buộc, schema ảnh (+ photos.test.ts)
├── holds.ts, calendar.ts   thêm loại CONTRACT vào xung đột và lịch
└── audit.ts, errors.ts     thêm hành động, loại bản ghi, mã lỗi
apps/api/
├── prisma/schema.prisma, prisma/migrations/<ts>_contracts_photos/
├── src/common/schedule/    find-conflicts.ts (+ .spec.ts)  ← chuyển từ modules/holds
├── src/modules/storage/    storage.service.ts, storage.module.ts, s3.config.ts
├── src/modules/contracts/  contracts.controller.ts, contracts.service.ts, contracts.rules.ts (+ .spec.ts),
│                           payments.controller.ts, contracts.module.ts
├── src/modules/photos/     photos.controller.ts, photos.service.ts, photos.rules.ts (+ .spec.ts), photos.module.ts
└── test/                   contracts.e2e-spec.ts, photos.e2e-spec.ts, support/s3mock.ts, support/jpeg.ts
apps/admin/src/
├── lib/photos/             compress-photo.ts, read-taken-at.ts, photo-queue-store.ts, photo-queue.ts,
│                           use-photo-queue.ts, photos-api.ts (+ test)
├── components/rental/      customer-picker/, delivery-fields/, conflict-warning/, quote-panel/  ← chuyển từ features/holds
├── components/ui/          photo-button/, slider-field/
├── features/contracts/     api/, model/, components/{contracts-page, contract-form-page, contract-page,
│                           photo-checklist, payment-dialog, contract-correction-form}
├── features/fleet/         thêm bike-model-photos
└── e2e/contracts.spec.ts, e2e/fixtures/photo.jpg
infra/                      compose.local.yaml (s3mock), env.*.example, admin Caddy PHOTO_ORIGINS
docs/runbook/vps-setup.md   hai bucket S3, IAM, biến môi trường
docs/phases/phase-1a/       F1a.07-hop-dong.md, F1a.08-anh.md
```

---

### Task 1: Mẫu hợp đồng giấy, schema và quy tắc dùng chung

**Files:**

- Create: `docs/hop-dong/mau-hop-dong.md`, `packages/contracts/src/{contracts.ts, contracts.test.ts, photos.ts, photos.test.ts}`
- Modify: `packages/contracts/src/{holds.ts, calendar.ts, audit.ts, errors.ts}`

**Interfaces:**

- `docs/hop-dong/mau-hop-dong.md`: bản nháp song ngữ Việt–Anh, mỗi ô ghi cả hai thứ tiếng; chỗ cần điền để trống, không có dữ liệu thật.
  - **Mặt hợp đồng**, theo đúng thứ tự này (form A2 ở Task 6 theo thứ tự này):
    1. Số hợp đồng (in sẵn).
    2. Cơ sở.
    3. Bên thuê: họ tên, quốc tịch, số hộ chiếu hoặc CCCD, điện thoại hoặc WhatsApp, khách sạn ở Đà Nẵng, người liên hệ khẩn cấp.
    4. Người lái: họ tên, hạng bằng, số bằng, ngày cấp, hoặc "không có bằng".
    5. Xe: biển số, dòng xe, màu.
    6. Giờ nhận, giờ trả dự kiến.
    7. Giao xe: địa chỉ, quãng đường, phí giao.
    8. Tiền thuê, số đã thu, hình thức.
    9. Tiền cọc, hình thức; loại đảm bảo "ảnh giấy tờ + tiền cọc".
    10. Cam kết của người lái không có bằng hợp lệ.
    11. Chữ ký.
  - **Biên bản giao xe:** giờ giao, số km, mức xăng hoặc pin (ô 0, ¼, ½, ¾, đầy), đồ giao kèm (số mũ, số áo mưa, bản sao đăng ký), tình trạng xe, chữ ký.
  - **Biên bản trả xe:** khung trống cho kế hoạch 5.
  - **Phụ lục điều khoản**, ghi rõ là bản nháp chờ luật sư:
    - sử dụng xe; trả trễ (tính theo giờ, mỗi ngày không quá giá 1 ngày); hư hỏng, mất mát; phạt nguội;
    - ảnh giấy tờ: mục đích, lưu ở S3 Singapore, thời hạn lưu `[chờ luật sư]`;
    - bản tiếng Việt có giá trị khi hai bản ngữ khác nhau.
- `photos.ts`:
  - `PHOTO_KINDS = ['CONTRACT_PAGE', 'IDENTITY_DOCUMENT', 'VEHICLE_FRONT', 'VEHICLE_REAR', 'VEHICLE_LEFT', 'VEHICLE_RIGHT', 'ODOMETER', 'DRIVER_LICENSE', 'BIKE_MODEL']`;
  - `PHOTO_OWNER_TYPES = ['CONTRACT', 'DRIVER', 'BIKE_MODEL']`;
  - `REQUIRED_CONTRACT_PHOTO_KINDS`: 7 loại đầu;
  - `photoOwnerTypeOf(kind): PhotoOwnerType`: `DRIVER_LICENSE` thuộc `DRIVER`, `BIKE_MODEL` thuộc `BIKE_MODEL`, còn lại thuộc `CONTRACT`;
  - `missingPhotoKinds(present: readonly PhotoKind[]): PhotoKind[]`: giữ thứ tự của `REQUIRED_CONTRACT_PHOTO_KINDS`;
  - `PHOTO_MAX_BYTES = 5 * 1024 * 1024`, `PHOTO_LONG_EDGE_PX = 1600`, `PHOTO_VIEW_SECONDS = 300`;
  - `photoUploadFieldsSchema` (strictObject cho các trường văn bản của request multipart): `clientId` (uuid), `kind`, `ownerId` (entityId), `takenAt` (timestamp hoặc null; chuỗi rỗng là null);
  - `photoSchema`: `{ id, clientId, kind, ownerType, ownerId, takenAt, receivedAt, uploadedBy: { id, displayName }, hidden }`;
  - `photoViewSchema`: `{ url, expiresAt }`;
  - `photoListResponseSchema`: `{ data: Photo[] }`.
- `contracts.ts`:
  - `CONTRACT_STATUSES = ['ACTIVE']`;
  - `PAYMENT_METHODS = ['CASH', 'TRANSFER']`; `PAYMENT_CATEGORIES = ['RENT', 'DELIVERY']`;
  - `ADJUSTMENT_KINDS = ['DISCOUNT', 'SURCHARGE']`; `ADJUSTMENT_LINES = ['RENT', 'DELIVERY']`;
  - `GUARANTEE_TYPES = ['DOCUMENT_PHOTO_AND_DEPOSIT']`;
  - `paperNumberKey(n: string): string`;
  - `licenseCovers(held: LicenseClass, required: LicenseClass): boolean`;
  - `RENT_PERIOD_DAYS = 30`;
  - `firstPeriodRentVnd(rentVnd: number, durationMinutes: number): number`;
  - `priceAdjustments(listed: AmountPair, paper: AmountPair): PriceAdjustment[]`, với `AmountPair = { rentVnd: number; deliveryFeeVnd: number }` và `PriceAdjustment = { line, kind, amountVnd }`;
  - `contractIsOverdue(c: { status; returnAt }, now: Date): boolean`;
  - `foreignCashSchema` (strictObject hoặc null): `currency` (3 chữ in hoa), `amount` (số dương, tối đa 2 chữ số thập phân);
  - `createContractRequestSchema` (strictObject, dùng chung `checkTimes` của `holds.ts`, export hàm đó):
    - `holdId`;
    - `paperNumber` (trim, 1–20, phải có ít nhất 1 chữ hoặc số);
    - `customerId`; `driverIds` (1–3, không trùng); `vehicleId`; `pickupAt`; `returnAt`;
    - `delivery` (đổi tên `holdDeliveryInputSchema` thành `deliveryInputSchema`; giữ tên cũ làm alias);
    - `paperRentVnd`, `paperDeliveryFeeVnd` (số nguyên ≥ 0);
    - `adjustmentReason` (trim, 0–200);
    - `deposit: { amountVnd ≥ 0, method }`;
    - `payment: { rentVnd ≥ 0, method, foreignCash }`;
    - `itemsGiven: { helmets 0–4, raincoats 0–4, registrationCopy boolean }`;
    - `pickupOdometerKm` (0–999999); `fuelPercent` (0–100);
    - `unlicensedAcknowledged` (boolean); `note` (0–500); `acknowledgeConflicts`.
  - `updateContractRequestSchema` (strictObject): `paperNumber`, `driverIds`, `itemsGiven`, `pickupOdometerKm`, `fuelPercent`, `note`;
  - `recordPaymentRequestSchema`: `category` (`RENT`), `amountVnd > 0`, `method`, `foreignCash`, `note`;
  - `contractSchema`:
    - `id`, `paperNumber`, `status`;
    - `location: { id, name }`;
    - `customer: { id, fullName, phone, documentType, documentNumber }`;
    - `drivers: { id, fullName, licenseClass }[]`;
    - `vehicle: { id, plate, bikeModelId, bikeModelName, licenseClass }`;
    - `pickupAt`, `returnAt`; `delivery` (như đơn giữ);
    - `listedRentVnd`, `listedDeliveryFeeVnd`, `paperRentVnd`, `paperDeliveryFeeVnd`;
    - `adjustments: { line, kind, amountVnd, reason }[]`;
    - `deposit: { amountVnd, method }`;
    - `payments: { id, category, amountVnd, method, foreignCash, note, receivedAt, receivedBy }[]`;
    - `itemsGiven`, `pickupOdometerKm`, `fuelPercent`;
    - `unlicensedDriver`, `guarantee`, `holdId`, `note`;
    - `missingPhotoKinds`, `overdue`;
    - `createdBy`, `createdAt`, `updatedAt`;
  - `contractListQuerySchema`: `status` (mặc định `ACTIVE`), `customerId?`; `contractListResponseSchema`.
- `holds.ts`:
  - `scheduleConflictSchema` thêm `{ kind: 'CONTRACT', contractId, customerName, pickupAt, returnAt }`;
  - `holdSchema` thêm `contractId: string | null`.
- `calendar.ts`: `calendarEntrySchema` thêm `{ kind: 'CONTRACT', contractId, vehicleId, customerName, pickupAt, returnAt, overdue, missingPhotos }`.
- `audit.ts`:
  - hành động mới: `CONTRACT_CREATED`, `CONTRACT_UPDATED`, `HOLD_CONVERTED`, `PAYMENT_RECORDED`, `PHOTO_UPLOADED`, `PHOTO_VIEWED`, `PHOTO_HIDDEN`;
  - loại bản ghi mới: `Contract`, `Payment`, `Photo`.
- `errors.ts`: `CONFLICT_PAPER_NUMBER_TAKEN`, `CUSTOMER_DOCUMENT_REQUIRED`, `ADJUSTMENT_REASON_REQUIRED`, `UNLICENSED_NOT_ACKNOWLEDGED`, `PHOTO_INVALID`, `PHOTO_TOO_LARGE`.

- [ ] **Step 1: Viết bản nháp `mau-hop-dong.md`** theo thứ tự ở trên. Đầu file ghi:
  - đây là bản nháp chờ luật sư rà;
  - A2 nhập theo đúng thứ tự các ô.
- [ ] **Step 2: Viết test**
  - `contracts.test.ts`:

    ```ts
    expect(paperNumberKey('a 0123')).toBe(paperNumberKey('A-0123'));
    expect(licenseCovers('A', 'A1')).toBe(true);
    expect(licenseCovers('A1', 'A')).toBe(false);
    expect(licenseCovers('NONE', 'NONE')).toBe(true);
    expect(licenseCovers('NONE', 'A1')).toBe(false);
    expect(firstPeriodRentVnd(2_500_000, 30 * MINUTES_PER_DAY)).toBe(2_500_000);
    expect(firstPeriodRentVnd(3_750_000, 45 * MINUTES_PER_DAY)).toBe(2_500_000); // 30/45 of 3.75M
    expect(
      priceAdjustments(
        { rentVnd: 450_000, deliveryFeeVnd: 15_000 },
        { rentVnd: 400_000, deliveryFeeVnd: 15_000 },
      ),
    ).toEqual([{ line: 'RENT', kind: 'DISCOUNT', amountVnd: 50_000 }]);
    expect(
      priceAdjustments(
        { rentVnd: 450_000, deliveryFeeVnd: 0 },
        { rentVnd: 450_000, deliveryFeeVnd: 20_000 },
      ),
    ).toEqual([{ line: 'DELIVERY', kind: 'SURCHARGE', amountVnd: 20_000 }]);
    expect(
      priceAdjustments({ rentVnd: 1, deliveryFeeVnd: 0 }, { rentVnd: 1, deliveryFeeVnd: 0 }),
    ).toEqual([]);
    ```

    Thêm các trường hợp schema:
    - `driverIds` rỗng hoặc trùng thì có lỗi;
    - `fuelPercent: 101` có lỗi;
    - `foreignCash.amount: 10.123` có lỗi;
    - `paperNumber: ' - '` có lỗi.

  - `photos.test.ts`:
    - `missingPhotoKinds(['ODOMETER', 'CONTRACT_PAGE'])` trả 5 loại còn lại, đúng thứ tự;
    - `photoOwnerTypeOf('DRIVER_LICENSE') === 'DRIVER'`;
    - `photoUploadFieldsSchema` coi `takenAt: ''` là null.
- [ ] **Step 3: Chạy và thấy fail.** Run: `pnpm --filter @motorent/contracts test`. Expected: FAIL (thiếu module).
- [ ] **Step 4: Viết code** cho các interface trên; `CONTRACT_STATUSES` và các danh sách khác theo đúng giá trị ở trên.
- [ ] **Step 5: Chạy lint, typecheck, test, build của contracts.** Expected: PASS.
- [ ] **Step 6: Commit** — `feat(contracts): contracts, payments, deposits, adjustments and photo schemas; draft paper contract`

---

### Task 2: A3 — kho ảnh S3 và S3Mock

**Files:**

- Create:
  - `apps/api/src/modules/storage/{s3.config.ts, storage.service.ts, storage.module.ts, storage.service.spec.ts}`
  - `apps/api/test/support/s3mock.ts`, `apps/api/test/storage.e2e-spec.ts`
- Modify:
  - `apps/api/src/config/{env.validation.ts, app.config.ts}` và spec của chúng
  - `apps/api/package.json`, `infra/compose.local.yaml`, `infra/env.local.example`, `infra/env.production.example`, `apps/api/.env.example`
  - `docs/runbook/vps-setup.md`

**Interfaces:**

- Biến môi trường mới. `S3_ENDPOINT` để trống ở production; các biến còn lại bắt buộc.

  | Biến                    | Ý nghĩa                                                                     |
  | ----------------------- | --------------------------------------------------------------------------- |
  | `S3_REGION`             | mặc định `ap-southeast-1`                                                   |
  | `S3_ENDPOINT`           | api gọi S3 qua địa chỉ này; ở máy là `http://s3mock:9090`                   |
  | `S3_BROWSER_ENDPOINT`   | dùng để ký link xem ảnh mà trình duyệt mở được; trống thì lấy `S3_ENDPOINT` |
  | `S3_FORCE_PATH_STYLE`   | `true` ở máy                                                                |
  | `S3_PRIVATE_BUCKET`     | tên bucket riêng tư                                                         |
  | `S3_PUBLIC_BUCKET`      | tên bucket công khai                                                        |
  | `S3_PUBLIC_BASE_URL`    | địa chỉ công khai của ảnh dòng xe                                           |
  | `AWS_ACCESS_KEY_ID`     | khóa truy cập; ở máy là `test`                                              |
  | `AWS_SECRET_ACCESS_KEY` | khóa bí mật; ở máy là `test`                                                |

- `StorageService`:
  - `putPrivate(key: string, body: Buffer, contentType: string): Promise<void>`;
  - `putPublic(key: string, body: Buffer, contentType: string): Promise<void>`;
  - `privateViewUrl(key: string, expiresInSeconds: number): Promise<string>`: ký bằng một client riêng trỏ vào `S3_BROWSER_ENDPOINT`;
  - `publicUrl(key: string): string`;
  - `hasPrivate(key: string): Promise<boolean>` (chỉ dùng trong test và kiểm tra).
  - Mỗi lần `put` gửi `ServerSideEncryption: 'AES256'`.
- `test/support/s3mock.ts`:
  - `startS3Mock(): Promise<{ endpoint: string; stop(): Promise<void> }>`: dùng Testcontainers với image `adobe/s3mock:5.2.3`, tạo sẵn hai bucket `motorent-private-test` và `motorent-public-test`.
  - `s3Env(endpoint): Record<string, string>`: các biến `S3_*` cho app trong test.
- `compose.local.yaml`:
  - thêm service `s3mock` với `COM_ADOBE_TESTING_S3MOCK_STORE_INITIAL_BUCKETS=motorent-private,motorent-public`, `COM_ADOBE_TESTING_S3MOCK_STORE_RETAIN_FILES_ON_EXIT=true`, một volume, cổng `127.0.0.1:9090:9090`;
  - api phụ thuộc vào service này.
- CI không cần sửa: job e2e của stack dùng `compose.local.yaml` và `env.local.example`.

- [ ] **Step 1: Viết test**
  - `storage.service.spec.ts`:
    - `publicUrl('bike-models/m1/p1.jpg')` nối đúng `S3_PUBLIC_BASE_URL` (có hay không có `/` ở cuối đều ra một kết quả);
    - link xem ảnh bắt đầu bằng `S3_BROWSER_ENDPOINT` và có `X-Amz-Expires=300`.
  - `storage.e2e-spec.ts`, chạy với S3Mock:
    - `putPrivate` rồi `hasPrivate` trả true;
    - `fetch(privateViewUrl(key, 300))` trả đúng các byte đã gửi;
    - object có `ServerSideEncryption` khi đọc bằng `HeadObject`. S3Mock trả lại header này; nếu không trả thì bỏ assertion và ghi ruling.
  - Env spec: thiếu `S3_PRIVATE_BUCKET` thì app không khởi động.
- [ ] **Step 2: Chạy và thấy fail.** Run: `pnpm --filter @motorent/api test -- storage` và `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- storage`. Expected: FAIL.
- [ ] **Step 3: Viết `storage` module và cấu hình; thêm các biến vào cả ba file env example và compose local.** Runbook có thêm mục "13. Hai bucket S3 cho ảnh":
  - **bucket riêng tư:** Block Public Access bật cả 4 ô, mã hóa mặc định SSE-S3, không có CORS;
  - **bucket công khai:** policy `s3:GetObject` cho prefix `bike-models/`;
  - **IAM user cho api:** chỉ có `s3:PutObject`, `s3:GetObject` trên hai bucket;
  - **biến môi trường:** điền trong `ENV_FILE`; `PHOTO_ORIGINS` của admin là origin của hai bucket.
- [ ] **Step 4: Chạy lint, typecheck, test, build và e2e của api.** Expected: PASS. Các bộ e2e cũ vẫn chạy được: client S3 chỉ tạo kết nối khi được gọi, nên không cần S3Mock.
- [ ] **Step 5: Commit** — `feat(api): private and public S3 storage, S3Mock for the local stack and tests`

---

### Task 3: A3 — hợp đồng, khoản thu, cọc, điều chỉnh; hợp đồng trên lịch

**Files:**

- Create:
  - `apps/api/src/common/schedule/{find-conflicts.ts, find-conflicts.spec.ts}`
  - `apps/api/src/modules/contracts/{contracts.controller.ts, payments.controller.ts, contracts.service.ts, contracts.rules.ts, contracts.rules.spec.ts, contracts.module.ts}`
  - `apps/api/test/contracts.e2e-spec.ts`
- Modify:
  - `apps/api/prisma/schema.prisma` (+ migration `contracts_photos`)
  - `apps/api/src/modules/holds/{schedule.rules.ts, holds.service.ts}`
  - `apps/api/src/modules/customers/customers.service.ts`
  - `apps/api/src/modules/authz/{subjects.ts, casl-ability.factory.ts}`
  - `app.module.ts`, `test/support/seed-fleet.ts`

**Interfaces:**

- **Prisma:**
  - `Contract`:
    - `paperNumber`, `paperNumberKey` (unique), `status` (`ContractStatus`);
    - `locationId`, `customerId`, `vehicleId`, `holdId` (unique, nullable), `createdById`;
    - `pickupAt`, `returnAt`;
    - `deliveryAddress`, `deliveryDistanceMeters`, `deliveryRoutedDistanceMeters`, `deliveryEstimateId` (đều nullable);
    - `listedRentVnd`, `listedDeliveryFeeVnd`, `paperRentVnd`, `paperDeliveryFeeVnd`;
    - `adjustmentReason`;
    - `helmets`, `raincoats`, `registrationCopy`, `pickupOdometerKm`, `fuelPercent`;
    - `unlicensedDriver`, `guarantee`, `note`;
    - timestamps; index `[vehicleId, pickupAt]` và `[status, returnAt]`.
  - `ContractDriver` (khóa chính `[contractId, driverId]`).
  - `PriceAdjustment`: `contractId`, `line`, `kind`, `amountVnd`, `reason`, `createdById`, `createdAt`.
  - `Payment`: `contractId`, `category`, `amountVnd`, `method`, `foreignCurrency?`, `foreignAmount` (Decimal(12,2)?), `note`, `receivedById`, `receivedAt`.
  - `DepositMovement`: `contractId`, `kind` (`RECEIVED`; kế hoạch 5 thêm loại khác), `amountVnd`, `method`, `byId`, `at`.
  - `Hold.contractId` (unique, nullable).
  - `Photo` được tạo ở Task 4 nhưng nằm chung migration này: thêm cả bảng `Photo` để chỉ có một migration.
- `common/schedule/find-conflicts.ts`:
  - `findConflicts(tx, { vehicleId, pickupAt, returnAt, excludeHoldId, excludeContractId }, now: Date): Promise<ScheduleConflict[]>`.
  - Xét đơn giữ `HELD`; hợp đồng `ACTIVE` trong khoảng `[pickupAt, max(returnAt, now))`; và trạng thái bảo dưỡng.
  - Thứ tự kết quả: hợp đồng, đơn giữ (theo `pickupAt`), bảo dưỡng.
  - `holds` và `contracts` đều dùng hàm này; `schedule.rules.ts` của holds bỏ bản cũ.
- **`POST /contracts`** (`ContractsService.create`), trong một transaction, theo thứ tự:
  1. `lockVehicle` (xe phải đang dùng).
  2. Có `holdId` thì `lockHold`; đơn phải `HELD`, nếu không trả 409 `HOLD_CLOSED`.
  3. Khách phải có loại và số giấy tờ, nếu không trả 422 `CUSTOMER_DOCUMENT_REQUIRED` ở trường `customerId`.
  4. Mọi `driverIds` phải thuộc khách, nếu không trả 422 `VALIDATION_FAILED` ở trường `driverIds` (key `driverNotOfCustomer`).
  5. `findConflicts`. Có xung đột mà không có `acknowledgeConflicts` thì trả 409 `SCHEDULE_CONFLICT`.
  6. Tính giá niêm yết: `listedRentVnd` bằng `rentalPrice(dòng xe, holdDurationMinutes)`; `listedDeliveryFeeVnd` bằng `deliveryFee(settings.delivery, quãng đường đã kiểm bằng citedDistance)`.
  7. `priceAdjustments`. Có dòng nào mà `adjustmentReason` trống thì trả 422 `ADJUSTMENT_REASON_REQUIRED` ở trường `adjustmentReason`.
  8. Có người lái mà `licenseCovers` sai và `unlicensedAcknowledged` không true thì trả 422 `UNLICENSED_NOT_ACKNOWLEDGED`.
  9. `payment.rentVnd` không được lớn hơn `paperRentVnd`, nếu không trả 422 ở `payment.rentVnd` (key `paymentTooHigh`).
  10. Ghi:
      - hợp đồng, người lái, các dòng điều chỉnh;
      - các khoản thu: `DELIVERY` bằng `paperDeliveryFeeVnd` nếu lớn hơn 0; `RENT` bằng `payment.rentVnd` nếu lớn hơn 0;
      - `DepositMovement` `RECEIVED` nếu cọc lớn hơn 0;
      - đơn giữ chuyển `CONVERTED` cùng `contractId`, ghi `HOLD_CONVERTED`;
      - `vehicle.odometerKm = pickupOdometerKm`;
      - nhật ký `CONTRACT_CREATED`, `after` gồm cả các dòng điều chỉnh.
  - Trùng số hợp đồng (P2002) thì trả 409 `CONFLICT_PAPER_NUMBER_TAKEN` ở trường `paperNumber`.
- **Các endpoint khác:**
  - `GET /contracts`: `ACTIVE`, sắp theo `returnAt` tăng dần; lọc được theo `customerId`.
  - `GET /contracts/:id`.
  - `PATCH /contracts/:id`: chỉ các trường của `updateContractRequestSchema`; ghi `CONTRACT_UPDATED` với `before` và `after`; km mới cập nhật xe.
  - `POST /contracts/:id/payments`: ghi `PAYMENT_RECORDED`.
  - `POST /holds/check` và lưu đơn giữ báo cả xung đột `CONTRACT`.
  - `GET /calendar` trả thêm các mục `CONTRACT` của hợp đồng `ACTIVE`; `missingPhotos` đọc từ bảng `Photo`.
- `customerDetailSchema` thêm `rentalCount` (số hợp đồng của khách).
- **Quyền:** thêm `Contract`, `Payment`, `Photo` vào `AppSubject` và `STAFF_EDITABLE_SUBJECTS`.

- [ ] **Step 1: Viết test**
  - `find-conflicts.spec.ts`:
    - hợp đồng trả lúc 10:00 không trùng đơn nhận lúc 10:00;
    - hợp đồng quá giờ trả (trả hôm qua, `now` là hôm nay 12:00) trùng đơn nhận hôm nay 11:00–15:00;
    - `excludeContractId` bỏ qua chính hợp đồng đó.
  - `contracts.e2e-spec.ts`, dùng `seedFleet` (thêm một dòng xe `A` và một khách có giấy tờ):
    - **lập từ đơn giữ:**
      - 201;
      - đơn thành `CONVERTED` với đúng `contractId`;
      - có hai khoản thu `DELIVERY` 15.000 và `RENT` 450.000;
      - có cọc `RECEIVED` 2.000.000;
      - km của xe bằng `pickupOdometerKm`;
      - nhật ký có `CONTRACT_CREATED` và `HOLD_CONVERTED`.
    - **giấy khác niêm yết:** giấy ghi 400.000 mà không có lý do thì 422 ở `adjustmentReason`; có lý do thì 201, có một dòng `RENT DISCOUNT 50000` kèm lý do.
    - **thuê dài:** thuê 45 ngày thì `payment.rentVnd` mặc định ở A2 là kỳ đầu. Api nhận 2.500.000, và từ chối số lớn hơn `paperRentVnd`.
    - **bằng lái:** người lái bằng `A1` với dòng xe `A` mà không tick cam kết thì 422; tick thì 201 và `unlicensedDriver: true`. Bằng `A` với dòng xe `A1` thì không phải tick.
    - **giấy tờ:** khách chưa có giấy tờ thì 422 `CUSTOMER_DOCUMENT_REQUIRED`.
    - **số hợp đồng:** số "a 0123" rồi "A-0123" thì lần sau 409 ở `paperNumber`.
    - **trùng lịch:** hai hợp đồng chồng giờ trên một xe thì lần sau 409 `SCHEDULE_CONFLICT`; có `acknowledgeConflicts` thì 201. `POST /holds/check` báo `kind: 'CONTRACT'`.
    - **lịch:** `GET /calendar` có mục `CONTRACT` với `missingPhotos: true`.
    - **thu tiền và sửa:** `POST /contracts/:id/payments` thêm khoản `RENT`. `PATCH` số km thì nhật ký `CONTRACT_UPDATED` có `before` và `after`, km của xe đổi theo.
    - **quyền:** nhân viên làm được tất cả các việc trên. `rentalCount` của khách là 2.
- [ ] **Step 2: Chạy và thấy fail.** Run: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- contracts` và `pnpm --filter @motorent/api test -- find-conflicts`. Expected: FAIL.
- [ ] **Step 3: Tạo migration** bằng `pnpm db:migrate --name contracts_photos` trên DB dev. Chuyển `findConflicts` sang `common/schedule`, sửa holds cho dùng hàm mới, rồi viết module `contracts`.
- [ ] **Step 4: Chạy lint, typecheck, test, build và toàn bộ e2e của api.** Expected: PASS, kể cả các bộ của kế hoạch 3.
- [ ] **Step 5: Commit** — `feat(api): contracts from paper with listed price, adjustments, deposit and payments; contracts on the schedule`

---

### Task 4: A3 — ảnh

**Files:**

- Create:
  - `apps/api/src/modules/photos/{photos.controller.ts, photos.service.ts, photos.rules.ts, photos.rules.spec.ts, photos.module.ts}`
  - `apps/api/test/{photos.e2e-spec.ts, support/jpeg.ts}`
- Modify: `app.module.ts`, `contracts.service.ts` (đọc `missingPhotoKinds`), `setup-app.ts` (giới hạn body của multipart)

**Interfaces:**

- **`POST /photos`** (multipart, trường `file` cộng `photoUploadFieldsSchema`):
  - Kiểm file: lớn hơn 5 MB thì 413 `PHOTO_TOO_LARGE`; 3 byte đầu khác `FF D8 FF` thì 422 `PHOTO_INVALID` ở trường `file`.
  - Kiểm quyền: loại `BIKE_MODEL` chỉ chủ tiệm (403 với nhân viên); các loại khác thì nhân viên được.
  - Chủ ảnh (`ownerType` suy từ `kind`) phải tồn tại, nếu không trả 404.
  - Đã có ảnh cùng `clientId` thì trả 200 với ảnh đó và không ghi gì thêm.
  - Ghi: `put` lên S3 trước, rồi tạo dòng `Photo` và nhật ký `PHOTO_UPLOADED` trong transaction, trả 201. Khóa:
    - ảnh hợp đồng: `contracts/<ownerId>/<photoId>.jpg` (riêng tư);
    - ảnh bằng lái: `drivers/<ownerId>/<photoId>.jpg` (riêng tư);
    - ảnh dòng xe: `bike-models/<ownerId>/<photoId>.jpg` (công khai).
  - Giới hạn: throttle 60 lần mỗi phút.
- **`GET /photos?ownerType=&ownerId=`:** danh sách ảnh của một bản ghi, theo `receivedAt`. Ảnh dòng xe đã ẩn vẫn hiện cho chủ tiệm, kèm `hidden: true`.
- **`POST /photos/:id/view`:** trả `{ url, expiresAt }`. Ảnh riêng tư dùng link ký 300 giây; ảnh công khai dùng `publicUrl`. Ghi nhật ký `PHOTO_VIEWED` cho ảnh riêng tư. Dùng `POST` vì đây là một việc có ghi nhật ký.
- **`POST /photos/:id/hide`:** chỉ chủ tiệm, chỉ ảnh `BIKE_MODEL`; ghi `PHOTO_HIDDEN`. Ảnh loại khác thì 422.
- `contractSchema.missingPhotoKinds` tính từ các ảnh của hợp đồng.

- [ ] **Step 1: Viết test** `photos.e2e-spec.ts`, chạy với S3Mock. Dùng `jpegBytes()` từ `support/jpeg.ts`: một JPEG nhỏ hợp lệ do code tạo, không có dữ liệu cá nhân.
  - **ảnh hợp đồng:**
    - Nhân viên gửi `ODOMETER` thì 201, object có trên S3, `missingPhotoKinds` không còn `ODOMETER`, nhật ký có `PHOTO_UPLOADED`.
    - Gửi lại cùng `clientId` thì 200, vẫn chỉ có 1 dòng `Photo` (Review Focus 1).
  - **file sai:** file PNG thì 422 `PHOTO_INVALID`; 6 MB thì 413.
  - **ảnh bằng lái** gắn vào người lái thì 201.
  - **ảnh dòng xe:** nhân viên gửi thì 403. Chủ tiệm gửi thì 201; `view` trả `publicUrl`; `hide` xong danh sách trả `hidden: true`.
  - **xem ảnh:** `view` một ảnh hợp đồng trả link mà `fetch` đọc được, và ghi `PHOTO_VIEWED` với `actorId` của người xem.
  - **đủ 7 loại** thì `missingPhotoKinds: []`, và lịch trả `missingPhotos: false`.
- [ ] **Step 2: Chạy và thấy fail.** Expected: FAIL.
- [ ] **Step 3: Viết module `photos`.** Dùng `FileInterceptor('file', { limits: { fileSize: PHOTO_MAX_BYTES } })` với memory storage. Lỗi `LIMIT_FILE_SIZE` của multer đổi thành 413 `PHOTO_TOO_LARGE`.
- [ ] **Step 4: Chạy đủ 4 lệnh và e2e của api.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): photos uploaded through the api, idempotent per client id, viewed by signed links`

---

### Task 5: A2 — nén ảnh, giờ chụp, hàng chờ gửi ảnh

**Files:**

- Create:
  - `apps/admin/src/lib/photos/{compress-photo.ts, read-taken-at.ts, photo-queue-store.ts, photo-queue.ts, use-photo-queue.ts, photos-api.ts}` và các file test tương ứng
  - `apps/admin/src/components/ui/photo-button/{photo-button.tsx, use-photo-button.ts, photo-button.module.css, photo-button.test.tsx}`
  - `apps/admin/src/testing/build-exif-jpeg.ts`
- Modify: `apps/admin/src/lib/http/api-client.ts` (+ test), `apps/admin/package.json`, `vitest.setup.ts`

**Interfaces:**

- `apiFetch` nhận được `body` là `FormData`: không đặt `Content-Type`, không `JSON.stringify`.
- `compressPhoto(file: Blob, decode = createImageBitmap): Promise<Blob>`: trả JPEG có cạnh dài tối đa `PHOTO_LONG_EDGE_PX`, chất lượng `PHOTO_JPEG_QUALITY = 0.82` (hằng trong `config/app-config.ts`). Ảnh nhỏ hơn thì giữ kích thước nhưng vẫn vẽ lại, để bỏ EXIF.
- `readTakenAt(file: Blob): Promise<string | null>`: đọc `DateTimeOriginal` và `OffsetTimeOriginal` bằng `exifr`. Không có offset thì coi là giờ tiệm (`fromShopInput`). Lỗi hay không có EXIF thì trả null.
- `photo-queue-store.ts`: IndexedDB `motorent-admin`, store `photo-uploads`, khóa `clientId`.
  - Kiểu `QueuedPhoto = { clientId, kind, ownerId, blob, takenAt, queuedAt, attempts, failure: { code: string } | null }`.
  - Các hàm: `put`, `remove`, `all(): Promise<QueuedPhoto[]>`.
- `photo-queue.ts`:
  - `enqueuePhoto(item)`;
  - `flushPhotoQueue(send: (p: QueuedPhoto) => Promise<void>, now?)`: gửi lần lượt, bỏ qua mục có `failure`;
    - thành công: xóa khỏi hàng chờ;
    - lỗi mạng, 408, 429, 5xx: tăng `attempts`, giữ trong hàng chờ, gửi lại theo `PHOTO_RETRY_DELAYS_MS = [5_000, 15_000, 60_000, 300_000]` (lần thứ 4 trở đi dùng số cuối);
    - 4xx khác: ghi `failure` (Review Focus 1).
- `usePhotoQueue(ownerId?: string)`: trả `{ pending, failed, retry(clientId), discard(clientId), isSending }`.
  - Tự gửi khi mở A2, khi có sự kiện `online`, sau mỗi lần `enqueue`, và theo hẹn giờ của lần gửi lại.
  - Còn ảnh chờ thì gắn `beforeunload`.
  - Ảnh gửi xong thì làm mới cache ảnh và cache hợp đồng của chủ ảnh đó.
- `photosApi`:
  - `upload(p: QueuedPhoto): Promise<Photo>`: tạo `FormData` gồm `file`, `clientId`, `kind`, `ownerId`, `takenAt`;
  - `list(ownerType, ownerId)`, `view(id)`, `hide(id)`.
- `PhotoButton({ kind, ownerId, label })`:
  - nút mở `<input type="file" accept="image/*" capture="environment">` (ẩn);
  - chọn ảnh xong thì: `readTakenAt`, `compressPhoto`, `enqueuePhoto` với `clientId = crypto.randomUUID()`;
  - hiện trạng thái "Đang nén…".

- [ ] **Step 1: Viết test** (`fake-indexeddb/auto` nạp trong `vitest.setup.ts`)
  - **`photo-queue.test.ts`:**
    - gửi lỗi mạng 2 lần rồi thành công thì cuối cùng hàng chờ rỗng, `send` được gọi 3 lần;
    - api trả 422 `PHOTO_INVALID` thì mục còn lại với `failure.code === 'PHOTO_INVALID'`, và lần gửi sau không gọi `send` cho nó;
    - một store mới (giả lập mở lại trang) đọc được mục đã `enqueue` trước đó (Review Focus 1);
    - hai lần `enqueue` cùng `clientId` chỉ có một mục.
  - **`read-taken-at.test.ts`:** `buildExifJpeg({ dateTimeOriginal: '2026:12:20 09:15:00' })` trả `'2026-12-20T02:15:00.000Z'`. Có offset `+09:00` thì trả `'2026-12-20T00:15:00.000Z'`. File không có EXIF thì trả null.
  - **`compress-photo.test.ts`:** truyền một `decode` giả trả bitmap 4000×3000. Canvas được tạo với 1600×1200 và kết quả có kiểu `image/jpeg`. Canvas của jsdom được thay bằng một stub trong test.
  - **`api-client.test.ts`:** gửi `FormData` thì không có header `Content-Type: application/json`.
  - **`photo-button.test.tsx`:** chọn một file thì có một mục trong hàng chờ với đúng `kind` và `ownerId`.
- [ ] **Step 2: Chạy và thấy fail.** Run: `pnpm --filter @motorent/admin exec vitest run src/lib/photos src/components/ui/photo-button src/lib/http`. Expected: FAIL.
- [ ] **Step 3: Viết code.** `buildExifJpeg` dựng các byte JPEG nhỏ nhất có đoạn APP1 Exif chứa `DateTimeOriginal` và có thể có `OffsetTimeOriginal`; chỉ dùng cho test.
- [ ] **Step 4: Chạy đủ 4 lệnh của admin.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): photo compression, capture time and an upload queue that survives weak networks`

---

### Task 6: A2 — form lập hợp đồng và danh sách hợp đồng

**Files:**

- Move (`git mv`): `features/holds/components/{customer-picker, delivery-fields, conflict-warning, quote-panel}` sang `components/rental/`. Sửa import và kiểu form, xem phần Interfaces.
- Create:
  - `apps/admin/src/features/contracts/api/contracts-api.ts`
  - `apps/admin/src/features/contracts/model/{contract-form-values.ts, use-contract-form.ts, contracts-query.ts}`
  - `apps/admin/src/features/contracts/components/{contracts-page, contract-form-page, document-fields, drivers-picker}/`
  - `apps/admin/src/components/ui/slider-field/`
- Modify: `app-routes.tsx`, `nav-items.ts` (mục "Hợp đồng", điện thoại để trong "Thêm"), `vi.json`, `testing/msw/handlers.ts` (`contractFixture`, `photoFixture`), `features/holds/components/hold-form-page/hold-form.tsx` (nút "Lập hợp đồng" khi đơn đang giữ)

**Interfaces:**

- **`components/rental/delivery-fields`** nhận `form: DeliveryForm`.
  - `delivery-form.ts` export `DeliverySlice = { deliveryOn: boolean; delivery: HoldDeliveryValues }`, `DeliveryForm = UseFormReturn<DeliverySlice>` và `asDeliveryForm<T extends DeliverySlice>(form: UseFormReturn<T>): DeliveryForm`.
  - `asDeliveryForm` là chỗ ép kiểu duy nhất, có comment giải thích.
  - Form đơn giữ và form hợp đồng đều gọi qua hàm này.
- **`/contracts/new`** nhận `?holdId=` hoặc `?fromContract=`.
  - `fromContract`: chép khách và người lái, các ô khác để trống (nút "Thêm xe cho cùng khách").
  - `holdId`: chép khách, xe, giờ, giao xe.
- **Các mục của form, theo đúng thứ tự trong `mau-hop-dong.md`:**
  1. Số hợp đồng.
  2. Khách (`CustomerPicker`). Khách thiếu giấy tờ thì hiện `DocumentFields`: loại giấy tờ, số giấy tờ, nút "Lưu giấy tờ". Nút này gọi `PUT /customers/:id` với toàn bộ thông tin khách, chỉ thay hai trường giấy tờ.
  3. Người lái (`DriversPicker`): ô chọn các người lái của khách. Khách chưa có người lái thì có nút "Khách tự lái".
  4. Xe; giờ nhận, giờ trả.
  5. Giao xe (`DeliveryFields`).
  6. Tiền:
     - giá thuê niêm yết (chỉ đọc) và ô "Tiền thuê ghi trên giấy" (`MoneyField`, mặc định bằng giá niêm yết);
     - phí giao niêm yết và ô "Phí giao ghi trên giấy";
     - ô lý do, chỉ hiện khi có chênh lệch: nhãn "Lý do giảm giá" hay "Lý do phụ thu" theo dòng điều chỉnh, kèm số chênh lệch.
  7. Thu lúc giao xe: tiền thuê thu ngay (mặc định `firstPeriodRentVnd`, có dòng giải thích khi thuê từ 30 ngày), hình thức, ngoại tệ (tùy chọn: mã và số).
  8. Tiền cọc (mặc định `depositVnd` của dòng xe), hình thức. Dòng chữ "Đảm bảo: ảnh giấy tờ + tiền cọc".
  9. Biên bản giao xe:
     - số km (mặc định km hiện tại của xe);
     - mức xăng hoặc pin (`SliderField` 0–100, bước 25; xe điện ghi là "pin");
     - số mũ, số áo mưa, "Có bản sao đăng ký".
  10. Cam kết: có người lái không đủ bằng thì hiện cảnh báo nêu tên người lái và hạng cần có, kèm ô "Khách đã ký cam kết".
  11. Ghi chú; nút "Lưu hợp đồng".
- **Khi lưu:** kiểm trùng lịch như đơn giữ (`POST /holds/check` với `holdId`) rồi `ConflictWarning`. Lưu xong thì về `/contracts/:id`; cache của lịch, đơn giữ, hợp đồng và khách được làm mới.
- **`/contracts`:** tab "Đang thuê" (`ACTIVE`).
  - Mỗi dòng: tên khách, biển số và dòng xe, giờ nhận rồi giờ trả, số hợp đồng.
  - Nhãn: "Quá giờ trả" (warn); "Thiếu ảnh (n)" (bad); "Người lái không đủ bằng" (info).
  - Lọc được theo `?customerId=` như đơn giữ.

- [ ] **Step 1: Viết test**
  - **`contract-form-page.test.tsx`** (máy test ở New York):
    - Mở `/contracts/new?holdId=hold-1` thì có sẵn khách Jane, xe, giờ.
    - Giá niêm yết 3 ngày Lead là "450.000 đ". Gõ giấy 400.000 thì hiện ô "Lý do giảm giá"; lưu khi chưa có lý do thì báo lỗi ở ô đó và không gửi gì. Có lý do thì body có `paperRentVnd: 400000` và `adjustmentReason`.
    - Thuê 45 ngày thì "Tiền thuê thu ngay" mặc định là kỳ 30 ngày đầu (Review Focus 4).
    - Người lái hạng `A1` với dòng xe `A`: hiện cảnh báo có tên người lái; lưu khi chưa tick thì lỗi ở ô cam kết (Review Focus 5).
    - Khách thiếu giấy tờ thì hiện `DocumentFields`; "Lưu giấy tờ" gửi `PUT` có đủ các trường cũ.
    - Api trả 409 `CONFLICT_PAPER_NUMBER_TAKEN` thì lỗi nằm dưới ô số hợp đồng.
    - Lưu xong thì về `/contracts/contract-1`.
  - **`contracts-page.test.tsx`:** nhãn "Quá giờ trả" và "Thiếu ảnh (7)" hiện đúng.
  - **Holds:** hold form có nút "Lập hợp đồng" trỏ tới `/contracts/new?holdId=hold-1`. Các test cũ của holds vẫn qua sau khi chuyển component.
- [ ] **Step 2: Chạy và thấy fail.** Expected: FAIL.
- [ ] **Step 3: Chuyển component; viết feature `contracts` (form và danh sách), `SliderField`, route, nav.**
- [ ] **Step 4: Chạy đủ 4 lệnh của admin.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): contract form in paper order with listed price, adjustments, deposit and payment`

---

### Task 7: A2 — trang hợp đồng, ảnh, thu tiền, sửa; hợp đồng trên lịch; ảnh dòng xe

**Files:**

- Create:
  - `apps/admin/src/features/contracts/components/{contract-page, photo-checklist, payment-dialog, contract-correction-form}/`
  - `apps/admin/src/features/fleet/components/bike-model-photos/`
- Modify:
  - `features/calendar/model/calendar-bars.ts` (+ test), `features/calendar/components/calendar-page/*`
  - `features/customers/components/customer-form-page/*` (số lần thuê, liên kết "Hợp đồng của khách")
  - `features/fleet/components/bike-model-form-page/*`
  - `vi.json`

**Interfaces:**

- **`/contracts/:id` (`ADM-RENT02`):**
  - **Phần trên:** số hợp đồng, khách, người lái, xe, giờ, nhãn "Quá giờ trả".
  - **Bảng tiền:**
    - giá niêm yết, số trên giấy, các dòng điều chỉnh kèm lý do;
    - các khoản đã thu (ngày, hình thức, người thu, ngoại tệ nếu có);
    - tiền cọc.
  - **Ảnh (`PhotoChecklist`):**
    - Mỗi loại ảnh bắt buộc là một dòng, có `PhotoButton`, số ảnh đã lên server, và số ảnh còn chờ trong hàng chờ (thanh trạng thái "Đang gửi… / Còn n ảnh chưa gửi — giữ trang này mở").
    - Ảnh lỗi thì có "Chụp lại" và "Bỏ ảnh".
    - Ảnh bằng lái của từng người lái nằm ở mục riêng, không bắt buộc.
    - Chạm ảnh đã gửi thì gọi `view` rồi mở link ký trong một lớp xem ảnh.
  - **Nút:**
    - "Thu tiền" mở `PaymentDialog` (số tiền, hình thức, ngoại tệ, ghi chú);
    - "Sửa chỗ nhập sai" mở `ContractCorrectionForm` (các trường của `PATCH`);
    - "Thêm xe cho cùng khách" trỏ tới `/contracts/new?fromContract=<id>`.
- **Lịch:**
  - `calendarBars` nhận cả mục `CONTRACT`. `CalendarBar` đổi `holdId` thành `entryId` (mã của đơn giữ hoặc hợp đồng), thêm `kind: 'HOLD' | 'CONTRACT'` và `missingPhotos`. Thanh đơn giữ mở `/holds/:id`, thanh hợp đồng mở `/contracts/:id`.
  - Kiểu dáng:
    - hợp đồng: thanh đặc, màu nhấn;
    - đơn giữ: viền màu nhấn trên nền nhạt;
    - quá giờ (nhận hoặc trả): tone warn, kèm biểu tượng đồng hồ trong thanh (không chỉ dựa vào màu);
    - thiếu ảnh: biểu tượng máy ảnh.
- **Khách:** trang khách hiện "Đã thuê n lần" và liên kết `/contracts?customerId=`.
- **Dòng xe** (chủ tiệm): thẻ "Ảnh" trong form dòng xe. Có `PhotoButton` (`kind: 'BIKE_MODEL'`), lưới ảnh (`publicUrl`), nút "Ẩn" cho từng ảnh. Ảnh đầu tiên chưa ẩn là ảnh bìa.
- **CSP:** `apps/admin/Caddyfile` đổi `img-src 'self' data:` thành `img-src 'self' data: blob: {$PHOTO_ORIGINS}`; `blob:` cho ảnh xem trước từ hàng chờ. `PHOTO_ORIGINS` có trong `compose.yaml` (dịch vụ admin) và các file env example; ở máy là `http://127.0.0.1:9090`.

- [ ] **Step 1: Viết test**
  - **`contract-page.test.tsx`:**
    - Bảng tiền hiện dòng "Giảm giá 50.000 đ" kèm lý do.
    - `PhotoChecklist` có 7 dòng; `missingPhotoKinds` từ api đánh dấu đúng các dòng còn thiếu.
    - Chọn ảnh cho dòng "Đồng hồ km" thì có 1 mục chờ; khi MSW nhận `POST /photos` thì hàng chờ rỗng và hợp đồng được đọc lại.
    - "Thu tiền" gửi `POST /contracts/contract-1/payments`.
    - "Sửa chỗ nhập sai" gửi `PATCH` chỉ với các trường cho phép.
    - "Thêm xe cho cùng khách" trỏ đúng địa chỉ.
  - **`calendar-bars.test.ts`:** mục `CONTRACT` có `kind: 'CONTRACT'`, các hàng tính chung với đơn giữ.
  - **`calendar-page.test.tsx`:** thanh hợp đồng quá giờ có `data-tone="warn"` và có chữ ẩn "Quá giờ trả" trong thanh (Review Focus 3).
  - **`bike-model-photos.test.tsx`:** chủ tiệm thấy ảnh với `src` là `publicUrl`; "Ẩn" gửi `POST /photos/:id/hide`.
- [ ] **Step 2: Chạy và thấy fail.** Expected: FAIL.
- [ ] **Step 3: Viết code và sửa Caddyfile, compose, env.**
- [ ] **Step 4: Chạy đủ 4 lệnh của admin.** Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): contract page with photo checklist, payments and corrections; contracts on the calendar; bike model photos`

---

### Task 8: Thử cả luồng trên stack Docker và cập nhật tiến độ

**Files:**

- Create: `apps/admin/e2e/contracts.spec.ts`, `apps/admin/e2e/fixtures/photo.jpg` (ảnh JPEG nhỏ do code tạo, không phải ảnh thật), `docs/phases/phase-1a/{F1a.07-hop-dong.md, F1a.08-anh.md}`
- Modify: `docs/phases/phase-1a/README.md`, `.superpowers/handoff.md` nếu còn dùng

**Interfaces:** không có interface mới.

- [ ] **Step 1: Viết `contracts.spec.ts`.** Dùng `./support/csp-test`. Mỗi lượt chạy dùng tên, số hợp đồng và biển số riêng; mở form xe trực tiếp, không bấm qua danh sách Xe.
  - **Luồng chính:**
    1. Chủ tiệm tạo dòng xe và xe, tạo một khách có giấy tờ, giữ xe cho ngày mai.
    2. Từ đơn giữ bấm "Lập hợp đồng": giấy ghi thấp hơn niêm yết, lý do "Khách quen", cọc tiền mặt, 2 mũ, km, mức xăng ½. Lưu.
    3. Trên trang hợp đồng, gửi `fixtures/photo.jpg` cho đủ 7 loại. Mọi nhãn "Thiếu ảnh" biến mất.
    4. Lịch có thanh hợp đồng đặc; đơn giữ đã thành hợp đồng không còn trong tab "Đang giữ".
  - **Mất mạng** (`context.setOffline(true)` rồi chọn ảnh):
    - thanh trạng thái hiện "Còn 1 ảnh chưa gửi";
    - `page.reload()` khi vẫn offline thì mục đó còn;
    - bật mạng lại thì ảnh tự gửi (Review Focus 1).
  - **Ảnh dòng xe:** chủ tiệm thêm một ảnh. Ảnh hiện trong A2 và không vi phạm CSP.
  - **Nhân viên ở 375 px:** lập được hợp đồng từ đơn giữ, mở "Thêm" thấy "Hợp đồng".
- [ ] **Step 2: Build lại image** (`--profile tools build`), chạy migration bằng `run --rm migrate`, khởi động stack (kèm `s3mock`), rồi chạy cả bộ e2e. Expected: PASS trên chromium và webkit, không vi phạm CSP.
- [ ] **Step 3: Thử tay ở 375 px và 1440 px, sáng và tối:**
  - form hợp đồng (theo thứ tự tờ giấy, ô lý do, cam kết, thanh trượt xăng);
  - trang hợp đồng (bảng tiền, danh sách ảnh, lớp xem ảnh);
  - lịch (thanh đặc, thanh viền, biểu tượng);
  - danh sách hợp đồng; ảnh dòng xe.

  Kiểm tra tiền có dấu chấm nhóm, giờ đúng Đà Nẵng, ảnh chụp dọc vẫn đúng chiều.

- [ ] **Step 4: Cập nhật tiến độ:**
  - F1a.07 (Hợp đồng) và F1a.08 (Ảnh) để "Xong", kèm mã màn hình (`ADM-RENT01` danh sách, `ADM-RENT02` trang hợp đồng, `ADM-RENT03` form) và checklist;
  - kế hoạch 4 để "Xong" trong `phase-1a/README.md`, có liên kết;
  - `mau-hop-dong.md` ghi vào mục "Ngoài code" của README là "bản nháp, chờ luật sư".
- [ ] **Step 5: Commit** — `test(admin): end-to-end contract and photo flow; track F1a.07 and F1a.08`
