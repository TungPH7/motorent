# Phase 1a, kế hoạch 5/6: Gia hạn, đổi xe, trả xe — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:**

- **Hợp đồng đang chạy:** nhân viên lập được phụ lục gia hạn hoặc phụ lục đổi xe. Hợp đồng gốc giữ nguyên, lịch của xe đi theo phụ lục.
- **Khi khách trả xe:** nhân viên nhập biên bản trả xe theo đúng thứ tự trên tờ giấy. A2 tính phí trả trễ, phí tới lấy xe, các khoản theo bảng phí và phần tiền thuê còn thiếu, trừ tất cả vào tiền cọc, rồi cho biết khách nhận lại bao nhiêu hoặc phải trả thêm bao nhiêu.
- **Sau khi trả:** hợp đồng chuyển sang "đã trả" và xe trống lại trên lịch.
- **Sửa sai về tiền:** sửa được chỗ nhập sai về tiền, và mọi lần sửa đều ghi nhật ký.

**Architecture:**

- `packages/contracts` có thêm các quy tắc thuần:
  - tiền thuê đến hạn theo từng kỳ 30 ngày (`rentDueVnd`);
  - giá niêm yết của phần gia hạn (`extensionQuote`);
  - các đoạn thời gian xe bận khi có đổi xe (`contractSegments`);
  - cách trừ cọc lúc trả xe (`settleReturn`);
  - ảnh theo dịp (`ownerType`).
- **A3:**
  - Module `contracts` có thêm phụ lục gia hạn, phụ lục đổi xe, biên bản trả xe, và phần sửa tiền.
  - `findConflicts` và lịch xe tính theo từng đoạn xe. Hợp đồng đã trả chỉ chiếm xe tới giờ trả thật.
  - Module `photos` nhận ảnh theo dịp.
- **A2:**
  - Feature `contracts` có thêm 3 trang: gia hạn, đổi xe, trả xe.
  - Trang hợp đồng có thêm thẻ "Phụ lục" và thẻ "Biên bản trả xe". Danh sách hợp đồng có tab "Đã trả".
  - Lịch hiện thanh đã trả, và thanh theo từng xe khi có đổi xe.

