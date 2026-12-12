# Phase 1a, kế hoạch 6/7: Kiểm soát cho chủ tiệm — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:**

- **Nhân viên mở A2 là biết hôm nay làm gì:** xe sắp giao, xe sắp trả, xe trả trễ, đơn giữ quá giờ, và các việc cần sửa.
- **Chủ tiệm được báo** khi thiếu ảnh, km không khớp, thiếu số hợp đồng, tiền cuối ngày lệch hoặc chưa chốt, sao lưu không chạy.
- **Tiền cuối ngày:** mỗi người đếm két và chốt; A2 so với số dự kiến; chủ tiệm xác nhận khi nhận tiền.
- **Doanh thu** theo ngày, tháng, năm, theo xe và theo nhân viên, kèm danh sách giảm giá, phụ thu, trả lại, và xuất CSV. Chỉ chủ tiệm xem.
- **Tra cứu** hợp đồng theo nhân viên, xe, ngày, khách; **tra phạt nguội** từ biển số và thời điểm; **xem nhật ký** thao tác.

**Architecture:**

- `packages/contracts` có thêm quy tắc thuần: ngày của tiệm (giờ Đà Nẵng), cộng doanh thu, số tiền két dự kiến, đọc số hợp đồng và tìm số thiếu, cùng schema của các endpoint mới.
- **A3** có thêm các module `today`, `cash`, `alerts`, `revenue`, `lookup`, và phần đọc của `audit`. Cảnh báo tính lúc đọc, không có job chạy nền. Danh sách hợp đồng có thêm bộ lọc.
- **A2** có thêm trang Hôm nay thật, trang Tiền cuối ngày, Doanh thu, Tra phạt nguội, Nhật ký, Cuốn hợp đồng (trong Cài đặt), và bộ lọc tra cứu ở danh sách hợp đồng.

**Tech Stack:** như kế hoạch 5. Không thêm thư viện. CSV do A2 tự tạo.

**Spec:** `docs/superpowers/specs/2026-12-11-motorent-design.md` (đã duyệt 2026-12-12). Kế hoạch trước: `2026-12-12-phase-1a-0{1,2,3,4,5}-*.md`.

## Vị trí trong Phase 1a

| #     | Kế hoạch                                  | Kết quả dùng được                                                                                    |
| ----- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1     | Nền móng                                  | Đăng nhập, tài khoản, nhật ký thao tác (phần ghi), triển khai, sao lưu                               |
| 2     | Xe, giá và cài đặt                        | Cơ sở, dòng xe, xe, 4 mức giá và hàm tính giá, bảng phí, phí giao, cài đặt tiệm                      |
| 3     | Khách, đơn giữ, lịch xe                   | Khách, người lái, đơn giữ, lịch xe, tính quãng đường giao xe                                         |
| 4     | Hợp đồng và ảnh                           | Hợp đồng từ giấy, ảnh (S3), tiền cọc, khoản thu, giảm giá, phụ thu                                   |
| 5     | Gia hạn, đổi xe, trả xe                   | Phụ lục, biên bản trả xe, trừ cọc, hoàn cọc, sửa tiền                                                |
| **6** | **Kiểm soát cho chủ tiệm** (tài liệu này) | Hôm nay, cảnh báo, tiền cuối ngày, doanh thu và CSV, tra cứu, phạt nguội, xem nhật ký, cuốn hợp đồng |
| 7     | Hoàn thiện trước khi dùng thật            | Hiệu ứng Vitrea, tải lại app khi có bản mới, các việc về độ bền, sổ tay "trước khi dùng thật"        |

Kế hoạch 6 cũ ("Kiểm soát và hoàn thiện") được tách làm hai, vì gộp lại thì quá dài cho một nhánh.

**Không có trong kế hoạch này (kế hoạch 7):**

- hiệu ứng Vitrea (§6.7);
- A2 báo có bản mới và mời tải lại trang (quyết định 45 của kế hoạch 5);
- đăng xuất khi còn ảnh chờ gửi: cảnh báo, và ảnh chỉ gửi dưới tên người chụp (minor kế hoạch 4);
- giữ phiên khi mất một phản hồi làm mới token (minor kế hoạch 1);
- giờ của cron sao lưu so với đồng hồ VPS (minor kế hoạch 1);
- thanh quá giờ trên lịch chỉ phân biệt bằng màu (WCAG 1.4.1, minor kế hoạch 3);
- sổ tay "trước khi dùng thật": xóa dữ liệu giả, tạo tài khoản chủ tiệm, thử khôi phục.

**Phase 1b:** nút WhatsApp xin đánh giá khi trả xe; cài đặt kênh chat.

## Global Constraints

Mọi ràng buộc chung của các kế hoạch trước vẫn giữ nguyên:

- tiếng Việt cho tài liệu, code bằng tiếng Anh; i18n, api trả `code`;
- TypeScript strict; không barrel; tách JSX, logic và style; CSS token;
- test cho mọi thay đổi; Conventional Commits (tiêu đề ≤ 100 ký tự);
- giờ lưu UTC, hiển thị theo `Asia/Ho_Chi_Minh`;
- mọi thay đổi ghi nhật ký trong cùng transaction;
- dữ liệu trong test và tài liệu là dữ liệu giả.

Thêm cho kế hoạch này, chép từ spec:

- **Kiểm soát cho chủ tiệm** (§6.3.4):
  - A2 tự báo khi:
    - **thiếu số hợp đồng:** có số trên cuốn giấy đã dùng mà chưa nhập;
    - **số km không khớp:** km lúc giao khác km lần trả trước;
    - **lệch tiền cuối ngày:** mỗi nhân viên có bảng tiền mặt đã thu, tiền cọc đang giữ và tiền cọc đã hoàn. Cuối ngày nhân viên nhập số tiền mặt đếm được, A2 so với số dự kiến, và chủ tiệm bấm xác nhận khi nhận tiền.
  - Nhân viên sửa được chỗ nhập sai, nhưng mọi lần sửa đều được ghi lại.
  - Chủ tiệm xem danh sách giảm giá, phụ thu và hoàn tiền.
  - Nhân viên không xem được doanh thu và báo cáo.
  - Chủ tiệm xem được số lượt đang cho người không có bằng hợp lệ thuê, để nắm mức rủi ro.
  - **Tra phạt nguội:** từ biển số và thời điểm, tra ra hợp đồng và khách tương ứng.
- **Thiếu ảnh** (§6.3.3): hợp đồng còn thiếu ảnh sau 2 giờ thì chủ tiệm được báo.
- **Doanh thu** (§6.3.2):
  - Doanh thu của một ngày là tiền thực thu trong ngày đó, cả tiền mặt lẫn chuyển khoản, trừ các khoản hoàn tiền trong ngày.
  - Tiền cọc không tính vào doanh thu, trừ phần cọc bị khấu trừ.
  - Chuyển khoản vào tài khoản của chủ tiệm; tiền chuyển khoản không nằm trong số tiền mặt nhân viên đếm cuối ngày.
  - Khách trả ngoại tệ thì nhân viên ghi số VND, và ghi chú loại và số ngoại tệ đã nhận để chủ tiệm đối chiếu khi đếm tiền.
- **Màn hình** (§6.3.5): Hôm nay (xe sắp giao, sắp trả, đơn giữ, cảnh báo); doanh thu theo ngày, tháng, năm, theo xe, theo nhân viên, kèm danh sách giảm giá, phụ thu, hoàn tiền và nút xuất CSV (chỉ chủ tiệm); tiền cuối ngày; nhật ký. Mỗi màn hình có một mã riêng.
- **Phase 1a** (§6.10): tra cứu nhân viên nào cho khách nào thuê xe nào, mỗi khách đã thuê mấy lần. Cảnh báo "thiếu số hợp đồng" chạy từ khi có cuốn in số sẵn.
- **Sao lưu** (§6.2): `pg_dump` mỗi đêm và trước mỗi lần triển khai.
- **Phân quyền ở api bằng CASL** (§6.8): nhân viên không xem được doanh thu và báo cáo.
- **Ưu tiên điện thoại 375 px** (§6.7).

## Quyết định của kế hoạch này (đề xuất của Claude, spec không nói hoặc để người làm chọn)

- **Ngày của tiệm:** từ 00:00 tới 24:00 giờ Đà Nẵng.
  - `SHOP_TIME_ZONE` chuyển vào `packages/contracts/src/shop-time.ts`; A2 dùng lại hằng số này thay cho `TIME_ZONE` riêng.
  - A3 tính ranh giới ngày, tháng, năm bằng các hàm ở đó.
- **Hôm nay** (`ADM-HOME01`, cả hai vai trò):
  - **Xe sắp giao:** đơn giữ `HELD` có giờ nhận trước 00:00 ngày kia; nhóm "Quá giờ", "Hôm nay", "Ngày mai".
  - **Xe sắp trả:** hợp đồng `ACTIVE` có giờ trả trước 00:00 ngày kia; nhóm "Trả trễ", "Hôm nay", "Ngày mai". Dòng trả trễ có nút "Trả xe".
  - **Cảnh báo** của người đang xem (bảng dưới).
  - **Chỉ chủ tiệm:** số hợp đồng đang thuê, và số trong đó có người lái không đủ bằng (`rentals`; nhân viên nhận `null`).
- **Cảnh báo** (`GET /alerts`) tính lúc đọc từ dữ liệu, không lưu, không có job chạy nền:

  | `kind`                 | Khi nào                                                                                            | Ai thấy                                    | Hết khi                                                 |
  | ---------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------- |
  | `PHOTOS_MISSING`       | ảnh bắt buộc của một dịp (giao xe, trả xe, đổi xe) còn thiếu 2 giờ sau lúc lưu dịp đó              | cả hai                                     | đủ ảnh                                                  |
  | `ODOMETER_MISMATCH`    | km lúc giao, hoặc km xe mới khi đổi xe, khác km A2 đang ghi cho xe đó lúc lưu                      | chủ tiệm                                   | sửa km cho khớp, hoặc chủ tiệm bấm "Đã xem" kèm ghi chú |
  | `PAPER_NUMBER_MISSING` | trong một cuốn, có số nhỏ hơn số lớn nhất đã dùng mà chưa nhập và chưa hủy                         | chủ tiệm                                   | nhập hợp đồng có số đó, hoặc chủ tiệm hủy số kèm lý do  |
  | `CASH_NOT_CLOSED`      | một người có khoản tiền mặt (thu, nhận cọc, hoàn cọc) từ trước 00:00 hôm nay chưa vào lần chốt nào | chủ tiệm (mọi người); nhân viên (của mình) | người đó chốt tiền                                      |
  | `CASH_TO_CONFIRM`      | một lần chốt tiền chưa được chủ tiệm xác nhận; có kèm số lệch                                      | chủ tiệm                                   | chủ tiệm xác nhận                                       |
  | `BACKUP_STALE`         | bản sao lưu thành công gần nhất cũ hơn 26 giờ, hoặc chưa có bản nào                                | chủ tiệm                                   | sao lưu chạy                                            |
  - Hằng số: `PHOTOS_ALERT_AFTER_MINUTES = 120` (spec: 2 giờ), `BACKUP_STALE_AFTER_HOURS = 26` (sao lưu 03:00 mỗi đêm, cho trễ 2 giờ).
  - "Đã xem" chỉ có cho `ODOMETER_MISMATCH`: các loại khác tự hết khi việc được làm. Lưu ở bảng `alert_acknowledgements` (`kind`, `subjectId` duy nhất), nhật ký `ALERT_ACKNOWLEDGED`.

