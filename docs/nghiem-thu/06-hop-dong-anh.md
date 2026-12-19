# 06. Hợp đồng và ảnh

- **Vai:** nhân viên Lan (điện thoại) cho phần A; chủ tiệm (máy tính) cho phần B và C.
- **Tính năng:** [F1a.07 Hợp đồng](../phases/phase-1a/F1a.07-hop-dong.md), [F1a.08 Ảnh](../phases/phase-1a/F1a.08-anh.md).
- **Cần có trước:** [05](05-don-giu-lich-xe.md).

**Mục đích.** Khách ký hợp đồng giấy ở tiệm, rồi nhân viên nhập lại vào A2 theo đúng thứ tự trên tờ giấy. Ba trường hợp:

- **A. Anna:** lập từ đơn giữ, có giảm giá, có giao xe. Chụp đủ 7 ảnh, trong đó một ảnh gửi lúc mất mạng.
- **B. Chloe:** khách vãng lai, không có bằng lái, thuê 27 giờ.
- **C. David:** hợp đồng giấy viết 3 ngày trước, nay đã quá giờ trả. Dùng cho [kịch bản 09](09-tra-xe.md).

Số hợp đồng: T001, T002 và **T004**. Bỏ qua T003 có chủ ý, để thấy cảnh báo "thiếu số" ở [kịch bản 07](07-hom-nay-tien-cuoi-ngay.md).

## A. Anna: hợp đồng từ đơn giữ (Lan, điện thoại)

### 1. Mở đơn giữ, bấm Lập hợp đồng

Lan đăng nhập trên điện thoại, bấm **Đơn giữ** ở thanh dưới, bấm đơn của **Anna Weber**, kéo xuống bấm **Lập hợp đồng**.

<img src="anh/06-01-don-giu-lap-hop-dong.webp" width="300" alt="Đơn giữ của Anna, nút Lập hợp đồng">

### 2. Số hợp đồng, bên thuê, người lái

- **Số hợp đồng**: `T001`.
- **Bên thuê**: A2 lấy sẵn Anna từ đơn giữ.
- **Người lái**: tích ô **Anna Weber** nếu chưa tích (A2 đã biết Anna có bằng A1).

<img src="anh/06-02-so-hop-dong-ben-thue.webp" width="300" alt="Số hợp đồng T001, bên thuê Anna, người lái">

### 3. Xe, giờ và tiền thuê

1. **Xe** và **Giao xe** lấy sẵn từ đơn giữ: 43B1-123.45, giao 3,4 km.
2. Anna tới lấy xe sớm hơn đơn giữ. Sửa **Giờ nhận** thành bây giờ, **Giờ trả dự kiến** thành đúng 3 ngày sau, cùng giờ.

   <img src="anh/06-03-xe-gio-tien-thue.webp" width="300" alt="Xe, giờ nhận, giờ trả và giao xe">

3. Ở **Tiền thuê**, A2 hiện **Giá thuê niêm yết 450.000 đ**. Trên tờ giấy, tiệm ghi 400.000 đ vì Anna là khách quen:
   - sửa **Tiền thuê ghi trên giấy** thành `400000`;
   - A2 hiện "Giảm 50.000 đ tiền thuê" và bắt điền **Lý do giảm giá**: gõ `Khách quen`.

   <img src="anh/06-04-tien-thue-giam-gia.webp" width="300" alt="Giá niêm yết 450.000, trên giấy 400.000, giảm 50.000 với lý do">

### 4. Thu tiền và tiền cọc

- **Tiền thuê thu ngay**: 400.000 đ, **Hình thức** Tiền mặt. Phí giao 15.000 đ thu đủ lúc giao xe.
- **Tiền cọc**: A2 điền sẵn 2.000.000 đ của dòng Lead. **Hình thức nhận cọc**: Tiền mặt.

<img src="anh/06-05-thu-tien-coc.webp" width="300" alt="Thu lúc giao xe và tiền cọc">

Khách trả bằng đô la hay euro thì bật **Khách trả bằng ngoại tệ**: vẫn ghi số VND đã quy đổi, kèm loại và số ngoại tệ.

### 5. Biên bản giao xe, lưu

- **Số km lúc giao**: A2 điền sẵn 1.200 (km hiện tại của xe), khớp đồng hồ thì để nguyên.
- **Mức xăng**: kéo về giữa (½).
- **Số mũ bảo hiểm**: 2.
- Bấm **Lưu hợp đồng**.