**Tech Stack:** như kế hoạch 4. Không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md` (đã duyệt 2026-12-12). Kế hoạch trước: `2026-12-12-phase-1a-0{1,2,3,4}-*.md`.

## Vị trí trong Phase 1a

| #     | Kế hoạch                                   | Kết quả dùng được                                                                                    |
| ----- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| 1     | Nền móng                                   | Đăng nhập, tài khoản, nhật ký thao tác (phần ghi), triển khai, sao lưu                               |
| 2     | Xe, giá và cài đặt                         | Cơ sở, dòng xe, xe, 4 mức giá và hàm tính giá, bảng phí, phí giao, cài đặt tiệm                      |
| 3     | Khách, đơn giữ, lịch xe                    | Khách, người lái, đơn giữ (cảnh báo trùng lịch, đánh dấu quá giờ), lịch xe, tính quãng đường giao xe |
| 4     | Hợp đồng và ảnh                            | Mẫu hợp đồng giấy, hợp đồng từ giấy, ảnh (S3), tiền cọc, khoản thu, giảm giá, phụ thu; ảnh dòng xe   |
| **5** | **Gia hạn, đổi xe, trả xe** (tài liệu này) | Phụ lục gia hạn và đổi xe, biên bản trả xe, trừ cọc, hoàn cọc, hoàn tiền thuê, tới lấy xe, sửa tiền  |
| 6     | Kiểm soát và hoàn thiện                    | Hôm nay, doanh thu, tiền cuối ngày, cảnh báo, tra cứu, phạt nguội, xem nhật ký                       |

**Không có trong kế hoạch này:**

- **Kế hoạch 6:**
  - **Cảnh báo:** thiếu ảnh sau 2 giờ, áp dụng cho cả ảnh trả xe và ảnh đổi xe; km không khớp; thiếu số hợp đồng.
  - **Các màn hình còn lại:** danh sách giảm giá, phụ thu và hoàn tiền; doanh thu; tiền cuối ngày; màn hình Hôm nay.
  - **Dữ liệu cho các việc đó đã đủ ở đây:**
    - mỗi khoản thu có loại, hình thức (kể cả "trừ vào cọc") và người thu;
    - mỗi lần cọc thay đổi có loại (nhận, trừ, hoàn) và hình thức;
    - mỗi dòng điều chỉnh có người lập và lý do.
- **Phase 1b:** nút WhatsApp xin khách đánh giá khi trả xe (§6.3.3 mục 7). Nút này cần phần cài đặt kênh chat và link Google, mà phần đó thuộc 1b.
- **Đổi xe không đổi giá:** §6.3.1 ghi "hợp đồng vẫn giữ nguyên". Trường hợp khách tự xin đổi sang dòng xe đắt hơn nằm ngoài phạm vi.
- **Gia hạn không rút ngắn được giờ trả.** Khách trả sớm thì đi theo luồng trả xe, và mặc định không hoàn tiền (§6.3.2).
- **Không có hủy hợp đồng hay xóa phụ lục.** Nhập sai thì sửa (có nhật ký), hoặc ghi một khoản điều chỉnh kèm lý do.

## Global Constraints

Mọi ràng buộc chung của các kế hoạch trước vẫn giữ nguyên:

- tiếng Việt cho tài liệu, code bằng tiếng Anh; i18n;
- TypeScript strict; không barrel; tách JSX, logic và style; CSS token;
- test cho mọi thay đổi; Conventional Commits;
- giờ lưu UTC, hiển thị theo `Asia/Ho_Chi_Minh`;
- mọi thay đổi ghi nhật ký trong cùng transaction;
- dữ liệu trong test và tài liệu là dữ liệu giả.

Thêm cho kế hoạch này, chép từ spec:

- **Phụ lục đổi xe** (§6.3.1): khi xe hỏng giữa chừng và tiệm đổi xe khác, hợp đồng vẫn giữ nguyên. Phụ lục ghi tình trạng lúc trả của xe cũ và lúc giao của xe mới (giờ, km, ảnh), và chuyển phần lịch còn lại sang xe mới.
- **Phụ lục gia hạn** (§6.3.1):
  - Gắn vào hợp đồng gốc: không sửa hợp đồng gốc, không tạo hợp đồng mới.
  - Ghi: giờ trả cũ và mới, số tiền thêm, nhân viên làm, thời điểm làm, ảnh chụp tin nhắn khách xin gia hạn.
  - Trước khi lưu, A2 kiểm lịch xe. Nếu trùng đơn giữ của khách khác, A2 cảnh báo để nhân viên đổi xe cho đơn giữ đó hoặc từ chối gia hạn.
- **Biên bản trả xe** (§6.3.1): giờ trả, số km, ảnh, phí trả trễ, các khoản trừ vào tiền cọc theo bảng phí, phí tới lấy xe, số tiền cọc hoàn lại.
- **Khoản thu** (§6.3.1):
  - Gồm tiền thuê, phí giao, phí trả trễ, phí hư hỏng hoặc mất đồ. Khoản hoàn tiền thuê là số âm, kèm lý do.
  - Mỗi khoản có ngày thu, hình thức (tiền mặt hay chuyển khoản) và nhân viên thu.
  - Tiền cọc theo dõi riêng (thu, hoàn, khấu trừ) và không tính vào doanh thu. Phần cọc bị khấu trừ trở thành một khoản thu.
- **Bảng phí** (§6.3.1): chủ tiệm tự đặt trong A2 (có từ kế hoạch 2).
- **Tính tiền** (§6.3.2):
  - **Trả trễ:** dưới 1 giờ thì không tính. Trễ hơn thì tính theo giá giờ, mỗi ngày trễ không quá giá 1 ngày (`lateFee` có từ kế hoạch 2).
  - **Gia hạn:** tổng tiền tính lại theo tổng thời gian thuê mới, nên có thể sang mốc rẻ hơn. Khách trả phần chênh giữa tổng mới và số đã trả.
  - **Trả xe sớm:** mặc định không hoàn tiền. Nếu chủ tiệm đồng ý hoàn, nhân viên ghi một khoản hoàn tiền kèm lý do.
  - **Thu tiền:** gia hạn thì trả lúc gia hạn. Thuê từ 30 ngày thì trả trước từng kỳ 30 ngày, vào đầu mỗi kỳ.
  - **Hoàn cọc khách đã chuyển khoản:** nhân viên hoàn bằng tiền mặt ở quầy, hoặc báo chủ tiệm chuyển lại. A2 ghi hình thức hoàn.
  - **Doanh thu:** tiền cọc không tính vào doanh thu, trừ phần cọc bị khấu trừ.
  - **Tới lấy xe khi trả:** tính theo cùng quy tắc với phí giao.
- **Luồng trả xe** (§6.3.3 mục 6): nhân viên nhập giờ trả, số km, ảnh, các khoản trừ và số tiền cọc hoàn lại. Xe trống lại trên web.
- **Nhân viên sửa được chỗ nhập sai, nhưng mọi lần sửa đều được ghi lại** (§6.3.4).
- **Ảnh không sửa và không xóa được** (§6.3.1). Khi mạng yếu, phần thông tin được lưu lên server trước, ảnh gửi sau (§6.3.3).
- **Ưu tiên điện thoại 375 px** (§6.7).

## Quyết định của kế hoạch này (đề xuất của Claude, spec không nói hoặc để người làm chọn)

- **Tiền thuê đến hạn tính theo từng kỳ.**
  - Hàm: `rentDueVnd(paperRentVnd, durationMinutes, elapsedMinutes)`.
  - Đây là tổng tiền của mọi kỳ 30 ngày đã bắt đầu, chia theo tỉ lệ thời gian, làm tròn tới 1.000 đ. Kỳ cuối nhận phần còn lại.
  - `firstPeriodRentVnd(rent, duration)` của kế hoạch 4 thành `rentDueVnd(rent, duration, 0)`, nên chỉ còn một quy tắc.
  - Trang hợp đồng hiện "Tiền thuê đến hạn chưa thu" = tiền đến hạn tính tới bây giờ trừ tiền thuê đã thu, không nhỏ hơn 0.
- **Dòng xe tính giá.**
  - Hợp đồng ghi `pricedModelId` lúc lập: đó là dòng của chiếc xe đầu tiên.
  - Gia hạn và phí trả trễ luôn tính theo dòng này, kể cả sau khi đổi xe.
  - Migration điền sẵn trường này cho các hợp đồng đã có.
- **Gia hạn** (`ContractExtension`):
  - Giờ trả mới phải sau giờ trả hiện tại. Hợp đồng đã quá giờ vẫn gia hạn được, vì khách có thể xin muộn.
  - Giá niêm yết thêm = `rentalPrice(dòng tính giá, tổng thời gian mới) − listedRentVnd` hiện tại. Nhờ trần giá, số này không bao giờ âm.
  - Nhân viên nhập số tiền thêm ghi trên giấy. Khác niêm yết thì bắt buộc có lý do, và A2 ghi một dòng điều chỉnh `RENT` gắn với phụ lục.
  - Hợp đồng cộng dồn `listedRentVnd`, `paperRentVnd` và đổi `returnAt`.
  - **Thu lúc gia hạn:** mặc định = `rentDueVnd(tiền trên giấy mới, thời gian mới, thời gian đã trôi qua tới lúc gia hạn) − tiền thuê đã thu`. Nhân viên sửa được, nhưng không vượt quá tiền trên giấy mới trừ số đã thu.
  - **Kiểm lịch:** xét xe đang thuê, trong khoảng từ giờ trả cũ tới giờ trả mới. Cảnh báo và `acknowledgeConflicts` dùng như đơn giữ.
  - Ảnh tin nhắn xin gia hạn (`MESSAGE`) **không bắt buộc**, vì khách có thể xin trực tiếp ở tiệm.
- **Đổi xe** (`VehicleSwap`):
  - **Ghi lại:** xe cũ, xe mới, giờ đổi; km và mức xăng hoặc pin của xe cũ khi nhận về; km và mức xăng của xe mới khi giao; lý do (bắt buộc).
  - **Giờ đổi:** không trước giờ nhận, không trước lần đổi trước, không sau bây giờ (cho lệch đồng hồ tối đa 5 phút).
  - **Hợp đồng:** chuyển `vehicleId` sang xe mới, tiền giữ nguyên.
  - **Km của từng xe:** km của xe cũ = km lúc nhận về, phải ≥ km lúc giao chiếc đó. Km của xe mới = km lúc giao.
  - **Bảo dưỡng:** ô "Đưa xe cũ vào bảo dưỡng" mặc định được chọn, vì thường đổi xe là do xe hỏng.
  - **Bằng lái:** người lái phải đủ bằng cho dòng của xe mới; nếu thiếu thì phải tick cam kết, như lúc lập hợp đồng.
  - **Kiểm lịch** xe mới trong khoảng `[giờ đổi, max(giờ trả, bây giờ))`.
  - **Ảnh:** `SWAP_OLD` (4 góc và km của xe cũ) và `SWAP_NEW` (4 góc và km của xe mới), gắn với phụ lục. Cả hai bộ đều bắt buộc, giống ảnh lúc giao xe.
- **Lịch theo đoạn:** hàm `contractSegments` chia hợp đồng thành các đoạn, mỗi đoạn một xe.
  - Đoạn cuối kéo tới giờ trả thật nếu đã trả, tới `max(returnAt, now)` nếu chưa trả.
  - Các đoạn trước kết thúc ở giờ đổi xe.
  - `findConflicts` và lịch xe đều dùng hàm này.
  - Lịch hiện cả hợp đồng đã trả trong tuần đang xem, bằng thanh nhạt có nhãn "Đã trả".
- **Biên bản trả xe** (`ContractReturn`, mỗi hợp đồng có một biên bản):
  - **Giờ trả thật:** mặc định là bây giờ. Không sau bây giờ (cho lệch 5 phút), không trước giờ giao chiếc xe đang thuê.
  - **Xe lúc trả:** km (≥ km lúc giao chiếc xe đang thuê); mức xăng; đồ trả lại (số mũ, số áo mưa, bản sao đăng ký); tình trạng xe.
  - **Tới lấy xe:** địa chỉ, km, phí theo quy tắc phí giao. A2 hiện số niêm yết và nhân viên nhập số trên giấy.
  - **Phí trả trễ:** niêm yết theo `lateFee(dòng tính giá, số ngày thuê, số phút trễ)`, cùng số trên giấy.
  - **Bảng phí:** chọn mục và số lượng. Giá lấy từ bảng phí lúc lưu, tên mục được chép lại vào khoản thu.
  - **Hư hỏng khác:** mô tả và số tiền.
  - **Hoàn tiền thuê:** mặc định không. Nếu có thì kèm số tiền và lý do.
  - Phí trễ hoặc phí lấy xe trên giấy khác niêm yết thì cần lý do, và A2 ghi dòng điều chỉnh `LATE_FEE` hoặc `PICKUP`.
  - **Tiền thuê còn thiếu** = `rentDueVnd(…, tới giờ trả thật) − đã thu`, nếu lớn hơn 0 thì tự cộng vào. Thuê dài mà trả sớm thì các kỳ chưa bắt đầu không bị tính.
  - **Lưu xong:**
    - hợp đồng chuyển `RETURNED`;
    - km của xe = km trả;
    - xe trống trên lịch từ giờ trả.
  - **Ảnh trả xe** (`RETURN`, chủ là hợp đồng): 4 góc và km là bắt buộc, ảnh hư hỏng (`DAMAGE`) không bắt buộc. Vì chủ là hợp đồng, nhân viên chụp được ngay trước khi lưu biên bản.
- **Trừ cọc** (`settleReturn`):
  - Các khoản phải thu luôn trừ vào cọc trước, theo thứ tự: tiền thuê còn thiếu, phí trả trễ, phí tới lấy xe, bảng phí, hư hỏng khác.
  - Phần cọc còn lại hoàn cho khách bằng tiền mặt ở quầy, hoặc chủ tiệm chuyển khoản (`depositRefundMethod`).
  - Khoản phải thu vượt cọc thì khách trả thêm, ghi theo `payment.method` (có ngoại tệ như cũ).
  - Hoàn tiền thuê là một khoản `RENT` âm, cùng hình thức với lúc hoàn cọc.
  - Không có lựa chọn "không trừ cọc", vì số tiền mặt ròng vẫn như nhau.
- **Ghi sổ:**
  - **Khoản thu:**
    - Mỗi khoản phải thu là một `Payment` với loại `RENT`, `LATE_FEE`, `PICKUP` hoặc `DAMAGE`.
    - Phần lấy từ cọc có hình thức `DEPOSIT`. Một khoản bị chia đôi (một phần từ cọc, phần còn lại khách trả) thì thành hai dòng.
  - **Tiền cọc:** `DepositMovement` có thêm loại `DEDUCTED` và `REFUNDED`.
  - **Kế hoạch 6 tính từ đó:**
    - doanh thu = tổng mọi `Payment` (kể cả `DEPOSIT` và số âm);
    - tiền mặt trong két = `Payment` tiền mặt + cọc tiền mặt đã nhận − cọc tiền mặt đã hoàn.
- **Sửa sai về tiền:**
  - **Khi hợp đồng còn `ACTIVE`:**
    - `PATCH /contracts/:id` sửa được số tiền trên giấy (tiền thuê, phí giao, lý do) và tiền cọc (số tiền, hình thức).
    - Dòng điều chỉnh `RENT` và `DELIVERY` của lúc lập được tính lại. Dòng `RENT` của phụ lục gia hạn giữ nguyên.
    - Ghi nhật ký trước và sau.
  - **Khoản thu:** `POST /contracts/:id/payments` nhận số âm khi có ghi chú (ghi chú chính là lý do). Hợp đồng đã trả vẫn ghi được loại khoản này.
  - **Thao tác khác trên hợp đồng đã trả** (gia hạn, đổi xe, trả xe, sửa) bị từ chối với `409 CONTRACT_NOT_ACTIVE`.
- **Chống ghi trùng:** gia hạn, đổi xe và trả xe đều có `requestId` (UUID, duy nhất), như hợp đồng sau review kế hoạch 4. Gửi lại thì nhận `200` kèm hợp đồng đã lưu.
- **Ảnh theo dịp:** request gửi ảnh có thêm `ownerType`.

  | `ownerType`  | Chủ ảnh (`ownerId`) | Loại bắt buộc         | Loại không bắt buộc |
  | ------------ | ------------------- | --------------------- | ------------------- |
  | `CONTRACT`   | hợp đồng            | 7 loại của kế hoạch 4 | —                   |
  | `RETURN`     | hợp đồng            | 4 góc, km             | `DAMAGE`            |
  | `SWAP_OLD`   | phụ lục đổi xe      | 4 góc, km             | `DAMAGE`            |
  | `SWAP_NEW`   | phụ lục đổi xe      | 4 góc, km             | —                   |
  | `EXTENSION`  | phụ lục gia hạn     | —                     | `MESSAGE`           |
  | `DRIVER`     | người lái           | —                     | `DRIVER_LICENSE`    |
  | `BIKE_MODEL` | dòng xe             | —                     | `BIKE_MODEL`        |
  - `PHOTO_KINDS_BY_OWNER` quyết loại ảnh nào hợp với dịp nào; hàm `photoOwnerTypeOf` bị bỏ.
  - Hàng chờ IndexedDB lên version 2 và lưu thêm `ownerType`. Ảnh xếp hàng từ trước thì suy `ownerType` theo loại ảnh như cũ.

- **Tới lấy xe dùng chung `DeliveryFields`**, thêm prop `purpose: 'delivery' | 'pickup'` để đổi nhãn. Quãng đường đo từ cơ sở của xe đang thuê, tính phí bằng `deliveryFee(settings.delivery, m)`.
- **Kiểm lịch cho phụ lục:** `POST /holds/check` nhận thêm `contractId`, là hợp đồng đang gia hạn hoặc đổi xe; hợp đồng này không bao giờ trùng với chính nó.
- **Mẫu giấy:**
  - Phần 3 "Biên bản trả xe" chốt các ô theo thứ tự form ở Task 8.
  - Thêm Phần 5 "Phụ lục": gia hạn hoặc đổi xe, ngắn gọn, song ngữ.
- **Hai minor còn lại từ kế hoạch 4:**
  - Trang hợp đồng hiện hình thức cọc và số cọc đang giữ.
  - Đơn giữ đã thành hợp đồng hiện liên kết tới hợp đồng, thay cho dòng "Không ghi lý do".

## Review Focus

Những tình huống spec không nói rõ nhưng dễ gây khó chịu nhất cho người dùng thật. Mỗi dòng có test ở task được ghi kèm.

1. **Gửi lại sau khi mất phản hồi** (gia hạn, đổi xe, trả xe):
   - Chỉ ghi một phụ lục hoặc một biên bản, và tiền chỉ ghi một lần.
   - Thao tác trên hợp đồng đã trả bị từ chối với `409 CONTRACT_NOT_ACTIVE`.

   Test ở Task 3, Task 4, Task 7, Task 8.

2. **Trả xe trễ** (Task 1, Task 4, Task 8):
   - Trễ 59 phút không tính.
   - Trễ 61 phút tính 2 giờ, vì giờ đã bắt đầu thì tính cả giờ.
   - Trễ hơn 1 ngày thì mỗi ngày không quá giá 1 ngày.
   - Trả đúng giờ thì không có phí.
   - Trả sớm thì không hoàn tiền, trừ khi có lý do.
3. **Khoản phải thu vượt cọc; cọc chuyển khoản mà hoàn bằng tiền mặt; hoàn tiền thuê:**
   - Số khách nhận lại và số khách trả thêm đều đúng.
   - Cọc đang giữ về 0.
   - Các dòng khoản thu được chia đúng giữa phần trừ cọc và phần khách trả.

   Test ở Task 1, Task 4, Task 8.

4. **Đổi xe rồi gia hạn hoặc trả xe:**
   - Xe cũ trống từ giờ đổi; xe mới bận tới giờ trả.
   - Giá và phí trễ tính theo dòng tính giá.
   - Km lúc trả so với km lúc giao của xe mới.
   - Lịch hiện hai đoạn.

   Test ở Task 1, Task 3, Task 4, Task 9.

5. **Gia hạn qua mốc 30 ngày, và hợp đồng dài:**
   - Tiền thêm không âm.
   - Số thu lúc gia hạn là phần đến hạn trừ phần đã thu.
   - Gia hạn trùng đơn giữ của khách khác thì cảnh báo ghi tên khách đó.

   Test ở Task 1, Task 3, Task 7.

---

## Cấu trúc file

```
docs/hop-dong/mau-hop-dong.md         Phần 3 biên bản trả xe, Phần 5 phụ lục
packages/contracts/src/
├── contracts.ts            rentDueVnd, extensionQuote, contractSegments, settleReturn, schema phụ lục và trả xe
├── photos.ts               ảnh theo dịp: PHOTO_KINDS_BY_OWNER, REQUIRED_PHOTO_KINDS, missingPhotoKinds(ownerType, …)
├── holds.ts, calendar.ts   kiểm lịch bỏ qua hợp đồng đang sửa; thanh lịch đã trả, theo đoạn
└── audit.ts, errors.ts     hành động, loại bản ghi, mã lỗi mới
apps/api/
├── prisma/schema.prisma, prisma/migrations/<ts>_addenda_returns/
├── src/common/schedule/    find-conflicts.ts theo đoạn; photo-kinds.ts (thay photo-kinds-by-contract.ts)
├── src/modules/contracts/  extensions.service.ts, swaps.service.ts, returns.service.ts, contracts.rules.ts, …
├── src/modules/holds/      lịch theo đoạn, đã trả
├── src/modules/photos/     ownerType
└── test/                   addenda.e2e-spec.ts, returns.e2e-spec.ts (+ sửa contracts, photos)
apps/admin/src/
├── lib/photos/             hàng chờ có ownerType (IndexedDB v2)
├── components/ui/photo-button/, components/rental/delivery-fields/   ownerType; purpose
├── features/contracts/     components/{extension-page, swap-page, return-page, addenda-card, return-card,
│                           photo-checklist (theo dịp)}, model/{use-extension-form, use-swap-form, use-return-form}
├── features/calendar/, features/holds/   thanh đã trả và theo đoạn; liên kết tới hợp đồng
└── e2e/addenda.spec.ts, e2e/returns.spec.ts
docs/phases/phase-1a/       F1a.09-phu-luc.md, F1a.10-tra-xe.md
```

---

### Task 1: Mẫu giấy, quy tắc thuần và schema request mới

**Files:**

- Modify: `docs/hop-dong/mau-hop-dong.md`, `packages/contracts/src/{contracts.ts, contracts.test.ts, audit.ts, errors.ts}`

**Mỗi task kết thúc phải xanh.** Thay đổi nào ở `packages/contracts` mà làm api hoặc admin không compile được nữa thì đi cùng task sửa nơi đó:

- **Task 2:**
  - enum chạm tới Prisma: trạng thái, loại khoản thu, hình thức, dòng điều chỉnh, loại cọc;
  - loại ảnh và dịp ảnh;
  - schema trả về của hợp đồng;
  - `updateContractRequestSchema` và `recordPaymentRequestSchema`.
- **Task 3:** `holds.ts` (`contractId`) và `calendar.ts` (`segment`, `returned`).
- **Task 5:** `photoUploadFieldsSchema` thêm `ownerType`.
- **Task 6:** bỏ `photoOwnerTypeOf` và `REQUIRED_CONTRACT_PHOTO_KINDS`.

Task 1 chỉ thêm những gì chưa ai dùng tới: các quy tắc thuần, schema request của phụ lục và trả xe, hành động nhật ký, mã lỗi.

Phần **Interfaces** dưới đây mô tả toàn bộ những gì `packages/contracts` có sau kế hoạch này, để các task sau đối chiếu. Cột "task" trong ngoặc cho biết phần nào làm ở task khác.

**Interfaces:**

- **`mau-hop-dong.md`:**
  - **Phần 3 "Biên bản trả xe"**, song ngữ, theo đúng thứ tự này (form ở Task 8 theo thứ tự này):
    1. Giờ trả.
    2. Số km, mức xăng hoặc pin (ô 0, ¼, ½, ¾, đầy).
    3. Đồ trả lại: số mũ, số áo mưa, bản sao đăng ký.
    4. Tình trạng xe.
    5. Tới lấy xe: địa chỉ, quãng đường, phí.
    6. Phí trả trễ.
    7. Các khoản theo bảng phí, và hư hỏng khác.
    8. Hoàn tiền thuê và lý do.
    9. Tổng trừ vào cọc; khách trả thêm.
    10. Tiền cọc hoàn lại và hình thức (tiền mặt ở quầy, hoặc chủ tiệm chuyển khoản).
    11. Chữ ký.
  - **Phần 5 "Phụ lục"** (gia hạn hoặc đổi xe), gồm:
    - số phụ lục;
    - gia hạn: giờ trả cũ và mới, tiền thêm;
    - đổi xe: xe cũ (giờ, km, mức xăng) và xe mới (giờ, km, mức xăng), lý do;
    - chữ ký.
- **`contracts.ts`:**
  - **Enum** (Task 2):
    - `CONTRACT_STATUSES = ['ACTIVE', 'RETURNED']`.
    - `PAYMENT_CATEGORIES = ['RENT', 'DELIVERY', 'LATE_FEE', 'PICKUP', 'DAMAGE']`.
    - `LEDGER_METHODS = ['CASH', 'TRANSFER', 'DEPOSIT']`: hình thức của một dòng `Payment`. Request vẫn dùng `PAYMENT_METHODS`.
    - `ADJUSTMENT_LINES = ['RENT', 'DELIVERY', 'LATE_FEE', 'PICKUP']`.
    - `DEPOSIT_MOVEMENT_KINDS = ['RECEIVED', 'DEDUCTED', 'REFUNDED']`.
  - **Hằng số:** `CLOCK_SKEW_MINUTES = 5`; `MAX_FEE_ITEM_QUANTITY = 10`; `MAX_RETURN_FEE_LINES = 20`; `MAX_DAMAGE_LINES = 10`.
  - **Quy tắc:**
    - `rentDueVnd(paperRentVnd: number, durationMinutes: number, elapsedMinutes: number): number`.
    - `firstPeriodRentVnd(rent, duration)` giữ tên cũ, nhưng giờ gọi `rentDueVnd(rent, duration, 0)`.
    - `extensionQuote(plan: RatePlan, input: { pickupAt: string; newReturnAt: string; listedRentVnd: number }): { listedRentVnd: number; listedExtraVnd: number }`.
    - `contractSegments(contract: { status: ContractStatus; pickupAt: string; returnAt: string; returnedAt: string | null; vehicleId: string; swaps: readonly { swappedAt: string; fromVehicleId: string; toVehicleId: string }[] }, now: Date): { vehicleId: string; from: string; until: string }[]`.
      - Các phụ lục đổi xe được sắp theo `swappedAt`.
      - Xe của đoạn đầu là `swaps[0]?.fromVehicleId ?? vehicleId`.
  - **Trừ cọc:**
    - Kiểu `ReturnCharge = { category: 'RENT' | 'LATE_FEE' | 'PICKUP' | 'DAMAGE'; amountVnd: number; note: string }`, với `amountVnd > 0`.
    - Hàm `settleReturn(input: { charges: readonly ReturnCharge[]; rentRefundVnd: number; depositHeldVnd: number }): Settlement`.
    - `Settlement = { deducted: ReturnCharge[]; paid: ReturnCharge[]; deductedVnd; depositRefundVnd; guestPaysVnd; guestGetsBackVnd }`, trong đó `guestGetsBackVnd = depositRefundVnd + rentRefundVnd`.
    - Thứ tự các dòng giữ như `charges`.
  - **Schema request:**
    - `extendContractRequestSchema` (strictObject):
      - `requestId` (uuid), `newReturnAt`;
      - `paperExtraVnd`, `adjustmentReason` (0–200);
      - `payment: { rentVnd ≥ 0, method, foreignCash }`;
      - `note`, `acknowledgeConflicts`.
    - `swapVehicleRequestSchema` (strictObject):
      - `requestId`, `toVehicleId`, `swappedAt`;
      - `fromOdometerKm`, `fromFuelPercent`, `toOdometerKm`, `toFuelPercent`;
      - `reason` (trim, 1–200);
      - `sendOldToMaintenance`, `unlicensedAcknowledged`, `acknowledgeConflicts`.
    - `returnContractRequestSchema` (strictObject):
      - `requestId`, `returnedAt`;
      - `odometerKm`, `fuelPercent`;
      - `itemsBack: { helmets 0–4, raincoats 0–4, registrationCopy }`;
      - `condition` (0–500);
      - `pickup` (`deliveryInputSchema`, có thể null);
      - `paperPickupFeeVnd`, `paperLateFeeVnd`, `adjustmentReason`;
      - `feeItems: { feeItemId, quantity 1–10 }[]` (tối đa 20; không trùng `feeItemId`);
      - `damages: { description 1–120, amountVnd > 0 }[]` (tối đa 10);
      - `rentRefund: { amountVnd > 0, reason 1–200 }`, có thể null;
      - `depositRefundMethod`;
      - `payment: { method, foreignCash }`, chỉ dùng cho phần vượt cọc;
      - `note`.
    - (Task 2) `updateContractRequestSchema` thêm `paperRentVnd`, `paperDeliveryFeeVnd`, `adjustmentReason`, `deposit: { amountVnd, method }`.
    - (Task 2) `recordPaymentRequestSchema`:
      - `category` thuộc `PAYMENT_CATEGORIES`;
      - `amountVnd` là số nguyên khác 0, trị tuyệt đối ≤ `MAX_VND`;
      - số âm thì `note` bắt buộc: lỗi ở `note`, key `reasonRequired`; và `foreignCash` phải là null.
  - **Schema trả về** (Task 2): `contractSchema` thêm hoặc đổi:
    - `status` có thêm `RETURNED`; `pricedModelId`;
    - `deposit: { amountVnd, method, heldVnd }`;
    - `rentPaidVnd`, `rentOwingVnd`, `handoverOdometerKm`;
    - `payments[].method` là `LEDGER_METHODS`; `payments[].category` thêm loại mới;
    - `depositMovements: { kind, amountVnd, method, at, by }[]`;
    - `adjustments[].line` thêm loại mới;
    - `extensions: { id, previousReturnAt, newReturnAt, listedExtraVnd, paperExtraVnd, note, createdBy, createdAt }[]`;
    - `swaps: { id, fromVehicle: { id, plate }, toVehicle: { id, plate }, swappedAt, fromOdometerKm, fromFuelPercent, toOdometerKm, toFuelPercent, reason, createdBy, createdAt, missingOldPhotoKinds, missingNewPhotoKinds }[]`;
    - `return`: có thể null, gồm `{ returnedAt, odometerKm, fuelPercent, itemsBack, condition, pickup, listedLateFeeVnd, paperLateFeeVnd, listedPickupFeeVnd, paperPickupFeeVnd, depositRefundVnd, depositRefundMethod, createdBy, createdAt, missingPhotoKinds }`.
  - (Task 2) `contractListQuerySchema.status` nhận `RETURNED`.
- **`photos.ts`** (Task 2; riêng `photoUploadFieldsSchema` ở Task 5, việc bỏ tên cũ ở Task 6):
  - `PHOTO_KINDS` thêm `DAMAGE` và `MESSAGE`.
  - `PHOTO_OWNER_TYPES = ['CONTRACT', 'RETURN', 'SWAP_OLD', 'SWAP_NEW', 'EXTENSION', 'DRIVER', 'BIKE_MODEL']`.
  - `PHOTO_KINDS_BY_OWNER` và `REQUIRED_PHOTO_KINDS` (cùng kiểu `Record<PhotoOwnerType, readonly PhotoKind[]>`) theo bảng ở mục Quyết định.
  - `missingPhotoKinds(ownerType: PhotoOwnerType, present: readonly PhotoKind[]): PhotoKind[]`.
  - Bỏ `photoOwnerTypeOf` và `REQUIRED_CONTRACT_PHOTO_KINDS`; chỗ nào đang dùng thì chuyển sang `REQUIRED_PHOTO_KINDS.CONTRACT`.
  - `photoUploadFieldsSchema` thêm `ownerType`. Loại ảnh phải nằm trong `PHOTO_KINDS_BY_OWNER[ownerType]`; nếu không, báo lỗi ở `kind` với key `photoKindNotAllowed`.
- **`holds.ts`** (Task 3): `holdCheckRequestSchema` thêm `contractId: entityId | null`, mặc định null.
- **`calendar.ts`** (Task 3): mục `CONTRACT` có thêm `returned: boolean` và `segment: number` (thứ tự đoạn). `pickupAt` và `returnAt` của mục này là đầu và cuối của đoạn.
- **`audit.ts`:**
  - hành động `CONTRACT_EXTENDED`, `VEHICLE_SWAPPED`, `CONTRACT_RETURNED`;
  - loại bản ghi `ContractExtension`, `VehicleSwap`, `ContractReturn`.
- **`errors.ts`:** `CONTRACT_NOT_ACTIVE`, `EXTENSION_NOT_LATER`, `SWAP_SAME_VEHICLE`, `TIME_OUT_OF_RANGE`, `ODOMETER_BELOW_HANDOVER`, `FEE_ITEM_INACTIVE`.

- [ ] **Step 1: Viết Phần 3 và Phần 5 của `mau-hop-dong.md`** theo thứ tự ở trên. Không có dữ liệu thật; số tiền để trống.
- [ ] **Step 2: Viết test** (phần schema và `photos.test.ts` viết ở task làm phần đó). `late = (n) => ({ category: 'LATE_FEE', amountVnd: n, note: '' })`, `damage = (n, note) => ({ category: 'DAMAGE', amountVnd: n, note })`; `const DAY = MINUTES_PER_DAY`; `LEAD = { dayVnd: 150_000, weekVnd: 900_000, monthVnd: 2_500_000, hourVnd: 30_000 }`.
  - `contracts.test.ts`:

    ```ts
    expect(rentDueVnd(450_000, 3 * DAY, 0)).toBe(450_000);
    expect(rentDueVnd(3_750_000, 45 * DAY, 0)).toBe(2_500_000);
    expect(rentDueVnd(3_750_000, 45 * DAY, 30 * DAY - 1)).toBe(2_500_000);
    expect(rentDueVnd(3_750_000, 45 * DAY, 30 * DAY)).toBe(3_750_000);
    expect(rentDueVnd(5_833_000, 70 * DAY, 31 * DAY)).toBe(5_000_000);
    expect(firstPeriodRentVnd(3_750_000, 45 * DAY)).toBe(2_500_000);

    const at = (days: number) =>
      new Date(Date.parse('2026-12-20T02:00:00.000Z') + days * DAY * 60_000).toISOString();
    expect(
      extensionQuote(LEAD, { pickupAt: at(0), newReturnAt: at(5), listedRentVnd: 450_000 }),
    ).toEqual({ listedRentVnd: 750_000, listedExtraVnd: 300_000 });
    // 25 days are capped at the month price; 32 days fall in the month tier.
    expect(
      extensionQuote(LEAD, { pickupAt: at(0), newReturnAt: at(32), listedRentVnd: 2_500_000 }),
    ).toEqual({ listedRentVnd: 2_667_000, listedExtraVnd: 167_000 });
    ```

  - `contractSegments`: thuê từ `2026-12-20T02:00Z` tới `2026-12-23T02:00Z`; đổi từ `vehicle-1` sang `vehicle-2` lúc `2026-12-21T05:00Z`; `now = 2026-12-22T00:00Z`.
    - Kết quả là hai đoạn: `vehicle-1` từ 20/12 02:00 tới 21/12 05:00, rồi `vehicle-2` từ 21/12 05:00 tới 23/12 02:00.
    - `now = 2026-12-24T00:00Z` (hợp đồng đang trễ): đoạn cuối kéo tới `2026-12-24T00:00:00.000Z`.
    - `RETURNED` với `returnedAt = 2026-12-22T08:00Z`: đoạn cuối dừng ở giờ đó.
    - Không có phụ lục đổi xe: chỉ một đoạn, xe là `vehicleId`.
  - `settleReturn`:

    ```ts
    expect(
      settleReturn({
        charges: [late(60_000), damage(100_000, 'Mất mũ')],
        rentRefundVnd: 0,
        depositHeldVnd: 2_000_000,
      }),
    ).toMatchObject({
      deductedVnd: 160_000,
      depositRefundVnd: 1_840_000,
      guestPaysVnd: 0,
      guestGetsBackVnd: 1_840_000,
      paid: [],
    });
    expect(
      settleReturn({
        charges: [damage(2_500_000, 'Vỡ đèn')],
        rentRefundVnd: 0,
        depositHeldVnd: 2_000_000,
      }),
    ).toMatchObject({
      deducted: [{ category: 'DAMAGE', amountVnd: 2_000_000 }],
      paid: [{ category: 'DAMAGE', amountVnd: 500_000 }],
      depositRefundVnd: 0,
      guestPaysVnd: 500_000,
    });
    expect(
      settleReturn({ charges: [], rentRefundVnd: 100_000, depositHeldVnd: 2_000_000 }),
    ).toMatchObject({ deductedVnd: 0, depositRefundVnd: 2_000_000, guestGetsBackVnd: 2_100_000 });
    ```

  - **Schema request** (của Task 1):
    - `returnContractRequestSchema`: `rentRefund` có lý do rỗng thì lỗi; `feeItems` trùng id thì lỗi; số lượng 11 thì lỗi.
    - `swapVehicleRequestSchema`: lý do rỗng thì lỗi.
    - `extendContractRequestSchema`: `requestId` không phải uuid thì lỗi.
- [ ] **Step 3: Chạy test.** Lệnh: `cd packages/contracts && pnpm test`. Expected: FAIL vì các hàm và schema chưa có.
- [ ] **Step 4: Cài đặt** theo Interfaces.
  - `rentDueVnd`: số kỳ đã bắt đầu `k = floor(max(0, elapsed) / (30 × DAY)) + 1`; phần thời gian được tính = `min(duration, k × 30 × DAY)`; tiền = `roundToThousand(paper × phần đó / duration)`, riêng khi phần đó bằng cả `duration` thì trả đúng `paper`.
  - `firstPeriodRentVnd` giữ tên và kết quả cũ; các test của kế hoạch 4 vẫn phải qua.
- [ ] **Step 5: Chạy lại.** Lệnh: `cd packages/contracts && pnpm test && pnpm build`. Expected: PASS. Sau đó `pnpm -r typecheck`: Expected không có lỗi, vì Task 1 chỉ thêm.
- [ ] **Step 6: Commit** — `feat(contracts): rent due by period, extension quote, rental segments, return settlement`

---

### Task 2: A3 — mô hình dữ liệu, đọc hợp đồng, sửa tiền

**Files:**

- Modify: `apps/api/prisma/schema.prisma`; Create: `apps/api/prisma/migrations/<ts>_addenda_returns/migration.sql`
- Create: `apps/api/src/common/schedule/photo-kinds.ts` (thay `photo-kinds-by-contract.ts`)
- Modify: `apps/api/src/modules/contracts/{contracts.rules.ts, contracts.service.ts, contracts.controller.ts, payments.controller.ts}`, `apps/api/src/modules/holds/holds.service.ts` (chỉ đổi import)
- Modify: `packages/contracts/src/{contracts.ts, contracts.test.ts, photos.ts, photos.test.ts}`: các phần đánh dấu "(Task 2)" ở Interfaces của Task 1
- Modify (chỉ để compile và hiện nhãn): `apps/admin/src/testing/msw/handlers.ts` (fixture có các trường mới), `apps/admin/src/i18n/messages/vi.json` (`contracts.categories.*`, `contracts.ledgerMethods.*`, `photos.kinds.DAMAGE`, `photos.kinds.MESSAGE`), chỗ gọi `missingPhotoKinds`
- Test: `apps/api/test/contracts.e2e-spec.ts`

**Interfaces:**

- Consumes: Task 1.
- **Prisma, enum:**
  - `ContractStatus` thêm `RETURNED`;
  - `PaymentMethod` thêm `DEPOSIT` (chỉ dùng cho `Payment`, không bao giờ cho tiền cọc);
  - `PaymentCategory` thêm `LATE_FEE`, `PICKUP`, `DAMAGE`;
  - `AdjustmentLine` thêm `LATE_FEE`, `PICKUP`;
  - `DepositMovementKind` thêm `DEDUCTED`, `REFUNDED`;
  - `PhotoKind` thêm `DAMAGE`, `MESSAGE`;
  - `PhotoOwnerType` thêm `RETURN`, `SWAP_OLD`, `SWAP_NEW`, `EXTENSION`.
- **Prisma, cột mới:**
  - `Contract.pricedModelId` (FK tới `BikeModel`, `Restrict`).
  - `PriceAdjustment.extensionId?` (FK tới `ContractExtension`).
  - `Payment.feeItemId?` (FK tới `FeeItem`, `Restrict`).
- **Prisma, model mới:**
  - `ContractExtension`: `id`, `requestId` (Uuid, unique), `contractId`, `previousReturnAt`, `newReturnAt`, `listedExtraVnd`, `paperExtraVnd`, `note`, `createdById`, `createdAt`; index `contractId`.
  - `VehicleSwap`: `id`, `requestId` (unique), `contractId`, `fromVehicleId`, `toVehicleId`, `swappedAt`, `fromOdometerKm`, `fromFuelPercent`, `toOdometerKm`, `toFuelPercent`, `reason`, `createdById`, `createdAt`; index `contractId`, `fromVehicleId`, `toVehicleId`.
  - `ContractReturn`: `id`, `requestId` (unique), `contractId` (unique), `returnedAt`, `odometerKm`, `fuelPercent`, `helmetsBack`, `raincoatsBack`, `registrationCopyBack`, `condition`, `pickupAddress?`, `pickupDistanceMeters?`, `pickupRoutedDistanceMeters?`, `pickupEstimateId?`, `listedLateFeeVnd`, `paperLateFeeVnd`, `listedPickupFeeVnd`, `paperPickupFeeVnd`, `depositRefundVnd`, `depositRefundMethod`, `createdById`, `createdAt`.
- **`photo-kinds.ts`:** `photoKindsByOwner(db, ownerType: PhotoOwnerType, ownerIds: readonly string[]): Promise<Map<string, PhotoKind[]>>`.
- **`contracts.rules.ts`:**
  - `CONTRACT_INCLUDE` thêm `extensions`, `swaps` (kèm biển số hai xe), `return`, `deposits`.
  - `toContract(row, photoKinds: ContractPhotoKinds, now)`, trong đó `ContractPhotoKinds = { handover: PhotoKind[]; return: PhotoKind[]; swaps: Map<string, { old: PhotoKind[]; new: PhotoKind[] }> }`. Hàm này tính:
    - `heldVnd` = cọc nhận − cọc trừ − cọc hoàn;
    - `rentPaidVnd` = tổng `Payment` loại `RENT`, kể cả số âm;
    - `rentOwingVnd` = `max(0, rentDueVnd(paperRentVnd, thời gian thuê, thời gian trôi qua tới giờ trả thật hoặc bây giờ) − rentPaidVnd)`;
    - `handoverOdometerKm` = `toOdometerKm` của lần đổi xe cuối, hoặc `pickupOdometerKm` nếu chưa đổi.
  - Hàm báo lỗi `contractNotActive()`: 409, `CONTRACT_NOT_ACTIVE`.
- **`contracts.service.ts`:**
  - `create` ghi `pricedModelId`.
  - `update`:
    - hợp đồng không còn `ACTIVE` thì báo `contractNotActive()`;
    - sửa tiền trên giấy thì tính lại dòng điều chỉnh `RENT` và `DELIVERY` có `extensionId = null`; lý do bắt buộc khi có dòng nào;
    - sửa tiền cọc thì cập nhật dòng `RECEIVED`.
  - `recordPayment`: nhận số âm; hợp đồng đã trả vẫn ghi được.
  - `list`: lọc theo `status`. Với `RETURNED` thì sắp theo giờ trả, mới nhất trước, tối đa 50 dòng (như đơn đã đóng ở kế hoạch 3).

- [ ] **Step 1: Viết test.**
  - `packages/contracts`:
    - `recordPaymentRequestSchema`: số âm với ghi chú `''` thì lỗi ở `note`; số âm với ghi chú `'Nhập thừa'` thì qua; số 0 thì lỗi; loại `LATE_FEE` thì qua.
    - `photos.test.ts`: `missingPhotoKinds('RETURN', ['VEHICLE_FRONT'])` là `['VEHICLE_REAR', 'VEHICLE_LEFT', 'VEHICLE_RIGHT', 'ODOMETER']`; `REQUIRED_PHOTO_KINDS.EXTENSION` là `[]`; `PHOTO_KINDS_BY_OWNER.SWAP_NEW` không có `DAMAGE`.
  - E2e trong `contracts.e2e-spec.ts`:
  - **"corrects the paper amounts and the deposit with a reason, and logs it":**
    - PATCH `paperRentVnd: 420_000` với lý do rỗng: `422 ADJUSTMENT_REASON_REQUIRED`.
    - Có lý do `'Khách quen'`: `adjustments` là `[{ line: 'RENT', kind: 'DISCOUNT', amountVnd: 30_000 }]`.
    - Sửa `deposit: { amountVnd: 1_500_000, method: 'TRANSFER' }`: `deposit.heldVnd` là `1_500_000`.
    - Có dòng nhật ký `CONTRACT_UPDATED`, với `before.paperRentVnd` là `450_000`.
  - **"takes a correction back with a reason, as a negative payment":**
    - `amountVnd: -50_000` với ghi chú rỗng: 400 kèm lỗi ở `note`.
    - Với ghi chú `'Nhập thừa'`: 201, và `rentPaidVnd` giảm 50.000.
  - **"reads what is owed and held":** hợp đồng 45 ngày (3.750.000), đã thu 2.500.000.
    - `rentOwingVnd` là `0`;
    - `deposit.heldVnd` là `2_000_000`;
    - `handoverOdometerKm` bằng `pickupOdometerKm`;
    - `pricedModelId` là dòng của xe.
- [ ] **Step 2: Chạy.** Lệnh: `cd packages/contracts && pnpm test`, rồi `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- contracts`. Expected: FAIL.
- [ ] **Step 3: Cài đặt schema Prisma và migration.**
  - Tạo bằng `pnpm exec prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script > …`.
  - Sửa tay `priced_model_id`: thêm cột nullable trước, `UPDATE contracts c SET priced_model_id = v.bike_model_id FROM vehicles v WHERE v.id = c.vehicle_id`, rồi mới `SET NOT NULL`.
  - Chạy `prisma migrate deploy` và `prisma generate`.
- [ ] **Step 4: Cài đặt** phần đọc hợp đồng, sửa tiền, khoản điều chỉnh âm và danh sách theo Interfaces.
- [ ] **Step 5: Chạy lại.** Lệnh: `cd packages/contracts && pnpm test && pnpm build`; `cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e`; `cd apps/admin && pnpm typecheck && pnpm test`. Expected: PASS. Các e2e của kế hoạch 4 cũng phải qua.
- [ ] **Step 6: Commit** — `feat(api): addenda and return tables, money corrections, deposit held and rent owing`

---

### Task 3: A3 — phụ lục gia hạn và đổi xe; lịch theo đoạn

**Files:**

- Create: `apps/api/src/modules/contracts/{extensions.service.ts, swaps.service.ts}`
- Modify: `apps/api/src/modules/contracts/{contracts.controller.ts, contracts.module.ts, contracts.rules.ts}`, `apps/api/src/common/schedule/find-conflicts.ts` (+ `.spec.ts`), `apps/api/src/modules/holds/{holds.service.ts, holds.controller.ts}`
- Modify: `packages/contracts/src/{holds.ts, holds.test.ts, calendar.ts}` (phần "(Task 3)"), `apps/admin/src/testing/msw/handlers.ts` (mục lịch có `segment`, `returned`)
- Test: `apps/api/test/addenda.e2e-spec.ts`

**Interfaces:**

- Consumes: Task 1 (`extensionQuote`, `rentDueVnd`, `contractSegments`, các schema request) và Task 2.
- **Endpoint:**
  - `POST /contracts/:id/extensions` và `POST /contracts/:id/swaps`: lần đầu trả `201`; cùng `requestId` gửi lại thì trả `200`. Policy là `Update Contract`.
  - `POST /holds/check` nhận thêm `contractId`.
- **`ExtensionsService.extend(actorId, contractId, input): Promise<SavedContract>`**, trong một transaction:
  1. Khóa dòng xe đang thuê và dòng hợp đồng.
  2. Kiểm điều kiện: hợp đồng phải `ACTIVE`; `newReturnAt` phải sau `returnAt` (nếu không thì `422 EXTENSION_NOT_LATER`, lỗi ở `newReturnAt`).
  3. Kiểm lịch: `findConflicts` trong `[returnAt, newReturnAt)`, bỏ qua chính hợp đồng này.
  4. Tính tiền:
     - `extensionQuote` lấy giá niêm yết thêm;
     - nếu dòng điều chỉnh khác niêm yết thì cần lý do;
     - `payment.rentVnd` không được vượt `paperRentVnd` mới − số đã thu.
  5. Ghi: phụ lục, dòng điều chỉnh (gắn `extensionId`), khoản thu (nếu > 0), các trường mới của hợp đồng, nhật ký `CONTRACT_EXTENDED`.
- **`SwapsService.swap(actorId, contractId, input): Promise<SavedContract>`**, trong một transaction:
  1. **Khóa và kiểm xe mới:** khóa xe mới; xe mới trùng xe cũ thì `422 SWAP_SAME_VEHICLE`; xe mới không còn dùng thì `REFERENCE_INACTIVE`.
  2. **Kiểm giờ đổi:** ngoài khoảng cho phép thì `422 TIME_OUT_OF_RANGE`, lỗi ở `swappedAt`.
  3. **Kiểm km:** `fromOdometerKm` nhỏ hơn `handoverOdometerKm` thì `422 ODOMETER_BELOW_HANDOVER`, lỗi ở `fromOdometerKm`.
  4. **Kiểm bằng lái:** người lái phải đủ bằng cho dòng của xe mới; thiếu thì cần cam kết, và hợp đồng được đánh dấu `unlicensedDriver`.
  5. **Kiểm lịch xe mới:** trong `[swappedAt, max(returnAt, now))`.
  6. **Ghi:**
     - phụ lục;
     - `contract.vehicleId` = xe mới;
     - km của xe cũ và xe mới;
     - xe cũ chuyển `technicalStatus = 'MAINTENANCE'` nếu được chọn;
     - nhật ký `VEHICLE_SWAPPED`.
- **`findConflicts`:**
  - Truy vấn hợp đồng `ACTIVE` mà xe đang thuê là `vehicleId`, hoặc có phụ lục đổi xe mà `fromVehicleId`/`toVehicleId` là `vehicleId`.
  - Lọc theo `contractSegments` của xe đó.
  - Bỏ qua `excludeContractId` (lấy từ `contractId`).
- **Lịch xe:** hợp đồng `ACTIVE` sinh mỗi đoạn một mục, với `segment` theo thứ tự và `returned: false`. Chỉ đoạn cuối có thể `overdue`.

- [ ] **Step 1: Viết test.** Hợp đồng nhận xe từ 1 ngày trước, giá Lead, 3 ngày, đã thu 450.000.
  - `addenda.e2e-spec.ts`:
    - **"extends a rental: listed and paper extra, the payment due, a log, the new return on the calendar":**
      - Gia hạn lên 5 ngày, tiền thêm trên giấy 300.000, thu 300.000.
      - Kết quả: `listedRentVnd` 750.000, `paperRentVnd` 750.000, `extensions[0]` là `{ listedExtraVnd: 300_000, paperExtraVnd: 300_000 }`, `rentOwingVnd` 0.
      - Có nhật ký `CONTRACT_EXTENDED`.
      - Mục `CONTRACT` trên lịch kết thúc ở giờ trả mới.
    - **"asks a reason for an extension below the listed price, and keeps it on the extension":**
      - Thiếu lý do: `422 ADJUSTMENT_REASON_REQUIRED`.
      - Có lý do: `adjustments` có dòng `RENT`/`DISCOUNT` 50.000.
    - **"warns when an extension runs into another guest's hold":** có đơn giữ của "Ana Lima" ngay sau giờ trả cũ.
      - `POST /holds/check` kèm `contractId` trả về một xung đột `HOLD` mang `customerName` "Ana Lima", và không có xung đột với chính hợp đồng.
      - Gửi gia hạn không xác nhận: `409 SCHEDULE_CONFLICT`. Có `acknowledgeConflicts`: 201.
    - **"refuses a return no later than the current one; the same request twice is one extension":**
      - Giờ trả mới không sau giờ cũ: 422.
      - Gửi cùng `requestId` hai lần: lần hai trả 200 và chỉ có 1 phụ lục.
    - **"swaps the bike: the old one is free from the swap, the new one busy to the return, odometers and maintenance":**
      - Đổi lúc 2 giờ trước, `fromOdometerKm` 1.300, `toOdometerKm` 5.000, có chọn bảo dưỡng.
      - `contract.vehicle.id` là xe mới.
      - Xe cũ có `odometerKm` 1.300 và `MAINTENANCE`; xe mới có `odometerKm` 5.000.
      - `/holds/check` cho xe cũ, tính từ bây giờ: không có xung đột `CONTRACT`. Cho xe mới: có xung đột `CONTRACT`.
      - Lịch có 2 mục với `segment` 0 và 1.
      - Có nhật ký `VEHICLE_SWAPPED`.
    - **"asks the undertaking when the new bike needs a higher licence; refuses the same bike, a time before the handover, and a returned contract":**
      - Cần cam kết: `422 UNLICENSED_NOT_ACKNOWLEDGED`.
      - Cùng xe: `SWAP_SAME_VEHICLE`. Giờ trước lúc giao: `TIME_OUT_OF_RANGE`.
      - Hợp đồng `RETURNED`, tạo trực tiếp bằng Prisma trong test: 409 `CONTRACT_NOT_ACTIVE`.
  - `find-conflicts.spec.ts`: một hợp đồng có đổi xe chỉ chiếm xe cũ trước giờ đổi.
  - `holds.test.ts`: request kiểm lịch không có `contractId` thì giá trị là `null`.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- addenda`. Expected: FAIL (404).
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/api && pnpm test && LOG_LEVEL=silent pnpm test:e2e`. Expected: PASS; e2e của đơn giữ và hợp đồng không đổi.
- [ ] **Step 5: Commit** — `feat(api): extension and swap addenda; the schedule follows each bike of a rental`

---

### Task 4: A3 — biên bản trả xe và trừ cọc

**Files:**

- Create: `apps/api/src/modules/contracts/returns.service.ts`
- Modify: `apps/api/src/modules/contracts/{contracts.controller.ts, contracts.module.ts, contracts.rules.ts}`, `apps/api/src/common/schedule/find-conflicts.ts`, `apps/api/src/modules/holds/holds.service.ts`
- Test: `apps/api/test/returns.e2e-spec.ts`

**Interfaces:**

- Consumes: Task 1 (`settleReturn`, `rentDueVnd`, `lateFee`, `deliveryFee`), Task 2, Task 3 (`contractSegments` trong `findConflicts`).
- **Endpoint:** `POST /contracts/:id/return`. Lần đầu trả `201`; cùng `requestId` gửi lại thì trả `200`.
- **`ReturnsService.return(actorId, contractId, input): Promise<SavedContract>`**, trong một transaction:
  1. **Khóa và kiểm hợp đồng:** khóa hợp đồng và xe; hợp đồng phải `ACTIVE`.
  2. **Kiểm giờ trả:** từ giờ giao chiếc xe đang thuê tới bây giờ cộng 5 phút; ngoài khoảng đó thì `TIME_OUT_OF_RANGE`.
  3. **Kiểm km:** `odometerKm` nhỏ hơn `handoverOdometerKm` thì `ODOMETER_BELOW_HANDOVER`.
  4. **Bảng phí:** mục nào không còn dùng thì `FEE_ITEM_INACTIVE`.
  5. **Tính tiền:**
     - Phí trễ niêm yết = `lateFee(dòng tính giá, số ngày thuê theo rentalPrice, max(0, phút trễ))`.
     - Phí lấy xe niêm yết dùng `citedDistance` và `deliveryFee`.
     - Dòng điều chỉnh `LATE_FEE`/`PICKUP` khác niêm yết thì cần lý do.
     - Các khoản phải thu, theo thứ tự: tiền thuê còn thiếu; phí trễ trên giấy; phí lấy xe trên giấy; mỗi mục bảng phí (số tiền = giá × số lượng, ghi chú = tên mục × số lượng); mỗi hư hỏng.
     - Gọi `settleReturn` với cọc đang giữ.
  6. **Ghi:**
     - `ContractReturn`;
     - mỗi dòng `deducted` thành một `Payment` với method `DEPOSIT`;
     - mỗi dòng `paid` thành một `Payment` với `payment.method` (kèm ngoại tệ ở dòng đầu, nếu có);
     - hoàn tiền thuê thành `Payment` `RENT` âm, method = `depositRefundMethod`, ghi chú = lý do;
     - tiền cọc: `DEDUCTED` (nếu > 0) và `REFUNDED` (nếu > 0);
     - hợp đồng chuyển `RETURNED`; km của xe = `odometerKm`;
     - nhật ký `CONTRACT_RETURNED`.
- **`contractSegments` với `RETURNED`:** dừng ở `returnedAt`. `findConflicts` truy vấn thêm các hợp đồng `RETURNED` có `returnedAt` sau đầu khoảng thời gian đang hỏi.
- **Lịch:** hiện hợp đồng `RETURNED` trong khoảng đang xem, với `returned: true` và `overdue: false`.

- [ ] **Step 1: Viết test** trong `returns.e2e-spec.ts`. Giá Lead; cọc 2.000.000 tiền mặt; bảng phí có "Mất mũ" 100.000; cài đặt giao xe như kế hoạch 2 (2 km miễn phí, 15.000 đ/km). Giờ trả trong test làm tròn tới phút, trước bây giờ 1 phút.
  - **"takes a bike back on time: no fee, the whole deposit back, the bike free, the rental listed as returned":**
    - Không có `Payment` mới.
    - `depositMovements` gồm `RECEIVED` 2.000.000 và `REFUNDED` 2.000.000 `CASH`.
    - `status` là `RETURNED`; km của xe = km trả.
    - `/holds/check` của xe từ bây giờ: không có xung đột `CONTRACT`.
    - `GET /contracts?status=RETURNED` có hợp đồng này.
    - Có nhật ký `CONTRACT_RETURNED`.
  - **"charges a return 3 hours late, a lost helmet and the pickup, all from the deposit":** `returnAt` sớm hơn giờ trả đúng 180 phút; lấy xe ở 3,4 km.
    - Các khoản thu: `LATE_FEE` 90.000 `DEPOSIT`; `PICKUP` 15.000 `DEPOSIT`; `DAMAGE` 100.000 `DEPOSIT`, ghi chú có "Mất mũ".
    - `DEDUCTED` 205.000; `REFUNDED` 1.795.000.
  - **"does not charge 59 minutes late, and charges 61 minutes as two hours":**
    - Trễ 59 phút: `listedLateFeeVnd` 0.
    - Trễ 61 phút (hợp đồng khác): 60.000.
  - **"needs a reason for a late fee on paper below the listed one":**
    - Không có lý do: `422 ADJUSTMENT_REASON_REQUIRED`.
    - Có lý do: dòng điều chỉnh `LATE_FEE`/`DISCOUNT`.
  - **"lets the guest pay what the deposit does not cover, and refunds a transfer deposit in cash":** cọc chuyển khoản; hư hỏng 2.500.000; khách trả thêm bằng tiền mặt.
    - `DAMAGE` 2.000.000 `DEPOSIT` và `DAMAGE` 500.000 `CASH`.
    - Không có `REFUNDED`.
    - `deposit.heldVnd` là 0.
  - **"refunds rent on an early return only with a reason":**
    - `rentRefund` có lý do rỗng: 400.
    - Có lý do: `RENT` −100.000, `method` = `depositRefundMethod`.
  - **"charges the rent of a started period still unpaid":** hợp đồng 45 ngày nhận xe từ 35 ngày trước, đã thu 2.500.000, trả lúc này.
    - `RENT` 1.250.000 `DEPOSIT`; `REFUNDED` 750.000.
  - **"after a swap, checks the km against the new bike and prices the late fee by the first model":**
    - Đổi sang dòng SH 160, `toOdometerKm` 5.000.
    - Trả với km 4.999: `ODOMETER_BELOW_HANDOVER`.
    - Trả với km 5.100, trễ 2 giờ: `listedLateFeeVnd` = 60.000, tính theo giá giờ của Lead.
  - **"returns once: the same request again is the same contract; a second return or a return before the handover is refused":**
    - Gửi lại cùng request: 200, và chỉ có 1 `ContractReturn`.
    - Request mới cho hợp đồng đã trả: 409 `CONTRACT_NOT_ACTIVE`.
    - Giờ trả trước giờ giao: `TIME_OUT_OF_RANGE`.
  - **"shows a returned rental on the calendar up to its real return":**
    - Mục lịch có `returned: true`.
    - `returnAt` của mục đó = giờ trả thật.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- returns`. Expected: FAIL (404).
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): the return record: late fee, pickup, fee table, deposit deducted and refunded`

---

### Task 5: A3 — ảnh theo dịp

**Files:**

- Modify: `apps/api/src/modules/photos/{photos.service.ts, photos.rules.ts, photos.controller.ts}`, `apps/api/src/modules/contracts/{contracts.rules.ts, contracts.service.ts}`, `apps/api/src/common/schedule/photo-kinds.ts`
- Modify: `packages/contracts/src/{photos.ts, photos.test.ts}`: `photoUploadFieldsSchema` thêm `ownerType`
- Test: `apps/api/test/photos.e2e-spec.ts`

**Interfaces:**

- Consumes: Task 2 (`REQUIRED_PHOTO_KINDS`, `PHOTO_KINDS_BY_OWNER`).
- `photoUploadFieldsSchema` thêm `ownerType`; loại ảnh không thuộc dịp đó thì lỗi ở `kind`, key `photoKindNotAllowed`.
- **`storageKeyFor(ownerType, ownerId, clientId)`:** tiền tố theo dịp là `contracts`, `returns`, `swaps-old`, `swaps-new`, `extensions`, `drivers`, `bike-models`. Mọi dịp đều ở bucket riêng tư, trừ `BIKE_MODEL`.
- **`assertOwnerExists(ownerType, ownerId)`:**
  - `CONTRACT` và `RETURN` → hợp đồng;
  - `SWAP_OLD` và `SWAP_NEW` → phụ lục đổi xe;
  - `EXTENSION` → phụ lục gia hạn;
  - không có thì 404.
- **Đọc hợp đồng:** điền `missingPhotoKinds` (giao xe), `return.missingPhotoKinds`, `swaps[].missingOldPhotoKinds` và `missingNewPhotoKinds` bằng `photoKindsByOwner`.
- **Lịch:** `missingPhotos` = còn thiếu ảnh ở bất kỳ dịp nào.

- [ ] **Step 1: Viết test.**
  - `photos.test.ts`: `{ ownerType: 'EXTENSION', kind: 'ODOMETER' }` thì lỗi; `{ ownerType: 'RETURN', kind: 'DAMAGE' }` thì qua.
  - `photos.e2e-spec.ts` (các test cũ gửi thêm `ownerType`):
  - **"takes return photos for a contract and lists them apart from the handover ones":**
    - Gửi ảnh `RETURN`/`VEHICLE_FRONT`: 201.
    - `GET /photos?ownerType=RETURN&ownerId=…` có 1 ảnh; `ownerType=CONTRACT` vẫn 0.
    - Khóa S3 bắt đầu bằng `returns/<contractId>/`.
  - **"refuses a kind that does not belong to the occasion, and an owner of another type":**
    - `EXTENSION`/`ODOMETER`: 400, lỗi ở `kind`.
    - `SWAP_OLD` với id của một hợp đồng: 404.
  - **"lists what a returned contract and a swap still miss":**
    - Sau khi trả xe, chỉ gửi ảnh mặt trước: `return.missingPhotoKinds` còn 4 loại.
    - Sau khi đổi xe, chưa gửi ảnh nào: `swaps[0].missingNewPhotoKinds` có 5 loại.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- photos`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/api && pnpm test && LOG_LEVEL=silent pnpm test:e2e`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): photos by occasion: handover, return, both sides of a swap, extension`