- **Km không khớp:**
  - Lúc lập hợp đồng, A3 lưu `Contract.priorOdometerKm` = km của xe đọc sau khi khóa xe. Lúc đổi xe, lưu `VehicleSwap.toPriorOdometerKm` = km của xe mới.
  - Hợp đồng và phụ lục có trước kế hoạch này để `null`, không cảnh báo.
  - Lệch bất kỳ đều báo, đúng spec. Cách này cũng giải minor 5 của kế hoạch 5 (km xe mới không được so với km đã lưu): A2 báo chứ không chặn, vì đồng hồ thật có thể đúng hơn số đã lưu.
- **Cuốn hợp đồng** (`ADM-SET04`, chỉ chủ tiệm), trong Cài đặt:
  - Mỗi cuốn có tiền tố (có thể rỗng), số đầu và số cuối, tối đa 10.000 tờ. Hai cuốn cùng tiền tố không được chồng khoảng số (`409 CONTRACT_BOOK_OVERLAP`).
  - **Đọc số hợp đồng:** lấy `paperNumberKey` (chỉ chữ và số, viết hoa). Khớp `^([A-Z]*)(\d{1,9})$` thì tiền tố là phần chữ, số là phần số; "A-0007" và "a7" là cùng số 7 của tiền tố "A". Không khớp thì hợp đồng không thuộc cuốn nào.
  - **Số thiếu** = các số từ số đầu tới số lớn nhất đã dùng hoặc đã hủy, trừ số đã dùng và số đã hủy.
  - **Hủy số** (tờ hỏng, viết sai): chỉ chủ tiệm, bắt buộc lý do, số phải thuộc cuốn và chưa dùng (`409 PAPER_NUMBER_USED`). Lập hợp đồng với số đã hủy bị từ chối (`409 PAPER_NUMBER_VOIDED`).
  - Chưa có cuốn nào thì không có cảnh báo này (§6.10: chạy từ khi có cuốn in số sẵn).
- **Tiền cuối ngày** (`ADM-CASH01`, cả hai vai trò):
  - **Một lần chốt** (`CashClosing`) gồm mọi khoản tiền mặt của một người, từ lần chốt trước (không gồm) tới lúc bấm chốt (gồm). Không chia theo ngày lịch: người làm ca muộn chốt sau 24:00 vẫn đúng.
  - **Số dự kiến** = khoản thu `CASH` không ngoại tệ (kể cả số âm) + cọc `RECEIVED` tiền mặt − cọc `REFUNDED` tiền mặt.
    - Khoản `TRANSFER` và `DEPOSIT` không vào két.
    - Cọc `DEDUCTED` không đổi tiền trong két, vì tiền đã nằm đó từ lúc nhận.
  - **Ngoại tệ:** khoản thu `CASH` có ngoại tệ không cộng vào số VND dự kiến; A2 liệt kê theo từng loại tiền (số ngoại tệ, số VND đã quy) để đếm riêng.
  - **Gửi chốt:**
    - Gửi kèm `expectedVnd` mà người chốt đã thấy. Số A3 tính lại khác thì `409 CASH_CHANGED`, và A2 tải lại số mới.
    - Số đếm khác số dự kiến thì bắt buộc ghi chú (`422 CASH_NOTE_REQUIRED`).
    - Có `requestId`: gửi lại thì nhận `200` và lần chốt đã lưu.
  - **Xác nhận:** chủ tiệm xác nhận lần chốt của người khác. Lần chốt của chính chủ tiệm được xác nhận luôn lúc gửi. Xác nhận lần thứ hai trả `200`, không đổi gì.
  - **Ai thấy gì:** nhân viên chỉ thấy các lần chốt của mình; chủ tiệm thấy tất cả.
  - Trang có thêm số cọc toàn tiệm đang giữ, chia tiền mặt và chuyển khoản (§6.3.4: "tiền cọc đang giữ").
  - **Biết trước:** sửa tiền cọc lúc giao sau khi đã chốt (kế hoạch 5) làm đổi một dòng cọc đã nằm trong lần chốt cũ. Lần chốt giữ con số lúc chốt; lần sửa có trong nhật ký.
- **Doanh thu** (`ADM-REV01`, chỉ chủ tiệm; subject CASL `Revenue`, nhân viên nhận `403`):
  - **Doanh thu** = tổng mọi `Payment` theo `receivedAt`, gồm cả `DEPOSIT` (phần cọc bị trừ) và số âm (trả lại, sửa sai). Một ngày có khoản trả lại lớn hơn khoản thu thì hiện số âm.
  - **Xem theo:** `DAY` (các ngày của một tháng), `MONTH` (12 tháng của một năm), `YEAR` (mọi năm có khoản thu). Ngày và tháng không có khoản thu vẫn hiện, với 0.
  - **Theo xe:** chiếc xe khách đang giữ lúc thu (`vehicleAt` trên các đoạn của hợp đồng). Thu trước giờ nhận tính cho xe đầu; thu sau khi trả tính cho xe cuối.
  - **Theo nhân viên:** người thu (`receivedById`).
  - Có thêm dòng tiền cọc trong kỳ (nhận, trừ, hoàn) để đối chiếu, không cộng vào doanh thu.
  - **Danh sách điều chỉnh** (lọc được theo nhân viên): dòng giảm giá và phụ thu (`PriceAdjustment`), và mọi khoản thu âm (hiện là "Trả lại", lý do là ghi chú).
  - **CSV** do A2 tạo từ `GET /revenue/payments` và `GET /revenue/adjustments`:
    - UTF-8 có BOM, dấu phẩy, dòng kết thúc CRLF, theo RFC 4180;
    - tiêu đề cột qua i18n; giờ dạng `YYYY-MM-DD HH:mm` giờ tiệm; số tiền là số nguyên không có dấu ngăn cách;
    - ô chữ bắt đầu bằng `=`, `+`, `-`, `@`, tab hoặc CR được thêm `'` ở đầu để Excel không chạy công thức;
    - mỗi lần xuất tối đa 366 ngày.
- **Tra cứu** (`ADM-RENT01` mở rộng): danh sách hợp đồng có thêm bộ lọc, giữ trên thanh địa chỉ:
  - trạng thái `ACTIVE`, `RETURNED` hoặc `ALL`;
  - nhân viên lập; xe (cả xe trước và sau khi đổi);
  - khoảng ngày (hợp đồng có thời gian thuê chạm khoảng đó);
  - chữ: tên, số điện thoại, hộ chiếu của khách (`customerSearchWhere`), hoặc số hợp đồng.
  - Trả tối đa 200 hợp đồng, mới nhận trước; quá thì `truncated: true` và A2 nhắc thu hẹp bộ lọc.
  - Số lần thuê của khách đã có ở trang khách (kế hoạch 4).
  - **Hai minor của kế hoạch 5 đi kèm:** tab "Đã trả" hiện giờ trả thật; nhãn "Thiếu ảnh" xét mọi dịp (thêm `photosComplete` vào `Contract`).
- **Tra phạt nguội** (`ADM-LOOK01`, cả hai vai trò, vì không lộ gì hơn trang hợp đồng):
  - Nhập biển số (gõ kiểu nào cũng được, so bằng `plateKey`) và thời điểm.
  - A3 tìm mọi xe từng mang biển đó, kể cả xe đã ngừng dùng, rồi tìm hợp đồng có đoạn trên xe đó chứa thời điểm (`from ≤ at < until`).
  - Kết quả: hợp đồng, khách (tên, quốc tịch, giấy tờ, điện thoại), người lái, nhân viên lập, giờ nhận và giờ trả. Không có thì báo "Lúc đó xe không cho thuê".
  - **Biển số đi theo chủ xe** (minor kế hoạch 2): biển chỉ duy nhất trong các xe đang dùng. Thêm cột `activePlateKey` (= `plateKey` khi xe đang dùng, `null` khi ngừng dùng) mang `@unique`; `plateKey` thành index thường. Xe ngừng dùng giữ biển cũ để tra phạt nguội. Dùng lại xe đã ngừng mà biển đang thuộc xe khác thì `409 CONFLICT_PLATE_TAKEN`.
- **Nhật ký** (`ADM-AUDIT01`, chỉ chủ tiệm):
  - Lọc theo người làm, loại bản ghi, mã bản ghi, việc làm, khoảng ngày. Mới trước, mỗi trang 50 dòng, trang sau theo con trỏ.
  - Mỗi dòng có nhãn dễ đọc cho bản ghi (số hợp đồng, tên khách, biển số, tên người dùng) và liên kết tới trang của bản ghi nếu có.
  - Mở một dòng thì thấy các trường đã đổi: giá trị cũ → mới. Tên trường dịch qua `audit.fields.<key>`; trường chưa có bản dịch thì hiện tên gốc.
  - Trang hợp đồng (chủ tiệm) có liên kết "Lịch sử sửa" tới nhật ký của hợp đồng đó.
- **Sao lưu tự ghi lại:** `backup-db.sh` tải xong lên S3 thì thêm một dòng vào bảng `backup_runs` (nhãn, khóa S3, số byte, giờ xong) qua `psql` trong container postgres. Cảnh báo `BACKUP_STALE` đọc bảng này. Cách này giải minor kế hoạch 1 "không ai được báo khi sao lưu đêm hỏng".
- **Menu:** thêm Tiền cuối ngày, Tra phạt nguội (cả hai vai trò), Doanh thu, Nhật ký (chủ tiệm), đều trong "Thêm" trên điện thoại. Cuốn hợp đồng vào từ trang Cài đặt.

## Review Focus

Những tình huống spec không nói rõ nhưng dễ gây khó chịu nhất cho người dùng thật. Mỗi dòng có test ở task được ghi kèm.

1. **Ranh giới ngày theo giờ Đà Nẵng** (Task 1, Task 5):
   - Khoản thu lúc 23:59 và 00:00 giờ tiệm rơi vào hai ngày khác nhau; 31/12 sang 1/1 sang năm mới.
   - Ngày có khoản trả lại lớn hơn khoản thu hiện số âm, không hiện 0.
   - Xe trả trễ từ hôm qua vẫn nằm trong "Trả trễ" ở Hôm nay.
2. **Chốt tiền khi đang có giao dịch** (Task 1, Task 3):
   - Khoản thu ghi ngay trước hoặc ngay sau lúc chốt chỉ vào đúng một lần chốt.
   - Gửi lại sau khi mất phản hồi không tạo lần chốt thứ hai.
   - Ngoại tệ không lẫn vào số VND; cọc chuyển khoản không vào két; khoản trả lại bằng tiền mặt làm giảm số dự kiến.