<img src="anh/06-06-bien-ban-giao-xe.webp" width="300" alt="Biên bản giao xe: km, mức xăng, số mũ">

### 6. Ảnh bắt buộc

Lưu xong, A2 mở trang hợp đồng. Phần **Ảnh bắt buộc** có 7 ô, ô nào chưa có ảnh ghi "Chưa có".

<img src="anh/06-07-hop-dong-thieu-anh.webp" width="300" alt="Trang hợp đồng, 7 ảnh bắt buộc đều Chưa có">

**Thử mất mạng:**

1. Tắt Wi-Fi và dữ liệu di động của điện thoại.
2. Bấm ô **Đồng hồ km**, chụp một ảnh.
3. A2 báo "Còn 1 ảnh chưa gửi. Giữ trang này mở cho tới khi gửi xong."

   <img src="anh/06-08-anh-cho-gui.webp" width="300" alt="Còn 1 ảnh chưa gửi">

4. Bật mạng lại. Ảnh tự gửi, dòng báo biến mất. Trên iPhone, nếu ảnh chưa tự gửi thì bấm **Gửi ngay**.

Chụp tiếp 6 ô còn lại. Đủ 7 ảnh thì không còn ô nào "Chưa có". Bấm **Mở ảnh 1** để xem lại một ảnh.

<img src="anh/06-09-du-anh.webp" width="300" alt="Đủ 7 ảnh bắt buộc">

## B. Chloe: khách vãng lai, không có bằng (chủ tiệm, máy tính)

1. Bấm **Hợp đồng** ở thanh bên trái, rồi **Lập hợp đồng**.

   ![Danh sách hợp đồng, nút Lập hợp đồng](anh/06-10-danh-sach-hop-dong.webp)

2. Điền:
   - **Số hợp đồng**: `T002`.
   - **Bên thuê**: bấm **Khách mới**, gõ `Chloe Martin`, `+44 7700 900103`, bấm **Lưu khách**. Chọn **Giấy tờ** Hộ chiếu, số `F0000003`, bấm **Lưu giấy tờ**.
   - **Người lái**: bấm **Khách tự lái**, để **Bằng lái** là "Không có bằng", bấm **Lưu người lái**.
   - **Xe**: `43C1-246.80 · Honda Vision 110`.
   - **Giờ nhận**: bây giờ. **Giờ trả dự kiến**: 27 giờ sau (ngày mai, muộn hơn bây giờ 3 tiếng).
   - **Số km lúc giao**: sửa thành `850`. Giả sử đồng hồ ghi 850, còn A2 đang ghi 800. Cảnh báo này sẽ hiện ở kịch bản 07.
   - A2 báo "Chloe Martin không có bằng lái, xe này cần bằng A1 trở lên.": tích **Khách đã ký cam kết tự chịu trách nhiệm**.
3. Bấm **Lưu hợp đồng**, rồi tải lên đủ 7 ảnh.

![Form lập hợp đồng cho Chloe, cả trang](anh/06-11-khach-vang-lai.webp)

![Trang hợp đồng của Chloe sau khi đủ ảnh](anh/06-12-hop-dong-chloe.webp)

## C. David: hợp đồng giấy đã quá giờ trả (chủ tiệm, máy tính)

Chọn một giờ tròn **H** sớm hơn bây giờ ít nhất 3 tiếng. Ví dụ bây giờ 16:20 thì H = 13:00.

1. **Lập hợp đồng** mới, **Số hợp đồng** `T004`.
2. **Khách mới**: `David Brown`, `+44 7700 900104`; giấy tờ Hộ chiếu `B0000004`.
3. **Khách tự lái**, **Bằng lái** "Bằng hạng A1", số `DL0000004`, ngày cấp `02/08/2019`.
4. **Xe**: `43B1-555.66`.
5. **Giờ nhận**: 3 ngày trước lúc H. **Giờ trả dự kiến**: hôm nay lúc H.
6. **Số mũ bảo hiểm**: 1. Bấm **Lưu hợp đồng**, tải đủ 7 ảnh.

Ở **Hợp đồng**, tab **Đang thuê** giờ có 3 hợp đồng:

![Ba hợp đồng đang thuê, có nhãn Quá giờ trả và Người lái không đủ bằng](anh/06-13-hop-dong-dang-thue.webp)

## Kết quả mong đợi

Anna (T001):