---

### Task 6: A2 — nền cho phụ lục và trả xe

**Files:**

- Modify: `apps/admin/src/lib/photos/{photo-queue-store.ts, photo-queue.ts, photos-api.ts, use-photo-queue-runner.ts}` (+ test)
- Modify: `apps/admin/src/components/ui/photo-button/*`, `apps/admin/src/components/rental/delivery-fields/*`
- Modify: `apps/admin/src/features/contracts/components/photo-checklist/*`, `apps/admin/src/features/contracts/api/contracts-api.ts`
- Modify: `apps/admin/src/i18n/messages/vi.json`, `apps/admin/src/testing/msw/handlers.ts`
- Modify: `packages/contracts/src/photos.ts`: bỏ `photoOwnerTypeOf` và `REQUIRED_CONTRACT_PHOTO_KINDS` khi admin không còn dùng

**Interfaces:**

- Consumes: Task 1 (schema), Task 2–5 (endpoint).
- **`QueuedPhoto`:**
  - Thêm `ownerType: PhotoOwnerType`.
  - IndexedDB lên version 2. Bản ghi cũ không có `ownerType` thì đọc như sau: `DRIVER_LICENSE` → `DRIVER`, `BIKE_MODEL` → `BIKE_MODEL`, còn lại → `CONTRACT`.
  - `NewQueuedPhoto` có thêm `ownerType`; `photosApi.upload` gửi thêm `ownerType`.