3. **Quyền** (Task 3, Task 4, Task 5, Task 6):
   - Nhân viên gọi thẳng api doanh thu, danh sách điều chỉnh, nhật ký, cuốn hợp đồng, xác nhận chốt tiền, "Đã xem" đều nhận `403`.
   - Nhân viên chỉ thấy lần chốt của mình, và cảnh báo của nhân viên không lộ tiền của người khác.
4. **Tra phạt nguội với biển số và giờ khó** (Task 6):
   - Biển gõ khác cách ("43b1 234.56" và "43B1-234.56").
   - Thời điểm đúng lúc đổi xe: thuộc xe mới, không thuộc xe cũ.
   - Xe đã ngừng dùng và biển đã chuyển sang xe mới: thời điểm cũ ra hợp đồng của xe cũ, thời điểm mới ra hợp đồng của xe mới.
5. **CSV mở bằng Excel** (Task 9):
   - Tên khách có dấu phẩy, ngoặc kép, xuống dòng, hoặc bắt đầu bằng `=` hay `+`.
   - Tiếng Việt có dấu đọc đúng nhờ BOM; số tiền âm vẫn là số.

## Cấu trúc file

```
packages/contracts/src/
  shop-time.ts (+ .test)        ngày, tháng, năm của tiệm; khoảng và nhóm thời gian
  revenue.ts (+ .test)          cộng doanh thu, vehicleAt, schema doanh thu và CSV nguồn
  cash.ts (+ .test)             số tiền két dự kiến, schema chốt tiền
  alerts.ts (+ .test)           đọc số hợp đồng, số thiếu, schema cảnh báo và cuốn hợp đồng
  today.ts                      schema Hôm nay
  lookup.ts                     schema tra phạt nguội
  audit.ts                      thêm schema đọc nhật ký
apps/api/src/modules/
  today/                        GET /today
  cash/                         /cash-closings
  alerts/                       GET /alerts, /alerts/acknowledgements, /contract-books
  revenue/                      /revenue, /revenue/payments, /revenue/adjustments
  lookup/                       GET /lookup/fine
  audit/                        thêm GET /audit-logs
apps/api/prisma/migrations/     3 migration: chốt tiền; cảnh báo; biển số đang dùng
infra/scripts/backup-db.sh      ghi backup_runs
apps/admin/src/
  features/home/                Hôm nay và thẻ cảnh báo
  features/cash/                Tiền cuối ngày
  features/revenue/             Doanh thu, danh sách điều chỉnh, xuất CSV
  features/lookup/              Tra phạt nguội
  features/audit/               Nhật ký
  features/settings/            thêm Cuốn hợp đồng
  features/contracts/           bộ lọc tra cứu, liên kết "Lịch sử sửa"
  lib/csv/                      toCsv, downloadCsv
apps/admin/e2e/                 control.spec.ts, reports.spec.ts
docs/phases/phase-1a/           F1a.11 → F1a.14, README
```

---

### Task 1: Quy tắc thuần và schema

**Files:**

- Create: `packages/contracts/src/{shop-time.ts, revenue.ts, cash.ts, alerts.ts, today.ts, lookup.ts}` và test cùng tên cho 4 file đầu
- Modify: `packages/contracts/src/{audit.ts, errors.ts, contracts.ts}`, `packages/contracts/package.json` (exports), `apps/admin/src/config/app-config.ts`, `apps/admin/src/i18n/messages/vi.json` (mã lỗi mới)

**Interfaces:**

- **`shop-time.ts`:**
  - `SHOP_TIME_ZONE = 'Asia/Ho_Chi_Minh'`.
  - `shopDateOf(at: Date): string` (`YYYY-MM-DD`), `shopDayStart(date: string): Date`, `addCalendarDays(date: string, days: number): string`.
  - `REVENUE_GRANULARITIES = ['DAY', 'MONTH', 'YEAR'] as const`; `type RevenueGranularity`.
  - `bucketOf(granularity, at: Date): string` → `YYYY-MM-DD`, `YYYY-MM` hoặc `YYYY`.
  - `periodRange(granularity: 'DAY' | 'MONTH', period: string): { from: string; to: string }` — ngày đầu (gồm) và ngày sau cùng (không gồm).
  - `periodBuckets(granularity: 'DAY' | 'MONTH', period: string): string[]`.
- **`revenue.ts`:**
  - `vehicleAt(segments: readonly RentalSegment[], at: Date): string`.
  - `interface RevenuePayment { amountVnd; category: PaymentCategory; method: PaymentMethod; receivedAt: Date; receivedById: string; vehicleId: string }`.
  - `summarizeRevenue(payments, granularity, buckets: readonly string[]): RevenueTotals` với `RevenueTotals = { totalVnd; buckets: { period; totalVnd; byCategory: Record<PaymentCategory, number>; byMethod: Record<PaymentMethod, number> }[]; byVehicle: { vehicleId; totalVnd }[]; byStaff: { userId; totalVnd }[] }`. Nhóm có trong `buckets` luôn có mặt; nhóm của khoản thu ngoài `buckets` cũng được thêm (dùng cho `YEAR`). `byVehicle`, `byStaff` xếp theo tổng giảm dần.
  - `revenueQuerySchema`: `{ granularity, period? }`; `DAY` cần `period` dạng `YYYY-MM`, `MONTH` cần `YYYY`, `YEAR` không có `period`.
  - `revenueRangeQuerySchema`: `{ from: date, to: date, userId?: entityId }`; `to ≥ from`, khoảng tối đa `REVENUE_EXPORT_MAX_DAYS = 366` ngày (gồm hai đầu).
  - `revenueResponseSchema`: `{ granularity, period: string | null, totalVnd, deposits: { receivedVnd, deductedVnd, refundedVnd }, buckets, byVehicle: { vehicle: { id, plate }, totalVnd }[], byStaff: { user: personRef, totalVnd }[] }`.
  - `revenuePaymentRowSchema`: `{ id, receivedAt, category, method, amountVnd, foreignCurrency: string | null, foreignAmount: string | null, note, receivedBy: personRef, contract: { id, paperNumber }, customer: { id, fullName }, vehicle: { id, plate } }`; danh sách `{ data }`.
  - `adjustmentRowSchema`: `{ id, kind: 'DISCOUNT' | 'SURCHARGE' | 'GIVE_BACK', line: AdjustmentLine | PaymentCategory, amountVnd (dương), reason, at, by: personRef, contract: { id, paperNumber }, customer: { id, fullName } }`; danh sách `{ data }`.
- **`cash.ts`:**
  - `interface CashPaymentInput { amountVnd; method: PaymentMethod; foreignCurrency: string | null; foreignAmount: string | null }`, `interface CashDepositInput { kind: DepositMovementKind; amountVnd; method: PaymentMethod }`.
  - `cashExpectation(payments, deposits): CashFigures` với `CashFigures = { cashPaymentsVnd; depositsReceivedVnd; depositsRefundedVnd; expectedVnd; foreignCash: { currency; amount: string; countedAsVnd }[] }`. `amount` cộng bằng số nguyên của phần trăm (2 chữ số lẻ) để tránh lỗi số thực.
  - `closingNeedsNote(expectedVnd, countedVnd, note): boolean`.
  - `submitCashClosingRequestSchema = { requestId: uuid, expectedVnd: int, countedVnd: int ≥ 0 ≤ MAX_VND, note: string trim ≤ 500 }`.
  - `cashPeriodSchema = { user: personRef, from: timestamp | null, until: timestamp, figures: CashFigures, payments: { id, receivedAt, category, amountVnd, foreignCurrency, foreignAmount, contract: { id, paperNumber } }[], deposits: { id, at, kind, amountVnd, contract: { id, paperNumber } }[] }` — chỉ các dòng tiền mặt; `cashClosingSchema = { id, user, from, until, figures, countedVnd, differenceVnd, note, submittedAt, confirmedBy: personRef | null, confirmedAt: timestamp | null }`; `depositsHeldSchema = { cashVnd, transferVnd }`.
- **`alerts.ts`:**
  - `PHOTOS_ALERT_AFTER_MINUTES = 120`, `PHOTOS_ALERT_RETURNED_DAYS = 30` (hợp đồng đã trả quá 30 ngày thì thôi nhắc ảnh), `BACKUP_STALE_AFTER_HOURS = 26`, `CONTRACT_BOOK_MAX_SHEETS = 10_000`.
  - `parsePaperNumber(key: string): { prefix: string; number: number } | null`.
  - `missingPaperNumbers(book: { firstNumber; lastNumber }, used: readonly number[], voided: readonly number[]): number[]`.
  - `alertSchema` = discriminated union theo `kind` (6 loại của bảng ở phần Quyết định). Mỗi cảnh báo có `id` ổn định `<kind>:<subject>`, với `subject` là: `<occasion>:<id chủ ảnh>` (ảnh), `subjectId` (km), id cuốn (số thiếu), id người (két chưa chốt), id lần chốt (chờ xác nhận), `backup` (sao lưu). Dữ liệu của từng loại đủ để A2 viết câu và liên kết:
    - `PHOTOS_MISSING { occasion: 'CONTRACT' | 'RETURN' | 'SWAP', contract: { id, paperNumber }, since, missingKinds }`;
    - `ODOMETER_MISMATCH { occasion: 'HANDOVER' | 'SWAP', subjectId, contract: { id, paperNumber }, plate, recordedKm, enteredKm, at }`;
    - `PAPER_NUMBER_MISSING { book: { id, prefix }, numbers: number[] (tối đa 20), count }`;
    - `CASH_NOT_CLOSED { user: personRef, since }`;
    - `CASH_TO_CONFIRM { closingId, user: personRef, countedVnd, differenceVnd, submittedAt }`;
    - `BACKUP_STALE { lastAt: timestamp | null }`.
  - `acknowledgeAlertRequestSchema = { kind: 'ODOMETER_MISMATCH', subjectId, note: string trim 1..300 }`.
  - `contractBookSchema = { id, prefix, firstNumber, lastNumber, usedCount, highestUsed: number | null, missing: number[], voided: { number, reason, by, at }[] }`; `createContractBookRequestSchema = { prefix: string trim ≤ 10, firstNumber: int ≥ 0, lastNumber: int }` (refine: `lastNumber ≥ firstNumber`, số tờ ≤ `CONTRACT_BOOK_MAX_SHEETS`); `voidPaperNumberRequestSchema = { number: int ≥ 0, reason: string trim 1..300 }`.
- **`today.ts`:** `todayResponseSchema = { date, pickups: Hold[], returns: Contract[], rentals: { active, unlicensed } | null }`.
- **`lookup.ts`:** `fineLookupQuerySchema = { plate: string trim 1..20, at: timestamp }`; `fineLookupResponseSchema = { vehicles: { id, plate, isActive }[], matches: { contract: Contract, vehicle: { id, plate } }[] }`.
- **`audit.ts`:**
  - Thêm việc làm: `CASH_CLOSING_SUBMITTED`, `CASH_CLOSING_CONFIRMED`, `CONTRACT_BOOK_CREATED`, `PAPER_NUMBER_VOIDED`, `ALERT_ACKNOWLEDGED`.
  - Thêm loại: `CashClosing`, `ContractBook`, `AlertAcknowledgement`.
  - `auditLogQuerySchema = { actorId?, entityType?, entityId?, action?, from?: date, to?: date, before?: string (con trỏ) }`; `auditLogEntrySchema = { id, action, entityType, entityId, label: string | null, actor: personRef, before: unknown, after: unknown, createdAt }`; `auditLogPageSchema = { data, nextCursor: string | null }`; `AUDIT_PAGE_SIZE = 50`.