- [ ] Lập từ đơn giữ thì A2 điền sẵn khách, xe, giao xe; đơn giữ của Anna biến khỏi tab **Đang giữ**.
- [ ] Giá thuê niêm yết 450.000 đ; ghi 400.000 đ thì hiện "Giảm 50.000 đ tiền thuê"; để trống lý do thì không lưu được.
- [ ] Trang hợp đồng ghi: đã thu Phí giao 15.000 đ và Tiền thuê 400.000 đ, cả hai Tiền mặt, người thu Lan; tiền cọc 2.000.000 đ, "Đang giữ 2.000.000 đ"; dòng "Giảm 50.000 đ tiền thuê — Khách quen".
- [ ] Mất mạng: ảnh nằm chờ, có dòng "Còn 1 ảnh chưa gửi"; có mạng lại thì tự gửi.
- [ ] Tải lại trang lúc ảnh đang chờ thì ảnh vẫn còn chờ, không mất.
- [ ] Đủ 7 ảnh: không còn ô "Chưa có".
- [ ] Trên **Lịch xe**, Anna giờ là thanh đặc (hợp đồng), không còn thanh viền (đơn giữ).

Chloe (T002):

- [ ] Giá thuê niêm yết **195.000 đ**: 1 ngày 120.000 đ cộng 3 giờ lẻ × 25.000 đ.
- [ ] Tiền cọc 0 đ (dòng Vision không cần cọc).
- [ ] Không tích ô cam kết thì không lưu được.
- [ ] Danh sách hợp đồng: Chloe có nhãn **Người lái không đủ bằng**.

David (T004) và danh sách:

- [ ] Giá thuê 450.000 đ, cọc 2.000.000 đ.
- [ ] Danh sách: David có nhãn **Quá giờ trả**.
- [ ] Nhập lại số `T001` cho một hợp đồng khác thì A2 báo "Số hợp đồng này đã được nhập."
- [ ] Hợp đồng nào chưa đủ ảnh thì danh sách có nhãn **Thiếu ảnh**. Chủ tiệm được báo ở **Hôm nay** nếu sau 2 giờ vẫn thiếu.

## Thử thêm (không bắt buộc)

- **Sửa chỗ nhập sai** (ở phần Biên bản giao xe): sửa được số hợp đồng, người lái, đồ giao kèm, km, mức xăng, ghi chú. Giờ thuê, xe và tiền không sửa ở đây: những thay đổi đó là phụ lục ([kịch bản 08](08-gia-han-doi-xe.md)).
- **Thu tiền** (ở phần Tiền): ghi thêm một khoản khách trả. Nếu tiệm phải **đưa tiền lại cho khách** (ví dụ chủ tiệm đồng ý hoàn tiền khi khách trả xe sớm), hoặc lỡ **ghi nhầm một khoản thu**, thì bật **Trả tiền cho khách hoặc hủy khoản ghi nhầm**. Vẫn gõ số tiền như bình thường; A2 sẽ trừ số đó khỏi tiền đã thu và doanh thu trong ngày. Bắt buộc ghi lý do vào ô Ghi chú. Khoản đã lưu không sửa hay xóa được, nên muốn hủy một khoản ghi nhầm thì ghi một khoản trả lại đúng bằng số đó.
  - [ ] Thử: chọn khoản Tiền thuê, thu 100.000 đ, rồi trả lại 100.000 đ kèm lý do. Dòng **Đã thu tiền thuê** quay về số cũ, và mục **Đã thu** có thêm dòng -100.000 đ "Trả lại · Tiền thuê · Tiền mặt".
  - Làm thử việc này sau [kịch bản 10](10-doanh-thu-tra-cuu-nhat-ky.md): nó thêm 2 dòng khoản thu, nên làm trước thì file CSV ở kịch bản 10 có 9 dòng chứ không phải 7.
- **Thêm xe cho cùng khách:** dùng khi khách đang thuê muốn thuê thêm một xe nữa, ví dụ cho bạn đi cùng. Ở trang hợp đồng của Anna (T001), bấm **Thêm xe cho cùng khách**.
  - [ ] Trang lập hợp đồng mới mở ra, đã điền sẵn bên thuê Anna Weber và người lái của hợp đồng T001. Xe, giờ và tiền để trống cho bạn nhập.
  - Chỉ xem, đừng lưu: lưu thì có thêm một hợp đồng, và số liệu ở [kịch bản 07](07-hom-nay-tien-cuoi-ngay.md), [10](10-doanh-thu-tra-cuu-nhat-ky.md) và [11](11-trang-web-a1.md) sẽ khác tài liệu. Bấm quay lại trên trình duyệt để bỏ.