- **`PhotoButton`:** props `{ kind, ownerType, ownerId, label }`.
- **`PhotoChecklist`:**
  - Props `{ ownerType: PhotoOwnerType; ownerId: string; missingKinds: readonly PhotoKind[]; title?: string }`.
  - Mỗi loại trong `PHOTO_KINDS_BY_OWNER[ownerType]` là một hàng. Loại bắt buộc thì có nhãn "Chưa có" khi còn thiếu; loại không bắt buộc thì chỉ hiện số ảnh.
  - Hàng chờ được lọc theo `ownerId` và `ownerType`.
  - Phần ảnh bằng lái chuyển ra trang hợp đồng, thành component `DriverLicencePhotos`.
- **`DeliveryFields`:** thêm prop `purpose: 'delivery' | 'pickup'`, mặc định `'delivery'`. Với `'pickup'`, nhãn đọc từ `delivery.pickup.*` ("Tới lấy xe", "Địa chỉ lấy xe").
- **`contractsApi`:**
  - thêm `extend(id, body)`, `swap(id, body)`, `returnContract(id, body)`;
  - `update` nhận thêm các trường tiền;
  - `recordPayment` nhận số âm.
- **`vi.json`:** `photos.kinds.DAMAGE`, `photos.kinds.MESSAGE`, `photos.owners.*`, `delivery.pickup.*`, `errors.<6 mã mới>`.