- **`contracts.ts`:**
  - `contractListQuerySchema` thành `{ status: 'ACTIVE' | 'RETURNED' | 'ALL' (mặc định ACTIVE), customerId?, createdById?, vehicleId?, from?: date, to?: date, q: string trim ≤ 60 (mặc định '') }`, refine `to ≥ from`; `CONTRACT_LIST_LIMIT = 200`.
  - `contractListResponseSchema` thêm `truncated: boolean`.
  - `contractSchema` thêm `photosComplete: boolean`.
- **Mã lỗi mới** (`errors.ts`, kèm câu tiếng Việt trong `vi.json`): `CASH_CHANGED`, `CASH_NOTE_REQUIRED`, `CONTRACT_BOOK_OVERLAP`, `PAPER_NUMBER_USED`, `PAPER_NUMBER_OUTSIDE_BOOK`, `PAPER_NUMBER_VOIDED`.

- [ ] **Step 1: Viết test.**
  - `shop-time.test.ts`:
    - **"starts a shop day at 17:00 UTC the day before":** `shopDayStart('2026-12-13').toISOString()` là `'2026-12-12T17:00:00.000Z'`.
    - **"reads the shop date of an instant":** `shopDateOf(new Date('2026-12-12T16:59:59.999Z'))` là `'2026-12-12'`; `…T17:00:00.000Z` là `'2026-12-13'`.
    - **"buckets by day, month and year in shop time":** với `new Date('2026-12-31T17:30:00Z')`: `DAY` → `'2027-01-01'`, `MONTH` → `'2027-01'`, `YEAR` → `'2027'`.
    - **"lists the buckets and range of a period":** `periodBuckets('DAY', '2026-02')` có 28 phần tử, đầu `'2026-02-01'`; `periodBuckets('MONTH', '2026')` là `'2026-01'` … `'2026-12'`; `periodRange('DAY', '2026-12')` là `{ from: '2026-12-01', to: '2027-01-01' }`.
  - `revenue.test.ts`:
    - **"sums each day's takings, deposit deductions and give-backs included":**
      - Khoản thu: 450.000 `RENT` `CASH` lúc `2026-12-01T03:00Z` (người A, xe V1); 100.000 `DAMAGE` `DEPOSIT` lúc `2026-12-01T16:59Z` (A, V1); −100.000 `RENT` `CASH` lúc `2026-12-01T17:00Z` (B, V2).
      - `summarizeRevenue(…, 'DAY', periodBuckets('DAY', '2026-12'))`: 31 nhóm; `2026-12-01` = 550.000 với `byMethod` `{ CASH: 450_000, TRANSFER: 0, DEPOSIT: 100_000 }` và `byCategory.DAMAGE` = 100.000; `2026-12-02` = −100.000; `2026-12-03` = 0; tổng 450.000.
      - `byVehicle` = `[{ V1, 550_000 }, { V2, -100_000 }]`; `byStaff` = `[{ A, 550_000 }, { B, -100_000 }]`.
    - **"gives a payment to the bike the guest had then":** đoạn V1 `[12-01, 12-03)`, V2 `[12-03, 12-05)`: `vehicleAt` lúc `12-02` → V1; đúng `12-03T00:00Z` → V2; `11-30` → V1; `12-06` → V2.
    - **"accepts a period only in the shape of its granularity":** `{ DAY, '2026-12' }` đúng; `{ DAY, '2026' }` sai; `{ MONTH, '2026' }` đúng; `{ YEAR }` đúng. `revenueRangeQuerySchema`: `to` trước `from` sai; 367 ngày sai; 366 ngày đúng.
  - `cash.test.ts`:
    - **"expects the cash taken, plus cash deposits taken, less cash deposits refunded":**
      - Khoản thu: `CASH` 450.000; `CASH` −50.000; `CASH` 500.000 kèm 20 USD; `TRANSFER` 300.000; `DEPOSIT` 100.000.
      - Cọc: `RECEIVED` `CASH` 2.000.000; `RECEIVED` `TRANSFER` 1.000.000; `REFUNDED` `CASH` 1.810.000; `DEDUCTED` `CASH` 190.000.
      - Kết quả: `cashPaymentsVnd` 400.000; `depositsReceivedVnd` 2.000.000; `depositsRefundedVnd` 1.810.000; `expectedVnd` 590.000; `foreignCash` `[{ currency: 'USD', amount: '20.00', countedAsVnd: 500_000 }]`.
    - **"adds foreign cash by currency without floating errors":** 0,10 + 0,20 USD → `'0.30'`.
    - **"needs a note only when the count differs":** `closingNeedsNote(590_000, 590_000, '')` false; `(590_000, 580_000, '')` true; `(590_000, 580_000, 'Thiếu 10k')` false.
  - `alerts.test.ts`:
    - **"reads the book prefix and number of a paper number":** `'A0007'` → `{ prefix: 'A', number: 7 }`; `'0123'` → `{ prefix: '', number: 123 }`; `'HD2026A12'`, `'ABC'`, `''`, `'A1234567890'` → `null`.
    - **"lists the numbers skipped below the highest one used or voided":** sách 1–50, đã dùng `[1, 2, 3, 5, 8]`, đã hủy `[4]` → `[6, 7]`; chưa dùng số nào → `[]`; số ngoài sách bị bỏ qua; đã hủy `[10]` và dùng `[1]` → `[2, …, 9]`.
    - **"refuses a book running backwards or longer than 10,000 sheets":** `{ prefix: 'A', firstNumber: 50, lastNumber: 1 }` sai; `{ firstNumber: 1, lastNumber: 10_001 }` sai; `{ firstNumber: 1, lastNumber: 10_000 }` đúng.
- [ ] **Step 2: Chạy.** Lệnh: `cd packages/contracts && pnpm test`. Expected: FAIL (thiếu module).
- [ ] **Step 3: Cài đặt** theo Interfaces. `shopDayStart` dùng `Intl.DateTimeFormat` với `SHOP_TIME_ZONE` để tìm độ lệch, không viết cứng +7. A2 đổi `TIME_ZONE` trong `app-config.ts` thành dùng lại `SHOP_TIME_ZONE`.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd packages/contracts && pnpm lint && pnpm test && pnpm build`, rồi `cd apps/api && pnpm typecheck` và `cd apps/admin && pnpm typecheck`. Expected: PASS. Nếu api hoặc admin lỗi kiểu vì `photosComplete` hay `truncated` mới, thêm giá trị tạm (`photosComplete: missingPhotoKinds.length === 0`, `truncated: false`) để giữ xanh; Task 2 thay bằng giá trị thật.
- [ ] **Step 5: Commit** — `feat(contracts): shop days, revenue and cash rules, paper books, schemas of the owner's controls`

---

### Task 2: A3 — Hôm nay và tra cứu hợp đồng

**Files:**

- Create: `apps/api/src/modules/today/{today.module.ts, today.controller.ts, today.service.ts}`, `apps/api/src/common/lib/{take-limited.ts, take-limited.spec.ts}`
- Modify: `apps/api/src/app.module.ts`, `apps/api/src/modules/contracts/{contracts.controller.ts, contracts.service.ts, contracts.rules.ts}`
- Test: `apps/api/test/today.e2e-spec.ts`, `apps/api/test/contracts.e2e-spec.ts`

**Interfaces:**

- Consumes: Task 1 (`shopDateOf`, `shopDayStart`, `addCalendarDays`, `todayResponseSchema`, `contractListQuerySchema`, `CONTRACT_LIST_LIMIT`), `customerSearchWhere` (kế hoạch 3), `photosMissing` và `contractPhotoKinds` (kế hoạch 5).
- **`GET /today`** (cả hai vai trò, CASL đọc `Hold` và `Contract`):
  - `end` = `shopDayStart(addCalendarDays(shopDateOf(now), 2))`.
  - `pickups`: đơn giữ `HELD` có `pickupAt < end`, theo `pickupAt`.
  - `returns`: hợp đồng `ACTIVE` có `returnAt < end`, theo `returnAt`.
  - `rentals`: chủ tiệm nhận `{ active: số hợp đồng ACTIVE, unlicensed: số trong đó có unlicensedDriver }`; nhân viên nhận `null`.
- **`GET /contracts`** theo `contractListQuerySchema` mới:
  - `vehicleId` khớp `vehicleId` của hợp đồng hoặc `fromVehicleId`/`toVehicleId` của một phụ lục đổi xe.
  - `from`/`to`: `pickupAt < shopDayStart(addCalendarDays(to, 1))` và giờ kết thúc (`return.returnedAt`, hoặc `returnAt` khi chưa trả) `≥ shopDayStart(from)`.
  - `q`: `customer` khớp `customerSearchWhere(q)`, hoặc `paperNumberKey` chứa khóa của `q` (chỉ chữ và số, viết hoa).
  - Xếp `pickupAt` giảm dần, lấy `CONTRACT_LIST_LIMIT + 1` dòng rồi cắt bằng `takeLimited<T>(rows: readonly T[], limit: number): { data: T[]; truncated: boolean }` (`apps/api/src/common/lib/take-limited.ts`, có test đơn vị).
- **`photosComplete`** của mỗi hợp đồng = `!photosMissing(contract, kinds)` qua mọi dịp.

- [ ] **Step 1: Viết test.**
  - `today.e2e-spec.ts` (giờ lấy theo bây giờ thật, chọn sao cho kết quả không phụ thuộc giờ chạy):
    - **"lists pick-ups and returns up to the end of tomorrow, late ones included":**
      - Đơn giữ nhận lúc bây giờ −1 giờ và +1 giờ có trong `pickups`; đơn nhận sau 3 ngày thì không.
      - Hợp đồng trả lúc bây giờ −26 giờ (trễ từ hôm qua), −1 giờ và +1 giờ có trong `returns`; hợp đồng trả sau 3 ngày thì không; hợp đồng đã trả thì không.
    - **"tells the owner how many rentals have a rider short of the licence, and staff nothing":** chủ tiệm nhận `rentals.unlicensed ≥ 1` sau khi tạo một hợp đồng có `unlicensedAcknowledged`; nhân viên nhận `rentals: null`.
  - `contracts.e2e-spec.ts`, thêm:
    - **"looks contracts up by staff, bike, dates and text, across statuses":**
      - Lọc `createdById` của nhân viên chỉ ra hợp đồng người đó lập.
      - Lọc `vehicleId` của xe cũ ra hợp đồng đã đổi sang xe khác.
      - `from`/`to` là một ngày trong thời gian thuê thì ra; ngày sau khi đã trả thì không.
      - `q` là 4 số cuối điện thoại của khách, hoặc số hợp đồng viết thường có gạch, đều ra.
      - `status=ALL` có cả `ACTIVE` lẫn `RETURNED`.
    - Mọi câu trả lời của danh sách có `truncated: false` khi ít hơn 200 hợp đồng.
  - `take-limited.spec.ts`: **"cuts a list one past the limit and says so":** 201 dòng với giới hạn 200 → 200 dòng và `truncated: true`; 200 dòng → 200 dòng và `false`.
    - **"marks a returned contract whose return photos are missing":** sau khi trả xe không gửi ảnh, `photosComplete` là `false`.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- today contracts.e2e`. Expected: FAIL (404 và bộ lọc chưa có).
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): today's pick-ups and returns, contract lookup by staff, bike, dates and text`

