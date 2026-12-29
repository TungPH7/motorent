# 11. Trang web cho khách (A1)

- **Vai:** khách nước ngoài (máy tính và điện thoại).
- **Tính năng:** [F1b.01 API công khai](../phases/phase-1b/F1b.01-api-cong-khai.md), [F1b.03 Nền móng A1](../phases/phase-1b/F1b.03-nen-mong-a1.md), [F1b.04 Các trang, SEO](../phases/phase-1b/F1b.04-trang-seo.md).
- **Cần có trước:** [02](02-cai-dat-tiem.md), [03](03-xe-va-gia.md). Làm sau [08](08-gia-han-doi-xe.md) và [09](09-tra-xe.md) thì trạng thái xe khớp các ảnh dưới đây.

**Mục đích.** Khách tìm thấy tiệm trên web, xem xe nào còn hôm nay, giá bao nhiêu, rồi bấm chat với tiệm bằng app quen thuộc. Web không nhận đặt xe.

Mọi thứ trên web lấy từ A2: tên, địa chỉ, giờ mở cửa, dòng xe, giá, ảnh, kênh chat. Sửa trong A2 thì web đổi theo trong khoảng **1 phút**.

Trước ngày ra mắt, web có hộp đăng nhập của trình duyệt (tên `motorent`, xem [README](README.md#địa-chỉ-và-tài-khoản)) và chặn Google lập chỉ mục. Khách thật chưa vào được.

## Các bước

### 1. Trang chủ

Mở https://motorent.t2g.io.vn trên máy tính. Web chuyển tới trang tiếng Anh `/en`.

Đầu trang là hero ([F2.11](../phases/phase-2/F2.11-hero-va-dao.md)):

- ảnh người lái xe của tiệm; chưa có ảnh này thì là ảnh của một dòng xe;
- tiêu đề **Motorbike rental in Da Nang**;
- thẻ giá "from ₫… /day" kèm **Available today**, nút **See the bikes** và **Prices**;
- nút chat tròn ở góc dưới bên phải, bấm thì mở WhatsApp.

Các nút chat ở góc phải màn hình chỉ hiện khi hero đã ra khỏi màn hình.

![Trang chủ tiếng Anh](anh/11-01-trang-chu.webp)

Kéo xuống:

- Section đảo, ví dụ **Two bikes, two corners of Da Nang.** Mỗi dòng xe có ảnh đứng trên một đảo mây, kèm địa danh và trạng thái hôm nay. Chọn xe khác trong danh sách (hoặc bấm nút trước, nút sau) thì đảo cũ rơi xuống, đảo mới bay lên.
- **Rated on Google**, rồi **Prices and delivery**.
- Chân trang có địa chỉ, điện thoại, email, giờ mở cửa và các ngôn ngữ.

![Trang chủ, cả trang](anh/11-02-trang-chu-ca-trang.webp)

Hai ảnh chụp trên là trang chủ trước kế hoạch 5b; cần chụp lại sau khi phát hành.

### 2. Danh sách xe và trạng thái

Bấm **Bikes** ở đầu trang.

![Danh sách xe: Vision đang cho thuê, Lead còn xe hôm nay](anh/11-03-danh-sach-xe.webp)

Trạng thái của dòng xe tính từ lịch của các chiếc xe:

| Trạng thái trên web        | Khi nào                                 | Lúc này                                                  |
| -------------------------- | --------------------------------------- | -------------------------------------------------------- |
| Available today            | Còn ít nhất một chiếc rảnh hôm nay      | Honda Lead 125: 43B1-555.66 vừa trả ([09](09-tra-xe.md)) |
| Rented out, back on (ngày) | Mọi chiếc đều đang cho thuê hay đã giữ  | Honda Vision 110: Chloe trả xe ngày mai                  |
| Rented out, back today     | Khách còn giữ xe, hẹn trả trong hôm nay |                                                          |
| Rented out                 | Mọi chiếc dùng được đều quá hẹn trả     |                                                          |
| In maintenance             | Mọi chiếc đều đang bảo dưỡng            |                                                          |

### 3. Trang một dòng xe

Bấm **Honda Lead 125**: ảnh, mô tả, **Prices** (giờ, ngày, tuần, tháng, cọc) và **Specs**.

![Trang Honda Lead 125](anh/11-04-chi-tiet-lead.webp)

Mở **Honda Vision 110**: dòng **Deposit** ghi **None**, vì tiền cọc là 0.

![Giá của Honda Vision 110, cọc None](anh/11-05-vision-khong-coc.webp)

### 4. Bảng giá

Bấm **Prices**: bảng giá mọi dòng xe, quy tắc giao xe và quy tắc trả trễ.

![Trang Prices](anh/11-06-bang-gia.webp)

### 5. Chính sách bảo mật

Ở chân trang, mở **Privacy** (hoặc gõ `/en/privacy`).

![Trang Privacy](anh/11-07-chinh-sach.webp)

### 6. Giao diện tối

Bấm biểu tượng mặt trăng ở góc trên bên phải.

![Trang chủ ở giao diện tối](anh/11-08-giao-dien-toi.webp)

### 7. Trên điện thoại, nút chat

Mở web trên điện thoại. Góc dưới bên phải có các nút chat nổi.

<img src="anh/11-09-dien-thoai.webp" width="300" alt="Trang chủ trên điện thoại, nút chat nổi">

Bấm nút **+** để thấy thêm cách liên hệ, như **Call us** (gọi số của tiệm).

<img src="anh/11-10-nut-chat.webp" width="300" alt="Các nút chat mở ra: Call us, Zalo, WhatsApp">

Thứ tự nút: WhatsApp luôn có; nút thứ hai là app theo ngôn ngữ của trang (Messenger với tiếng Anh). Tiệm chưa bật Messenger, nên Zalo thế chỗ.

### 8. Đổi ngôn ngữ

Bấm nút ngôn ngữ (**English**) ở đầu trang, hoặc các ngôn ngữ ở chân trang. Có 6 thứ tiếng: English, 한국어, Français, 简体中文, 日本語, Tiếng Việt.

<img src="anh/11-11-tieng-viet.webp" width="300" alt="Trang chủ tiếng Việt trên điện thoại"> <img src="anh/11-12-tieng-han.webp" width="300" alt="Danh sách xe tiếng Hàn trên điện thoại">

## Kết quả mong đợi

- [ ] Trang chủ có tiêu đề "Motorbike rental in Da Nang", ảnh xe, các dòng xe kèm trạng thái, "Bikes from ₫120,000 a day", "Free delivery within 2 km".
- [ ] Chân trang: địa chỉ 12 Hồ Nghinh, số +84 905 000 111, email hello@example.com; giờ mở cửa thứ Hai tới thứ Bảy 8:00 AM – 8:00 PM, Chủ nhật 8:00 AM – 12:00 PM.
- [ ] Honda Lead 125: "Available today", "From ₫150,000 a day".
- [ ] Honda Vision 110: "Rented out, back on" kèm ngày mai.
- [ ] Trang Lead: Per hour ₫30,000; Per day ₫150,000; Per week ₫900,000; Per month ₫2,500,000; Deposit ₫2,000,000; Engine 125 cc; Top speed 90 km/h; Storage 37 L.
- [ ] Trang Vision: Deposit **None** (không phải "₫0").
- [ ] Trang Prices: bảng có cả hai dòng xe; giao xe "free within 2 km… ₫15,000 per km"; trả trễ "Less than an hour late is free…".
- [ ] Bấm **WhatsApp** mở chat với số của tiệm, có sẵn câu "Hello! I'd like to rent a motorbike." Bấm **Zalo** mở Zalo của số tiệm.
- [ ] Giao diện tối không chớp trắng khi tải lại trang.
- [ ] Đổi sang 6 thứ tiếng đều có chữ đúng tiếng đó; giá hiện theo kiểu số của tiếng đó.
- [ ] Trên điện thoại, không trang nào phải kéo ngang.
- [ ] Mở `/en/bikes/khong-co-xe-nay` thì ra trang "Page not found" có link về trang chủ.
- [ ] Trong A2, bật **Đang bảo dưỡng** cho 43B1-555.66 và 43B1-678.90 (43B1-123.45 đã bảo dưỡng từ [kịch bản 08](08-gia-han-doi-xe.md)). Khoảng 1 phút sau, web ghi Lead "In maintenance". Tắt lại hai xe đó sau khi thử.
- [ ] Không có nút hay form đặt xe nào trên web.

## Thử thêm (không bắt buộc)

- Sửa giá ngày của Vision trong A2 thành 130.000: khoảng 1 phút sau, web ghi "From ₫130,000 a day". Nhớ sửa lại 120.000.
- Ở trang tiếng Trung (`/zh`), bật WeChat trong A2 và tải mã QR: bấm WeChat trên web hiện mã QR kèm WeChat ID.