- [ ] **Step 1: Viết test.**
  - `photo-queue-store.test.ts` **"reads a photo queued before occasions as its old owner":** ghi thẳng một bản ghi version 1 bằng IDB, mở lại thì đọc ra `ownerType: 'CONTRACT'`.
  - `photos-api.test.ts`: body gửi đi có `ownerType=RETURN`.
  - `photo-checklist.test.tsx` **"lists the return photos: four sides and the odometer required, damage optional":**
    - có 6 hàng;
    - 5 nhãn "Chưa có";
    - nút "Ảnh hư hỏng" gửi ảnh với `ownerType: 'RETURN'`.
  - `delivery-fields.test.tsx`: `purpose="pickup"` hiện nhãn "Tới lấy xe".
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm exec vitest run src/lib/photos src/features/contracts/components/photo-checklist src/components/rental/delivery-fields`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces. Trang hợp đồng hiện tại dùng `PhotoChecklist` cho `CONTRACT` với `missingKinds = contract.missingPhotoKinds`.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test`. Expected: PASS, kể cả test của trang hợp đồng ở kế hoạch 4.
- [ ] **Step 5: Commit** — `feat(admin): photos by occasion in the queue and checklist; pickup through the delivery fields`

---

### Task 7: A2 — trang gia hạn và trang đổi xe