---

### Task 3: A3 — Tiền cuối ngày

**Files:**

- Create: `apps/api/src/modules/cash/{cash.module.ts, cash-closings.controller.ts, cash-closings.service.ts}`, migration `apps/api/prisma/migrations/20261213030000_cash_closings/`
- Modify: `apps/api/prisma/schema.prisma`, `apps/api/src/app.module.ts`, `apps/api/src/modules/authz/{subjects.ts, casl-ability.factory.ts}`
- Test: `apps/api/test/cash.e2e-spec.ts`

**Interfaces:**

- Consumes: Task 1 (`cashExpectation`, `closingNeedsNote`, schema chốt tiền).
- **Prisma `CashClosing`** (`cash_closings`): `id`, `requestId` (uuid, duy nhất), `userId`, `fromAt?`, `untilAt`, `cashPaymentsVnd`, `depositsReceivedVnd`, `depositsRefundedVnd`, `expectedVnd`, `foreignCash` (Json), `countedVnd`, `differenceVnd`, `note`, `submittedAt`, `confirmedById?`, `confirmedAt?`. Index `(userId, untilAt)`.
- **CASL:** subject `CashClosing`; nhân viên `create` và `read` của mình (`userId` = mình); chủ tiệm mọi việc. Xác nhận cần `update`, chỉ chủ tiệm có.
- **Kỳ đang mở của một người:** `from` = `untilAt` của lần chốt gần nhất của người đó (hoặc `null`), `until` = bây giờ. Khoản thu `receivedById` = người đó, `receivedAt` trong `(from, until]`; cọc `byId` = người đó, `at` trong cùng khoảng.
- **Endpoint:**
  - `GET /cash-closings/current?userId=` → `cashPeriodSchema`. Mặc định là người đang đăng nhập; `userId` khác mình chỉ chủ tiệm được dùng (nhân viên nhận `403`).
  - `GET /cash-closings/deposits-held` → `depositsHeldSchema`: cọc đang giữ của mọi hợp đồng, chia theo hình thức nhận.
  - `POST /cash-closings` (`submitCashClosingRequestSchema`): trong một transaction có khóa theo người (`pg_advisory_xact_lock` trên khóa của `userId`):
    1. Cùng `requestId` đã có thì trả `200` và lần chốt đó.
    2. Tính kỳ đang mở tới bây giờ; `expectedVnd` khác số gửi lên thì `409 CASH_CHANGED`.
    3. `closingNeedsNote` đúng thì `422 CASH_NOTE_REQUIRED` (lỗi ở trường `note`).
    4. Ghi lần chốt; người gửi là chủ tiệm thì xác nhận luôn. Nhật ký `CASH_CLOSING_SUBMITTED`. Trả `201`.
  - `GET /cash-closings?userId=&unconfirmed=true` → danh sách mới trước, tối đa 100. Nhân viên chỉ nhận của mình, dù gửi `userId` khác.
  - `POST /cash-closings/:id/confirm` (chủ tiệm) → ghi `confirmedById`, `confirmedAt` nếu chưa có; nhật ký `CASH_CLOSING_CONFIRMED`; trả `200` và lần chốt.

- [ ] **Step 1: Viết test** trong `cash.e2e-spec.ts`. Nhân viên "Hà" lập một hợp đồng: thuê 450.000 tiền mặt, cọc 2.000.000 tiền mặt; rồi một khoản thu 500.000 tiền mặt kèm 20 USD; một khoản thu 300.000 chuyển khoản.
  - **"shows staff what their drawer should hold":** `current` có `expectedVnd` 2.450.000, `foreignCash` 20 USD, không có khoản chuyển khoản trong số dự kiến; danh sách khoản thu có đủ 3 khoản của Hà.
  - **"closes the drawer once, with a note when short; a resend is the same closing":**
    - Gửi `countedVnd` 2.440.000, `note` rỗng: `422 CASH_NOTE_REQUIRED`.
    - Có `note`: `201`, `differenceVnd` −10.000, `confirmedBy` `null`.
    - Gửi lại cùng `requestId`: `200`, cùng `id`; chỉ có một lần chốt.
    - `current` sau đó: `expectedVnd` 0, `from` = `until` của lần chốt.
  - **"refuses a count made on figures that have moved":** thêm khoản thu 100.000 tiền mặt sau khi đọc `current`; gửi với `expectedVnd` cũ: `409 CASH_CHANGED`.
  - **"puts a payment made right after a closing into the next one":** khoản thu tạo sau lần chốt có trong `current`, không thay đổi lần chốt đã lưu.
  - **"lets only the owner confirm, and confirms twice the same":** nhân viên gọi `confirm`: `403`; chủ tiệm: `200` có `confirmedBy`; gọi lại: `200`, `confirmedAt` không đổi.
  - **"shows staff only their own closings and drawer":** nhân viên thứ hai chỉ thấy lần chốt của mình; gọi `current?userId=<Hà>`: `403`. Chủ tiệm gọi được.
  - **"confirms the owner's own closing at once":** chủ tiệm chốt két của mình → `confirmedBy` là chủ tiệm.
  - **"counts a cash give-back and a cash deposit refund against the drawer":** sau khi trả xe hoàn cọc tiền mặt 1.810.000 và trả lại 50.000 tiền mặt, `current` có `depositsRefundedVnd` 1.810.000 và `cashPaymentsVnd` giảm 50.000.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- cash`. Expected: FAIL (404).
- [ ] **Step 3: Cài đặt** theo Interfaces. Tạo migration bằng `pnpm exec prisma migrate dev --name cash_closings --create-only`, đọc SQL, rồi áp.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): cash closings: the drawer each person should hold, the count, the owner's confirmation`

---

### Task 4: A3 — Cảnh báo, cuốn hợp đồng, km lệch, sao lưu

**Files:**

- Create: `apps/api/src/modules/alerts/{alerts.module.ts, alerts.controller.ts, alerts.service.ts, contract-books.controller.ts, contract-books.service.ts}`, migration `apps/api/prisma/migrations/20261213040000_alerts/`
- Modify: `apps/api/prisma/schema.prisma`, `apps/api/src/app.module.ts`, `apps/api/src/modules/authz/{subjects.ts, casl-ability.factory.ts}`, `apps/api/src/modules/contracts/{contracts.service.ts, swaps.service.ts}`, `infra/scripts/backup-db.sh`, `docs/runbook/backup-restore.md`
- Test: `apps/api/test/alerts.e2e-spec.ts`

**Interfaces:**

- Consumes: Task 1 (`parsePaperNumber`, `missingPaperNumbers`, `alertSchema`, hằng số), Task 3 (`CashClosing`, cách tính kỳ đang mở), `contractPhotoKinds` (kế hoạch 5).
- **Prisma:**
  - `ContractBook` (`contract_books`): `id`, `prefix`, `prefixKey`, `firstNumber`, `lastNumber`, `createdById`, `createdAt`.
  - `VoidedPaperNumber` (`voided_paper_numbers`): `id`, `bookId`, `number`, `reason`, `byId`, `at`; duy nhất `(bookId, number)`.
  - `AlertAcknowledgement` (`alert_acknowledgements`): `id`, `kind`, `subjectId`, `note`, `byId`, `at`; duy nhất `(kind, subjectId)`.
  - `BackupRun` (`backup_runs`): `id` (`dbgenerated("gen_random_uuid()::text")`), `label`, `objectKey`, `bytes` (BigInt), `finishedAt` (mặc định `now()`).
  - `Contract.priorOdometerKm Int?`, `VehicleSwap.toPriorOdometerKm Int?`.
- **Ghi km lúc lưu:** `ContractsService.create` lưu `priorOdometerKm` = `vehicle.odometerKm` đọc sau `lockVehicle`; `SwapsService` lưu `toPriorOdometerKm` của xe mới tương tự.
- **Số đã hủy:** `ContractsService.create` (và sửa số hợp đồng) từ chối số thuộc một cuốn mà đã hủy: `409 PAPER_NUMBER_VOIDED`.
- **Cuốn hợp đồng** (chủ tiệm; CASL subject `ContractBook`):
  - `GET /contract-books` → `contractBookSchema[]`, tính `usedCount`, `highestUsed`, `missing` từ các hợp đồng có `parsePaperNumber(paperNumberKey)` khớp tiền tố và nằm trong khoảng.
  - `POST /contract-books` → `201`; chồng khoảng với cuốn cùng `prefixKey` thì `409 CONTRACT_BOOK_OVERLAP`. Nhật ký `CONTRACT_BOOK_CREATED`.
  - `POST /contract-books/:id/voids` → `201`; số ngoài cuốn `422 PAPER_NUMBER_OUTSIDE_BOOK`; số đã có hợp đồng `409 PAPER_NUMBER_USED`; số đã hủy rồi thì `200` (không đổi). Nhật ký `PAPER_NUMBER_VOIDED`.
- **`GET /alerts`** (cả hai vai trò) → `{ data: Alert[] }`, theo bảng ở phần Quyết định:
  - `PHOTOS_MISSING`: các hợp đồng `ACTIVE`, và các hợp đồng `RETURNED` có biên bản trả trong `PHOTOS_ALERT_RETURNED_DAYS` ngày qua; mỗi dịp còn thiếu ảnh bắt buộc mà mốc (`createdAt` của hợp đồng, của biên bản trả, của phụ lục đổi xe) cách bây giờ ít nhất `PHOTOS_ALERT_AFTER_MINUTES`.
  - `ODOMETER_MISMATCH` (chủ tiệm): `priorOdometerKm ≠ pickupOdometerKm`, hoặc `toPriorOdometerKm ≠ toOdometerKm`; bỏ những cái đã có `AlertAcknowledgement`. `subjectId` là id hợp đồng hoặc id phụ lục đổi xe.
  - `PAPER_NUMBER_MISSING` (chủ tiệm): mỗi cuốn có số thiếu thì một cảnh báo.
  - `CASH_NOT_CLOSED`: mỗi người có khoản thu `CASH`, hoặc cọc `RECEIVED`/`REFUNDED` tiền mặt, với giờ trước `shopDayStart(shopDateOf(now))` và sau lần chốt gần nhất của người đó. Nhân viên chỉ nhận của mình.
  - `CASH_TO_CONFIRM` (chủ tiệm): lần chốt có `confirmedAt` null.
  - `BACKUP_STALE` (chủ tiệm): `BackupRun` mới nhất cũ hơn `BACKUP_STALE_AFTER_HOURS`, hoặc không có.
  - Thứ tự: `BACKUP_STALE`, `CASH_TO_CONFIRM`, `CASH_NOT_CLOSED`, `PHOTOS_MISSING`, `ODOMETER_MISMATCH`, `PAPER_NUMBER_MISSING`; trong mỗi loại, cũ trước.