**Files:**

- Create: `apps/admin/src/features/contracts/model/{use-extension-form.ts, use-swap-form.ts}`
- Create: `apps/admin/src/features/contracts/components/{extension-page/*, swap-page/*}` (mỗi trang gồm page, hook, css, test)
- Modify: `apps/admin/src/app/app-routes.tsx`, `apps/admin/src/i18n/messages/vi.json`

**Interfaces:**

- Consumes: Task 6; `ConflictWarning` (prop `confirmLabel`); `RiderUndertaking`; `DateTimeField`, `MoneyField`, `NumberField`, `SliderField`; `holdsApi.check` (có `contractId`).
- **Route `/contracts/:id/extend`** (`ADM-RENT04`), thứ tự form:
  1. Giờ trả hiện tại (chỉ đọc), rồi giờ trả mới.
  2. Giá niêm yết thêm, tính bằng `extensionQuote` với giá của dòng `pricedModelId` lấy từ fleet query.
  3. Tiền thêm trên giấy, mặc định = niêm yết thêm. Khác niêm yết thì hiện ô lý do.
  4. Thu ngay: mặc định = `rentDueVnd(giấy mới, thời gian mới, thời gian đã trôi qua) − rentPaidVnd`. Kèm hình thức và ngoại tệ (dùng chung cách của hộp thoại thu tiền).
  5. Ghi chú.
  - **Lưu:**
    - Trước khi lưu, gọi `/holds/check` với `{ vehicleId, pickupAt: returnAt cũ, returnAt: mới, holdId: null, contractId }`.
    - Có xung đột thì hiện `ConflictWarning` với nhãn nút "Vẫn gia hạn".
    - Lưu xong thì về trang hợp đồng. Ảnh tin nhắn chụp ở thẻ phụ lục (Task 9).
- **Route `/contracts/:id/swap`** (`ADM-RENT05`), thứ tự form:
  1. Xe mới: các xe đang dùng, trừ xe hiện tại.
  2. Giờ đổi, mặc định bây giờ.
  3. Xe cũ: km, mức xăng.
  4. Xe mới: km (mặc định = km hiện tại của xe đó), mức xăng.
  5. Lý do.
  6. "Đưa xe cũ vào bảo dưỡng", mặc định bật.
  7. Cam kết, khi người lái thiếu bằng cho dòng xe mới.
  - **Lưu:** kiểm lịch xe mới, có xung đột thì nút đọc "Vẫn đổi xe". Lưu xong thì về trang hợp đồng.
- **Cả hai form:** `requestId` tạo một lần cùng form; dùng chung `renameFieldErrors` và `formResolver(schema, formFieldOf)`; báo `common.checkFields` khi có lỗi.

- [ ] **Step 1: Viết test** (MSW).
  - `extension-page.test.tsx`:
    - **"quotes the extra rent, asks a reason below it, and takes the rent due":**
      - Giờ trả mới thêm 2 ngày: "Giá niêm yết thêm" là 300.000; "Thu ngay" là 300.000.
      - Nhập 250.000 mà không có lý do: lỗi ở ô lý do.
      - Có lý do: body POST có `paperExtraVnd: 250_000`, `adjustmentReason`, `payment.rentVnd: 250_000`.
    - **"warns of another guest's hold and extends anyway":**
      - `/holds/check` trả về đơn giữ của "Ana Lima": hiện cảnh báo có tên này.
      - Bấm "Vẫn gia hạn": body có `acknowledgeConflicts: true`.
    - **"sends the same request id again after a lost answer".**
  - `swap-page.test.tsx`:
    - **"swaps to another bike with both odometers and sends the old one to maintenance":**
      - Danh sách chọn không có xe hiện tại.
      - Body có `toVehicleId`, `fromOdometerKm`, `toOdometerKm`, `sendOldToMaintenance: true`.
    - **"asks the undertaking when the new model needs a higher licence".**
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm exec vitest run src/features/contracts/components/extension-page src/features/contracts/components/swap-page`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): extension and bike swap pages`

---

### Task 8: A2 — trang trả xe

**Files:**