- **`POST /alerts/acknowledgements`** (chủ tiệm, CASL subject `AlertAcknowledgement`): `subjectId` không có km lệch thì `404`; đã xem rồi thì `200`. Nhật ký `ALERT_ACKNOWLEDGED`. Trả `201`.
- **`backup-db.sh`:** sau khi tải lên S3 xong, chạy trong container postgres:

  ```bash
  docker exec -i "$POSTGRES_CONTAINER" psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -v ON_ERROR_STOP=1 -v label="$LABEL" -v key="$KEY" -v bytes="$BYTES" <<'SQL'
  INSERT INTO backup_runs (label, object_key, bytes) VALUES (:'label', :'key', :bytes);
  SQL
  ```

  Ghi lỗi thì script thoát khác 0 như các bước khác. `docs/runbook/backup-restore.md` thêm một câu: A2 báo chủ tiệm khi quá 26 giờ không có bản sao lưu.

- [ ] **Step 1: Viết test** trong `alerts.e2e-spec.ts`. Mốc thời gian cũ đặt bằng `prisma.*.update` (như `status` ở kế hoạch 5).
  - **"tells everyone about a contract still missing photos two hours on":** hợp đồng không ảnh, `createdAt` lùi 121 phút → nhân viên và chủ tiệm đều có `PHOTOS_MISSING` `CONTRACT`; lùi 119 phút → không. Trả xe không ảnh, biên bản lùi 121 phút → `PHOTOS_MISSING` `RETURN`.
  - **"tells the owner about km that differ from the bike's last, until seen":**
    - Xe có km 1.200; hợp đồng giao với km 1.250 → chủ tiệm có `ODOMETER_MISMATCH` (`recordedKm` 1.200, `enteredKm` 1.250); nhân viên không có.
    - Nhân viên gọi `acknowledgements`: `403`. Chủ tiệm gửi ghi chú: `201`; cảnh báo hết; gửi lại: `200`.
    - Đổi xe với km xe mới khác km đã lưu → `ODOMETER_MISMATCH` `SWAP`.
    - Hợp đồng giao đúng km 1.200 → không có.
  - **"finds the numbers skipped in a book, and lets the owner void one":**
    - Cuốn tiền tố "T", số 1–50. Hợp đồng "T-0001", "t2", "T 0005" → cảnh báo có `[3, 4]`.
    - Hủy số 3 kèm lý do → còn `[4]`; hủy số 5 → `409 PAPER_NUMBER_USED`; hủy số 51 → `422 PAPER_NUMBER_OUTSIDE_BOOK`.
    - Lập hợp đồng "T3" → `409 PAPER_NUMBER_VOIDED`.
    - Cuốn "T" 40–60 → `409 CONTRACT_BOOK_OVERLAP`. Nhân viên `POST /contract-books` → `403`.
  - **"tells about cash left unclosed from an earlier day, and a closing to confirm":**
    - Khoản thu tiền mặt của nhân viên, `receivedAt` lùi 2 ngày → nhân viên và chủ tiệm có `CASH_NOT_CLOSED`; nhân viên khác thì không thấy của người này.
    - Nhân viên chốt → hết `CASH_NOT_CLOSED`; chủ tiệm có `CASH_TO_CONFIRM` kèm `differenceVnd`; nhân viên không có.
  - **"tells the owner when no backup ran in 26 hours":** không có `BackupRun` → `BACKUP_STALE` với `lastAt: null`; thêm một dòng `finishedAt` lùi 25 giờ → hết; lùi 27 giờ → có lại.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- alerts`. Expected: FAIL (404).
- [ ] **Step 3: Cài đặt** theo Interfaces. Migration tạo bằng `--create-only`, đọc SQL rồi áp.
- [ ] **Step 4: Chạy lại.**
  - `cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build`. Expected: PASS.
  - `bash -n infra/scripts/backup-db.sh` và, nếu có `shellcheck`, `shellcheck infra/scripts/backup-db.sh`. Expected: không lỗi.
- [ ] **Step 5: Commit** — `feat(api): alerts for photos, km, skipped paper numbers, cash and backups; contract books`

---

### Task 5: A3 — Doanh thu và danh sách điều chỉnh

**Files:**

- Create: `apps/api/src/modules/revenue/{revenue.module.ts, revenue.controller.ts, revenue.service.ts}`
- Modify: `apps/api/src/app.module.ts`, `apps/api/src/modules/authz/{subjects.ts, casl-ability.factory.ts}`
- Test: `apps/api/test/revenue.e2e-spec.ts`

**Interfaces:**

- Consumes: Task 1 (`summarizeRevenue`, `vehicleAt`, `periodRange`, `periodBuckets`, `shopDayStart`, các schema doanh thu), `contractSegments` (kế hoạch 5).
- **CASL:** subject `Revenue`, chỉ chủ tiệm (`Action.Read`). Nhân viên nhận `403` ở cả ba endpoint.
- **`GET /revenue?granularity=&period=`** → `revenueResponseSchema`:
  - Khoảng: `DAY`/`MONTH` theo `periodRange`; `YEAR` không giới hạn.
  - Đọc khoản thu trong khoảng (`receivedAt ≥ shopDayStart(from)` và `< shopDayStart(to)`), kèm hợp đồng và các phụ lục đổi xe để tính `vehicleAt`.
  - `deposits`: tổng `RECEIVED`, `DEDUCTED`, `REFUNDED` có `at` trong khoảng.
  - Nhãn: biển số hiện tại của xe, tên hiển thị của người thu.
- **`GET /revenue/payments?from=&to=&userId=`** → từng khoản thu trong `[shopDayStart(from), shopDayStart(to + 1 ngày))`, cũ trước; `vehicle` là xe lúc thu; `userId` lọc người thu.
- **`GET /revenue/adjustments?from=&to=&userId=`** → dòng `PriceAdjustment` (`kind` = `DISCOUNT`/`SURCHARGE`, `line`, `reason`, người lập, `createdAt`) và khoản thu âm (`kind` = `GIVE_BACK`, `line` = loại khoản thu, `amountVnd` = trị tuyệt đối, `reason` = ghi chú, người thu, `receivedAt`), gộp và xếp cũ trước; `userId` lọc người lập hoặc người thu.

- [ ] **Step 1: Viết test** trong `revenue.e2e-spec.ts`. Dữ liệu riêng của test: chủ tiệm và nhân viên "Lan"; giờ khoản thu đặt lại bằng `prisma.payment.update` để rơi vào tháng 11/2026 (một tháng không ai khác dùng).
  - **"sums November by day in shop time, give-backs and deposit deductions included":**
    - Khoản thu 450.000 lúc `2026-11-01T16:59Z`, 100.000 `DEPOSIT` lúc `2026-11-01T17:00Z`, −100.000 lúc `2026-11-02T01:00Z`.
    - `granularity=DAY&period=2026-11`: 30 nhóm; `2026-11-01` = 450.000; `2026-11-02` = 0 (100.000 − 100.000); tổng 450.000.
  - **"splits the month by bike after a swap, and by who took the money":** hợp đồng đổi xe ngày 10; khoản thu ngày 5 thuộc xe cũ, ngày 15 thuộc xe mới; `byStaff` có Lan với đúng tổng của Lan.
  - **"sums a year by month and all years by year":** `MONTH&period=2026` có 12 nhóm, `2026-11` = tổng tháng 11; `YEAR` có nhóm `2026`.
  - **"lists the payments of a range for the CSV, with the bike of the time":** `payments?from=2026-11-01&to=2026-11-30` có 3 khoản, mỗi khoản có `paperNumber`, tên khách, biển số, người thu.
  - **"lists discounts, surcharges and give-backs, filtered by staff":** hợp đồng giảm 30.000 (lý do "Khách quen") do Lan lập, một khoản trả lại −100.000 (ghi chú "Trả sớm") → `adjustments` có `DISCOUNT` 30.000 và `GIVE_BACK` 100.000; `userId=<chủ tiệm>` không có hai dòng của Lan.
  - **"keeps revenue from staff":** Lan gọi cả ba endpoint → `403`.
  - **"refuses a range longer than 366 days":** `payments?from=2025-01-01&to=2026-01-02` → `400`.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- revenue`. Expected: FAIL (404).
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): revenue by day, month and year, by bike and staff; payments and adjustments lists`

---

### Task 6: A3 — Tra phạt nguội, biển số đang dùng, đọc nhật ký

**Files:**

- Create: `apps/api/src/modules/lookup/{lookup.module.ts, fine-lookup.controller.ts, fine-lookup.service.ts}`, `apps/api/src/modules/audit/{audit-logs.controller.ts, audit-logs.service.ts}`, migration `apps/api/prisma/migrations/20261213050000_active_plate_key/`
- Modify: `apps/api/prisma/schema.prisma`, `apps/api/src/app.module.ts`, `apps/api/src/modules/audit/audit.module.ts`, `apps/api/src/modules/fleet/{vehicles.service.ts, fleet.rules.ts}`
- Test: `apps/api/test/lookup.e2e-spec.ts`, `apps/api/test/audit-logs.e2e-spec.ts`, `apps/api/test/fleet.e2e-spec.ts`

**Interfaces:**

- Consumes: Task 1 (`fineLookupQuerySchema`, `auditLogQuerySchema`, `AUDIT_PAGE_SIZE`), `contractSegments`, `plateKey` (kế hoạch 2).
- **Biển số đang dùng:**
  - `Vehicle.activePlateKey String? @unique`; `plateKey` bỏ `@unique`, thêm `@@index([plateKey])`.
  - Migration điền `active_plate_key = plate_key` cho xe đang dùng.
  - `VehiclesService`: tạo, sửa biển, ngừng dùng, dùng lại đều ghi `activePlateKey` (= `plateKey` khi đang dùng, `null` khi ngừng). Trùng thì `409 CONFLICT_PLATE_TAKEN` như cũ.
- **`GET /lookup/fine?plate=&at=`** (cả hai vai trò, CASL đọc `Contract`):
  - `vehicles`: mọi xe có `plateKey` = `plateKey(plate)`.
  - `matches`: hợp đồng có một đoạn (`contractSegments`) trên một xe trong `vehicles` với `from ≤ at < until`.
- **`GET /audit-logs`** (chủ tiệm; CASL đọc `AuditLog`, nhân viên `403`) theo `auditLogQuerySchema`:
  - Xếp `(createdAt, id)` giảm dần. `before` là con trỏ mờ (base64url của `createdAt|id`); sai dạng thì `400`.
  - `label`: `Contract` → số hợp đồng; `Customer` → tên; `Hold` → tên khách; `Vehicle` → biển số; `User` → tên hiển thị; `Payment` → số hợp đồng của khoản thu; loại khác → `null`. Đọc theo lô, mỗi loại một truy vấn.

- [ ] **Step 1: Viết test.**
  - `lookup.e2e-spec.ts`:
    - **"finds the rental of a plate at a time, however the plate is typed":** hợp đồng xe "43B1-234.56" từ ngày 1 tới ngày 3 → tra "43b1 234.56" lúc ngày 2: một kết quả với khách và người lái; lúc ngày 4: không có kết quả, `vehicles` vẫn có xe đó.
    - **"gives the moment of a swap to the new bike":** đổi xe lúc T → tra biển xe mới lúc T ra hợp đồng; tra biển xe cũ lúc T không ra.
    - **"follows a plate moved to a new bike":** xe A mang biển P cho thuê ngày 1–3, rồi ngừng dùng; xe B thêm mới với biển P, cho thuê ngày 10–12 → tra P ngày 2 ra hợp đồng của A, ngày 11 ra hợp đồng của B; `vehicles` có cả hai.
  - `fleet.e2e-spec.ts`, thêm **"takes a retired bike's plate for a new bike, but not back while in use":** ngừng dùng xe A biển P → tạo xe B biển P: `201`; dùng lại xe A: `409 CONFLICT_PLATE_TAKEN`.
  - `audit-logs.e2e-spec.ts`:
    - **"lists the log newest first, with who, what and a readable label":** lập hợp đồng rồi sửa ghi chú → hai dòng đầu là `CONTRACT_UPDATED` rồi `CONTRACT_CREATED`, `label` = số hợp đồng, `before.note`/`after.note` có giá trị cũ và mới.
    - **"filters by person, record, action and dates, and pages by cursor":** lọc `entityType=Contract&entityId=<id>` chỉ ra dòng của hợp đồng đó; `action=PAYMENT_RECORDED` chỉ ra loại đó; tạo 51 dòng (51 khoản thu) → trang đầu 50 dòng với `nextCursor`, trang sau có dòng còn lại; `before=abc` → `400`.
    - **"keeps the log from staff":** nhân viên → `403`.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/api && LOG_LEVEL=silent pnpm test:e2e -- lookup audit-logs fleet`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/api && pnpm lint && pnpm typecheck && pnpm test && LOG_LEVEL=silent pnpm test:e2e && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(api): fine lookup by plate and time, plates unique among bikes in use, the audit log to read`

---

### Task 7: A2 — Hôm nay, cảnh báo, tra cứu hợp đồng

**Files:**

- Create: `apps/admin/src/features/home/api/home-api.ts`, `apps/admin/src/features/home/components/{today-lists/*, alerts-card/*, rentals-risk/*}` (mỗi thư mục có `.tsx`, `use-*.ts`, `.module.css`, test), `apps/admin/src/features/contracts/components/contract-filters/*`
- Modify: `apps/admin/src/features/home/components/home-page/*`, `apps/admin/src/app/home-route.tsx`, `apps/admin/src/features/contracts/components/contracts-page/*`, `apps/admin/src/features/contracts/api/contracts-api.ts`, `apps/admin/src/i18n/messages/vi.json`
- Test: test cạnh mỗi component; `apps/admin/src/features/contracts/components/contracts-page/contracts-page.test.tsx`

**Interfaces:**

- Consumes: Task 2 (`/today`, bộ lọc `/contracts`), Task 4 (`/alerts`, `/alerts/acknowledgements`).
- **`homeApi`:** `today(): Promise<TodayResponse>`, `alerts(): Promise<{ data: Alert[] }>`, `acknowledge(body): Promise<void>`. Query key `['today']`, `['alerts']`; làm mới khi cửa sổ được focus lại và mỗi 5 phút (`HOME_REFRESH_MS = 300_000`).
- **`HomePage({ displayName, role })`:** lời chào; `AlertsCard`; `TodayLists` (hai danh sách, mỗi danh sách 3 nhóm, nhóm rỗng ẩn đi, cả hai rỗng thì một câu "Hôm nay không có xe giao hay trả"); `RentalsRisk` chỉ khi `rentals` khác `null`.
- **Mỗi cảnh báo** có một câu và một liên kết để xử lý:
  - `PHOTOS_MISSING` → trang hợp đồng;
  - `ODOMETER_MISMATCH` → trang hợp đồng, kèm nút "Đã xem" mở hộp thoại ghi chú (chỉ chủ tiệm);
  - `PAPER_NUMBER_MISSING` → `/settings/books`;
  - `CASH_NOT_CLOSED`, `CASH_TO_CONFIRM` → `/cash`;
  - `BACKUP_STALE` → không có liên kết, câu nhắc xem sổ tay sao lưu.
- **Tra cứu:** `ContractFilters` trên danh sách hợp đồng: trạng thái (thêm "Tất cả"), nhân viên (chủ tiệm mới thấy ô này; danh sách người dùng lấy từ `/users`), xe, từ ngày, đến ngày, ô chữ. Bộ lọc đọc và ghi `URLSearchParams`. `truncated` thì hiện câu nhắc thu hẹp bộ lọc. Dòng hợp đồng đã trả hiện giờ trả thật; nhãn "Thiếu ảnh" theo `photosComplete`.

- [ ] **Step 1: Viết test** (Vitest + MSW, khổ 375 px như các test trước):
  - `home-page.test.tsx`:
    - **"groups pick-ups and returns into late, today and tomorrow":** dữ liệu có một đơn quá giờ, một đơn hôm nay, một hợp đồng trả trễ, một hợp đồng ngày mai → đúng tiêu đề nhóm, dòng trễ có nút "Trả xe" tới `/contracts/:id/return`.
    - **"says so when nothing is due":** cả hai danh sách rỗng → câu "Hôm nay không có xe giao hay trả".
    - **"shows the owner the rentals with a rider short of the licence, and staff not":** `rentals: { active: 3, unlicensed: 1 }` → có câu; `rentals: null` → không.
  - `alerts-card.test.tsx`:
    - **"words each alert and links to where it is fixed":** đủ 6 loại → mỗi loại một câu đúng (số tiền định dạng VND, số hợp đồng), liên kết đúng đường dẫn.
    - **"marks a km mismatch seen with a note":** bấm "Đã xem", ghi chú rỗng → lỗi tại ô; có ghi chú → gửi `{ kind: 'ODOMETER_MISMATCH', subjectId, note }`, cảnh báo được tải lại.
  - `contracts-page.test.tsx`, thêm:
    - **"looks contracts up by staff, bike, dates and text, kept in the address bar":** chọn nhân viên, xe, ngày, gõ chữ → request có đủ tham số; tải lại trang với cùng địa chỉ thì các ô giữ giá trị.
    - **"says when the list was cut":** `truncated: true` → câu nhắc.
    - **"shows the real return time and the missing photos of a returned contract":** tab "Đã trả" hiện giờ trả thật; `photosComplete: false` → nhãn "Thiếu ảnh".
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm exec vitest run src/features/home src/features/contracts/components/contracts-page`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): today's pick-ups, returns and alerts; contract lookup filters`

---

### Task 8: A2 — Tiền cuối ngày và cuốn hợp đồng

**Files:**

- Create: `apps/admin/src/features/cash/{api/cash-api.ts, components/cash-page/*, components/closing-form/*, components/closings-list/*}`, `apps/admin/src/features/settings/components/contract-books-page/*`
- Modify: `apps/admin/src/app/app-routes.tsx`, `apps/admin/src/components/layout/app-shell/nav-items.ts`, `apps/admin/src/features/settings/components/settings-page/*` (liên kết), `apps/admin/src/lib/settings/settings-api.ts`, `apps/admin/src/i18n/messages/vi.json`
- Test: test cạnh mỗi component; `apps/admin/src/app/app-routes.test.tsx`

**Interfaces:**

- Consumes: Task 3 (`/cash-closings*`), Task 4 (`/contract-books*`).
- **Route:** `/cash` (cả hai vai trò, `ADM-CASH01`); `/settings/books` (chủ tiệm, `ADM-SET04`). Menu thêm `cash` (biểu tượng `Wallet`, "Thêm" trên điện thoại).
- **`CashPage`:**
  - **Két của tôi:** bảng khoản thu tiền mặt, cọc nhận, cọc hoàn trong kỳ; ngoại tệ theo loại; số dự kiến; ô "Số tiền mặt đếm được" (`MoneyField`), ô ghi chú (hiện lỗi khi số đếm khác số dự kiến mà để trống); nút "Chốt tiền". `requestId` tạo một lần khi mở form, giữ qua các lần gửi lại.
  - Nhận `409 CASH_CHANGED` thì báo bằng toast, tải lại kỳ đang mở, giữ số đã đếm.
  - **Cọc đang giữ của tiệm:** tiền mặt và chuyển khoản.
  - **Các lần chốt:** nhân viên thấy của mình; chủ tiệm thấy mọi người, lọc "Chưa xác nhận", mỗi dòng có nút "Đã nhận tiền". Dòng lệch tiền đánh dấu bằng chữ và màu `--color-bad`.
- **`ContractBooksPage`:** danh sách cuốn (tiền tố, khoảng số, đã dùng, số thiếu, số đã hủy kèm lý do); form thêm cuốn; form hủy số (số, lý do). Lỗi api hiện ở đúng ô qua `applyServerErrors`.

- [ ] **Step 1: Viết test:**
  - `cash-page.test.tsx`:
    - **"shows what the drawer should hold, foreign cash apart":** số dự kiến 2.450.000 đ, dòng "20 USD (đã tính 500.000 đ)".
    - **"asks for a note when the count differs, then closes once":** đếm 2.440.000, ghi chú rỗng → lỗi tại ô ghi chú, không gửi; có ghi chú → gửi một lần với `expectedVnd` 2.450.000 và `requestId`; toast "Đã chốt tiền".
    - **"reloads the figures when they moved":** api trả `409 CASH_CHANGED` → toast, có request `current` mới, ô số đếm giữ giá trị.
    - **"lets the owner confirm a closing, staff not":** chủ tiệm có nút "Đã nhận tiền" và gửi `confirm`; nhân viên không có nút.
  - `contract-books-page.test.tsx`:
    - **"adds a book and lists its missing numbers":** gửi `{ prefix: 'T', firstNumber: 1, lastNumber: 50 }`; danh sách hiện "Còn thiếu: 3, 4".
    - **"voids a number with a reason, and shows the api's refusal at the field":** gửi `{ number: 5, reason }`; api trả `409 PAPER_NUMBER_USED` → lỗi tại ô số.
  - `app-routes.test.tsx`, thêm: nhân viên mở `/settings/books` thì bị chặn như `/settings`; nhân viên mở `/cash` được.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm exec vitest run src/features/cash src/features/settings src/app`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): cash closings with the owner's confirmation; contract books in settings`

---

### Task 9: A2 — Doanh thu và xuất CSV

**Files:**

- Create: `apps/admin/src/lib/csv/{csv.ts, csv.test.ts, download-csv.ts}`, `apps/admin/src/features/revenue/{api/revenue-api.ts, model/use-revenue-export.ts, components/revenue-page/*, components/revenue-table/*, components/adjustments-list/*}`
- Modify: `apps/admin/src/app/app-routes.tsx`, `nav-items.ts`, `vi.json`
- Test: `csv.test.ts`, test cạnh mỗi component

**Interfaces:**

- Consumes: Task 5.
- **`lib/csv/csv.ts`:** `type CsvCell = string | number | null`; `toCsv(header: readonly string[], rows: readonly (readonly CsvCell[])[]): string` theo phần Quyết định (RFC 4180, CRLF, chặn công thức ở ô chữ, `null` là ô rỗng).
- **`lib/csv/download-csv.ts`:** `downloadCsv(fileName: string, csv: string): void` — thêm BOM `﻿`, tạo `Blob` `text/csv;charset=utf-8`, bấm một `<a download>` tạm, rồi thu hồi URL.
- **Route** `/revenue` (chủ tiệm, `ADM-REV01`); menu `revenue` (biểu tượng `ChartColumn`, chỉ `OWNER`, "Thêm").
- **`RevenuePage`:**
  - Chọn cách xem (Ngày / Tháng / Năm) và kỳ (tháng hoặc năm, mặc định kỳ hiện tại); giữ trên thanh địa chỉ.
  - Tổng kỳ; bảng theo nhóm (cột tổng, tiền mặt, chuyển khoản, trừ vào cọc); bảng theo xe; bảng theo nhân viên; dòng tiền cọc (nhận, trừ, hoàn) ghi rõ "không tính vào doanh thu".
  - `AdjustmentsList`: lọc theo nhân viên; mỗi dòng có loại (Giảm giá, Phụ thu, Trả lại), khoản, số tiền, lý do, người làm, giờ, liên kết hợp đồng.
  - Hai nút "Xuất CSV khoản thu" và "Xuất CSV giảm giá, phụ thu, trả lại" cho khoảng của kỳ đang xem (`YEAR` thì nút ẩn, vì vượt 366 ngày). Tên file qua i18n, ví dụ `khoan-thu-2026-12.csv`.
  - Cột CSV khoản thu: giờ, số hợp đồng, khách, biển số, loại, hình thức, số tiền, ngoại tệ, số ngoại tệ, người thu, ghi chú.

- [ ] **Step 1: Viết test:**
  - `csv.test.ts`:
    - **"quotes commas, quotes and line breaks":** ô `Nguyễn, "Bin"\nB` → `"Nguyễn, ""Bin""\nB"`.
    - **"neutralises cells Excel would run as formulas":** `=SUM(A1)` → `'=SUM(A1)`; `+84 905` → `'+84 905`; `-x` → `'-x`; `@a` → `'@a`.
    - **"keeps amounts as numbers, negative ones too":** số −100000 → `-100000` không có dấu nháy.
    - **"ends each line with CRLF and leaves null empty":** `toCsv(['a', 'b'], [[1, null]])` là `a,b\r\n1,\r\n`.
  - `revenue-page.test.tsx`:
    - **"shows the days of a month with their totals, negative ones as negative":** dữ liệu có một ngày −100.000 → ô hiện "−100.000 đ".
    - **"exports the month's payments to CSV":** bấm nút → `downloadCsv` (mock) nhận tên file của tháng và nội dung có dòng tiêu đề tiếng Việt và một dòng của khoản thu mẫu.
    - **"filters discounts, surcharges and give-backs by staff":** chọn "Lan" → request có `userId`.
    - **"hides the export of a whole-years view":** cách xem Năm → không có nút xuất.
  - `app-routes.test.tsx`, thêm: nhân viên mở `/revenue` bị chặn; menu của nhân viên không có "Doanh thu".
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm exec vitest run src/lib/csv src/features/revenue src/app`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): revenue by day, month and year with CSV export, and the adjustments list`

---

### Task 10: A2 — Tra phạt nguội và nhật ký

**Files:**

- Create: `apps/admin/src/features/lookup/{api/lookup-api.ts, components/fine-lookup-page/*}`, `apps/admin/src/features/audit/{api/audit-api.ts, components/audit-page/*, components/audit-entry/*}`
- Modify: `apps/admin/src/app/app-routes.tsx`, `nav-items.ts`, `apps/admin/src/features/contracts/components/contract-page/*` (liên kết "Lịch sử sửa"), `vi.json`
- Test: test cạnh mỗi component

**Interfaces:**

- Consumes: Task 6.
- **Route** `/lookup/fine` (cả hai vai trò, `ADM-LOOK01`, menu `lookup`, biểu tượng `ScanSearch`); `/audit` (chủ tiệm, `ADM-AUDIT01`, menu `audit`, biểu tượng `History`).
- **`FineLookupPage`:** ô biển số, ô thời điểm (`DateTimeField`, giờ tiệm); kết quả: mỗi hợp đồng một thẻ (số hợp đồng có liên kết, khách với quốc tịch, giấy tờ, điện thoại; người lái; nhân viên lập; giờ nhận, giờ trả); không có kết quả thì "Lúc đó xe không cho thuê"; không có xe nào mang biển đó thì "Không có xe nào mang biển số này".
- **`AuditPage`:** bộ lọc (người làm, loại bản ghi, việc làm, từ ngày, đến ngày; `entityType`/`entityId` đọc từ thanh địa chỉ); danh sách dòng (giờ, người làm, việc làm đã dịch, nhãn và liên kết của bản ghi); nút "Xem thêm" dùng `nextCursor` (`useInfiniteQuery`).
- **`AuditEntry`:** mở ra thì liệt kê trường đã đổi (`before[key] !== after[key]` so bằng JSON), mỗi dòng "nhãn trường: cũ → mới"; dòng tạo mới (`before` null) liệt kê giá trị của `after`. Nhãn trường từ `audit.fields.<key>` nếu có, không có thì tên gốc.
- **Trang hợp đồng:** chủ tiệm thấy liên kết "Lịch sử sửa" tới `/audit?entityType=Contract&entityId=<id>`.

- [ ] **Step 1: Viết test:**
  - `fine-lookup-page.test.tsx`:
    - **"finds the rental of a plate at a time":** gửi `plate` và `at` (giờ tiệm đổi ra UTC đúng); hiện tên khách, số hộ chiếu, người lái, nhân viên lập.
    - **"says when the bike was not out, and when no bike has the plate":** `matches` rỗng → câu thứ nhất; `vehicles` rỗng → câu thứ hai.
  - `audit-page.test.tsx`:
    - **"lists changes newest first with who, what and a link":** dòng `CONTRACT_UPDATED` hiện "Sửa hợp đồng", tên người làm, liên kết tới hợp đồng.
    - **"shows the fields a correction changed":** mở dòng có `before.note: 'A'`, `after.note: 'B'` và `paperRentVnd` không đổi → chỉ có dòng "Ghi chú: A → B".
    - **"loads older entries":** bấm "Xem thêm" → request có `before=<cursor>`, danh sách nối thêm.
    - **"reads the record to show from the address bar":** mở `/audit?entityType=Contract&entityId=c1` → request có hai tham số đó.
  - `contract-page.test.tsx`, thêm: chủ tiệm thấy "Lịch sử sửa" với đường dẫn đúng; nhân viên không thấy.
- [ ] **Step 2: Chạy.** Lệnh: `cd apps/admin && pnpm exec vitest run src/features/lookup src/features/audit src/features/contracts/components/contract-page`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** theo Interfaces.
- [ ] **Step 4: Chạy lại.** Lệnh: `cd apps/admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat(admin): fine lookup by plate and time, and the audit log`

---

### Task 11: Thử cả luồng trên stack Docker và cập nhật tiến độ

**Files:**

- Create: `apps/admin/e2e/control.spec.ts`, `apps/admin/e2e/reports.spec.ts`, `docs/phases/phase-1a/{F1a.11-hom-nay-canh-bao.md, F1a.12-tien-cuoi-ngay.md, F1a.13-doanh-thu.md, F1a.14-tra-cuu-nhat-ky.md}`
- Modify: `apps/admin/e2e/support/rental.ts` (nếu cần hàm dùng chung), `docs/phases/phase-1a/README.md`

**Interfaces:**

- Consumes: mọi task trước; `makeContract`, `addBike`, `runId`, `shopInput` (kế hoạch 5).
- Kiểm `C:` còn ít nhất 10 GB trống trước khi build stack.

- [ ] **Step 1: Viết test Playwright:**
  - `control.spec.ts` — **"staff close the drawer short; the owner sees it on Hôm nay and confirms":**
    - Chủ tiệm thêm xe (km 1.200) và nhân viên. Nhân viên (375 px) lập hợp đồng với km 1.250, thu tiền thuê tiền mặt.
    - Nhân viên mở "Tiền cuối ngày", đếm ít hơn 10.000, ghi chú, chốt.
    - Chủ tiệm (1440 px) mở Hôm nay: có cảnh báo chờ xác nhận tiền của nhân viên đó, với số lệch; có cảnh báo km không khớp của hợp đồng đó.
    - Chủ tiệm bấm "Đã xem" kèm ghi chú → cảnh báo km biến mất. Mở "Tiền cuối ngày", bấm "Đã nhận tiền" → về Hôm nay, cảnh báo tiền của nhân viên đó biến mất.
  - `reports.spec.ts` — **"the owner reads today's revenue, exports it, looks up a fine and reads the log":**
    - Chủ tiệm lập hợp đồng có thu tiền.
    - "Doanh thu": nhóm hôm nay có số tiền ≥ khoản vừa thu. Bấm "Xuất CSV khoản thu" (`page.waitForEvent('download')`), đọc file: dòng đầu là tiêu đề tiếng Việt, có một dòng chứa số hợp đồng vừa lập.
    - "Tra phạt nguội": biển số của xe, thời điểm bây giờ → thấy tên khách.
    - "Nhật ký": lọc theo hợp đồng qua liên kết "Lịch sử sửa" → thấy dòng "Lập hợp đồng".
    - Nhân viên mở `/revenue` thì không vào được.
- [ ] **Step 2: Build lại stack, migrate, chạy.**
  - Lệnh build và chạy stack như kế hoạch 5 (`docker compose -p motorent-local … --profile tools build`, `run --rm migrate`, `up -d --wait`).
  - Lệnh test: `cd apps/admin && E2E_OWNER_USERNAME=chu E2E_OWNER_PASSWORD="$(cat ../../.superpowers/e2e-owner-password)" pnpm e2e`.
  - Expected: PASS trên Chromium và WebKit, không vi phạm CSP.
  - Xong thì xóa các image `<none>` của project `motorent-local` mà lần build này để lại.
- [ ] **Step 3: Thử tay** ở 375 px sáng và 1440 px tối (ảnh chụp toàn trang): Hôm nay, Tiền cuối ngày, Doanh thu, Tra phạt nguội, Nhật ký, Cuốn hợp đồng, danh sách hợp đồng có bộ lọc. Lỗi tìm thấy: viết test đỏ trước, rồi sửa.
- [ ] **Step 4: Tài liệu:**
  - 4 file tính năng mới, trạng thái "Xong", có mã màn hình và checklist như F1a.09, F1a.10.
  - `README.md` của phase-1a: kế hoạch 6 chuyển "Xong"; bảng tính năng thêm F1a.11 → F1a.14.
- [ ] **Step 5: Commit** — `test(admin): end-to-end owner's controls; track F1a.11 to F1a.14`