- Create: `apps/admin/src/features/contracts/model/use-return-form.ts`
- Create: `apps/admin/src/features/contracts/components/return-page/{return-page.tsx, use-return-page.ts, return-page.module.css, return-page.test.tsx, return-summary.tsx, fee-lines.tsx}`
- Modify: `apps/admin/src/app/app-routes.tsx`, `apps/admin/src/i18n/messages/vi.json`

**Interfaces:**

- Consumes: Task 1 (`lateFee`, `rentDueVnd`, `settleReturn`, `deliveryFee`), Task 6 (`PhotoChecklist` cho `RETURN`, `DeliveryFields` với `purpose="pickup"`), query bảng phí của kế hoạch 2.
- **Route `/contracts/:id/return`** (`ADM-RENT06`). Thứ tự form theo Phần 3 của mẫu giấy:
  1. Giờ trả, mặc định bây giờ.
  2. Km (gợi ý ≥ `handoverOdometerKm`), mức xăng.
  3. Đồ trả lại, mặc định bằng số đã giao. Ít hơn số đã giao thì hiện gợi ý "Thiếu 1 mũ", nhưng không tự thêm khoản phí.
  4. Tình trạng xe, kèm `PhotoChecklist` cho `RETURN`.
  5. Tới lấy xe: `DeliveryFields` với `purpose="pickup"`; phí niêm yết; ô phí trên giấy.
  6. Phí trả trễ: niêm yết, kèm dòng phụ "Trễ 3 giờ"; ô số trên giấy.
  7. Bảng phí: chọn mục và số lượng; hư hỏng khác: mô tả và số tiền (thêm hoặc bớt dòng).
  8. Hoàn tiền thuê (switch): số tiền và lý do.
  9. Lý do, khi số trên giấy khác niêm yết.
  10. **Tổng kết** (`ReturnSummary`, tính trên máy bằng `settleReturn` với `deposit.heldVnd`):
      - tiền thuê còn thiếu;
      - tổng phải thu;
      - trừ vào cọc;
      - khách trả thêm, kèm hình thức và ngoại tệ;
      - hoàn cọc, kèm hình thức ("Tiền mặt ở quầy" hoặc "Chủ tiệm chuyển khoản");
      - tổng khách nhận lại.
  11. Ghi chú, rồi nút "Lưu biên bản trả xe".
- `requestId` tạo một lần cùng form. Lưu xong thì về trang hợp đồng.

- [ ] **Step 1: Viết test** `return-page.test.tsx` (MSW).
  - **"charges three hours late and a lost helmet from the deposit, and says what the guest gets back":**
    - Hợp đồng có `returnAt` sớm hơn bây giờ 3 giờ.
    - "Phí trả trễ" là 90.000.
    - Chọn "Mất mũ" × 1.
    - Tổng kết hiện "Trừ vào cọc 190.000 đ" và "Hoàn cọc 1.810.000 đ".
    - Body POST có `paperLateFeeVnd: 90_000` và `feeItems: [{ feeItemId, quantity: 1 }]`.
  - **"asks a reason for a late fee written below the listed one".**
  - **"shows what the guest pays when the charges pass the deposit":** hư hỏng 2.500.000; tổng kết hiện "Khách trả thêm 500.000 đ" và ô hình thức.
  - **"refunds rent only with a reason".**
  - **"lists the return photos before saving":** có 5 nhãn "Chưa có".
  - **"sends the same request id again after a lost answer".**
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm exec vitest run src/features/contracts/components/return-page`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): the return record: late fee, pickup, fee table, damage and the deposit settlement`

---

### Task 9: A2 — trang hợp đồng, danh sách, lịch, đơn giữ

**Files:**

- Create: `apps/admin/src/features/contracts/components/{addenda-card/*, return-card/*, money-card/*}` (chuyển phần tiền ra khỏi `contract-page.tsx`)
- Modify: `apps/admin/src/features/contracts/components/{contract-page/*, contracts-page/*, contract-correction-form/*, payment-dialog/*}`
- Modify: `apps/admin/src/features/calendar/{model/calendar-bars.ts, components/calendar-page/*}`, `apps/admin/src/features/holds/components/hold-form-page/hold-form.tsx`, `apps/admin/src/i18n/messages/vi.json`

**Interfaces:**

- Consumes: Task 6–8.
- **Trang hợp đồng:**
  - Hợp đồng `ACTIVE`: nút "Gia hạn", "Đổi xe", "Trả xe" (`ButtonLink`).
  - Hợp đồng `RETURNED`: nhãn "Đã trả"; ẩn các nút thao tác và nút sửa.
- **`MoneyCard`:**
  - Tiền thuê: niêm yết và trên giấy (đã cộng gia hạn); đã thu; "Đến hạn chưa thu" (`rentOwingVnd`) kèm nút "Thu tiền" điền sẵn số này.
  - Các khoản thu:
    - nhãn theo loại (`contracts.categories.*`) và theo hình thức (`contracts.ledgerMethods.*`; `DEPOSIT` đọc là "Trừ vào cọc");
    - số âm hiện là "Trả lại".
  - Tiền cọc: số tiền, hình thức, đang giữ; các lần nhận, trừ, hoàn.
- **`AddendaCard`:** các phụ lục xếp theo thời gian.
  - Gia hạn: giờ trả cũ → mới, tiền thêm (niêm yết và trên giấy), người làm và lúc làm, `PhotoChecklist` cho `EXTENSION` với ảnh tin nhắn.
  - Đổi xe: biển số xe cũ → mới, giờ đổi, km và mức xăng của hai xe, lý do, `PhotoChecklist` cho `SWAP_OLD` và `SWAP_NEW`.
- **`ReturnCard`:** giờ trả, km, mức xăng, đồ trả lại, tình trạng, tới lấy xe, phí trễ, hoàn cọc và hình thức, `PhotoChecklist` cho `RETURN`.
- **Form sửa** (chỉ khi `ACTIVE`): thêm tiền thuê trên giấy, phí giao trên giấy, lý do, tiền cọc và hình thức.
- **Hộp thoại thu tiền:**
  - chọn loại khoản thu;
  - switch "Trả lại hoặc sửa sai": khi bật, số gửi đi là số âm và ghi chú bắt buộc.
- **Danh sách hợp đồng:** tab "Đang thuê" / "Đã trả", lấy từ `?status=`.
- **Lịch:**
  - thanh đã trả có `data-status="RETURNED"` và màu nhạt;
  - mỗi đoạn một thanh, `entryId` = `contractId` + `segment`.
- **Đơn giữ `CONVERTED`:** thẻ trạng thái hiện liên kết "Xem hợp đồng" tới `/contracts/<contractId>`.

- [ ] **Step 1: Viết test.**
  - `contract-page.test.tsx`:
    - **"offers extend, swap and return on a rental under way, and none once returned".**
    - **"shows the deposit method and what is held, and takes the rent owing":**
      - hiện "Chuyển khoản";
      - hiện "Đang giữ 2.000.000 đ";
      - nút "Thu tiền" mở hộp thoại với số 1.250.000.
    - **"lists an extension and a swap with their photos".**
    - **"shows the return record with its deposit refund".**
  - `payment-dialog` (qua trang hợp đồng): **"records a correction back with a reason as a negative amount":** body có `amountVnd: -50_000` và `note`.
  - `contract-correction-form`: **"corrects the paper rent with a reason"**; body có `paperRentVnd` và `adjustmentReason`.
  - `contracts-page.test.tsx`: **"lists returned contracts under their own tab".**
  - `calendar-page.test.tsx`: **"draws each bike of a swapped rental, and a returned rental muted".**
  - `hold-form-page.test.tsx`: **"links a converted hold to its contract".**
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm exec vitest run src/features`. Expected: FAIL ở các test mới.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): addenda and return on the contract page, returned tab, swapped and returned bars on the calendar`

---

### Task 10: Thử cả luồng trên stack Docker và cập nhật tiến độ

**Files:**

- Create: `apps/admin/e2e/{addenda.spec.ts, returns.spec.ts}`, `docs/phases/phase-1a/{F1a.09-phu-luc.md, F1a.10-tra-xe.md}`
- Modify: `apps/admin/e2e/support/rental.ts` (thêm `makeContract(page, …)`), `docs/phases/phase-1a/README.md`, `docs/phases/phase-1a/F1a.08-anh.md`

**Interfaces:** không có interface mới.

- [ ] **Step 1: Viết e2e.** Dùng `./support/csp-test`; tên khách, số hợp đồng và biển số riêng cho mỗi lượt chạy; ảnh tạo bằng `photoFile(page)`.
  - **`addenda.spec.ts`:** nhân viên ở khổ 375 px:
    - lập hợp đồng (giờ nhận là hôm qua) rồi gia hạn thêm 2 ngày;
    - đổi sang xe thứ hai và gửi đủ ảnh của hai xe;
    - trên lịch, tuần hiện tại có 2 thanh của khách này, mỗi xe một thanh.
  - **`returns.spec.ts`:** chủ tiệm ở 1440 px:
    - thêm "Mất mũ" vào bảng phí;
    - lập hợp đồng có giờ trả sớm hơn bây giờ 3 giờ;
    - trả xe kèm "Mất mũ" × 1;
    - tổng kết hiện số hoàn cọc;
    - lưu xong, hợp đồng nằm ở tab "Đã trả";
    - trên lịch, thanh của khách có `data-status="RETURNED"`.
- [ ] **Step 2: Build lại stack và chạy cả bộ e2e.**
  - Trước khi build, kiểm tra ổ C: còn ít nhất 10 GB trống (đĩa của Docker nằm trên C:).
  - Lệnh: `--profile tools build`, rồi `run --rm migrate`, rồi `up -d --wait`.
  - Expected: PASS trên chromium và webkit, không vi phạm CSP.
  - Xong thì xóa các image `<none>` của motorent.
- [ ] **Step 3: Thử tay ở 375 px và 1440 px, sáng và tối:**
  - trang gia hạn, trang đổi xe, trang trả xe (nhất là phần tổng kết);
  - thẻ phụ lục, thẻ biên bản trả xe, thẻ tiền;
  - tab "Đã trả";
  - lịch có thanh theo đoạn và thanh đã trả.

  Kiểm tra: tiền có dấu chấm nhóm, số âm hiện là "Trả lại", giờ đúng Đà Nẵng.

- [ ] **Step 4: Cập nhật tiến độ:**
  - F1a.09 (Phụ lục: `ADM-RENT04` gia hạn, `ADM-RENT05` đổi xe) và F1a.10 (Trả xe: `ADM-RENT06`) để "Xong", kèm checklist;
  - F1a.08 thêm bảng ảnh theo dịp;
  - `phase-1a/README.md`: kế hoạch 5 để "Xong", có liên kết.
- [ ] **Step 5: Commit** — `test(admin): end-to-end extension, swap and return; track F1a.09 and F1a.10`
