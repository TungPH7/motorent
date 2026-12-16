# 02. Cài đặt tiệm

- **Vai:** chủ tiệm (máy tính).
- **Tính năng:** [F1a.04 Cài đặt tiệm](../phases/phase-1a/F1a.04-cai-dat-tiem.md), [F1a.12 Cuốn hợp đồng](../phases/phase-1a/F1a.12-tien-cuoi-ngay.md), [F1b.02 Kênh chat](../phases/phase-1b/F1b.02-kenh-chat-danh-gia.md).
- **Cần có trước:** [01](01-dang-nhap-tai-khoan.md).

**Mục đích.** Nhập thông tin tiệm, giờ mở cửa, phí giao xe, cơ sở, bảng phí, cuốn hợp đồng và kênh chat. Mọi thứ khác (giá, phí giao, trang web) đều lấy từ đây.

Dữ liệu: bảng "Tiệm" và "Bảng phí" trong [du-lieu-mau.md](du-lieu-mau.md).

## Các bước

### 1. Thông tin tiệm, giờ mở cửa, phí giao xe

1. Bấm **Cài đặt** (biểu tượng bánh răng, dưới cùng bên trái).
2. Ở phần **Thông tin tiệm**, điền tên tiệm, tên ngắn, số điện thoại, email, địa chỉ.

   ![Phần Thông tin tiệm đã điền](anh/02-01-thong-tin-tiem.webp)

3. Ở **Giờ mở cửa**, sửa **Giờ đóng** của **Chủ nhật** thành `12:00`. Các ngày khác để 08:00–20:00. Nút **Áp dụng cho mọi ngày** chép giờ của Thứ Hai sang mọi ngày.

   ![Giờ mở cửa, Chủ nhật đóng lúc 12:00](anh/02-02-gio-mo-cua.webp)

4. **Phí giao xe** để nguyên: miễn phí trong 2 km, 15.000 đ mỗi km. Dòng ví dụ bên dưới cho biết 3,4 km thì tính 15.000 đ.
5. Bấm **Lưu**.

   ![Phí giao xe và nút Lưu](anh/02-03-phi-giao-xe.webp)

A2 báo "Đã lưu cài đặt."

![Thông báo đã lưu cài đặt](anh/02-04-da-luu-cai-dat.webp)

### 2. Cơ sở

1. Ở đầu trang Cài đặt, bấm **Cơ sở**.
2. Điền **Tên cơ sở** `Cơ sở Sơn Trà`, **Địa chỉ** `12 Hồ Nghinh, Sơn Trà, Đà Nẵng`, bấm **Thêm cơ sở**.

![Form thêm cơ sở](anh/02-05-them-co-so.webp)

![Danh sách có Cơ sở Sơn Trà](anh/02-06-da-them-co-so.webp)

Mỗi xe thuộc một cơ sở, và quãng đường giao xe tính từ cơ sở. Khi tiệm chỉ có một cơ sở, A2 ẩn ô chọn cơ sở ở các form khác.

### 3. Bảng phí

1. Quay về **Cài đặt**, bấm **Bảng phí**.
2. Thêm lần lượt ba khoản: điền **Tên khoản phí** và **Số tiền**, bấm **Thêm khoản phí**.
   - Mất mũ bảo hiểm: 100.000
   - Mất áo mưa: 50.000
   - Vỡ gương chiếu hậu: 150.000

![Bảng phí có ba khoản](anh/02-07-bang-phi.webp)

### 4. Cuốn hợp đồng

1. Quay về **Cài đặt**, bấm **Cuốn hợp đồng**.
2. Điền **Chữ đầu** `T`, **Số đầu** `1`, **Số cuối** `50`, bấm **Thêm cuốn**.

![Cuốn T, số 1 tới 50](anh/02-08-cuon-hop-dong.webp)

Từ giờ, nếu đã dùng số T4 mà chưa nhập T3, trang **Hôm nay** báo "Cuốn T còn thiếu số 3" ([kịch bản 07](07-hom-nay-tien-cuoi-ngay.md)).

### 5. Kênh chat và đánh giá

1. Quay về **Cài đặt**, bấm **Kênh chat và đánh giá**.
2. Bật **WhatsApp**, điền số. Bật **Zalo**, điền số. Muốn bấm thử nút chat trên web thì dùng số thật của bạn.
3. Điền **Link đánh giá Google**: `https://g.page/r/example-shop/review`.
4. Bấm **Lưu**.

![Kênh chat: WhatsApp và Zalo bật, link đánh giá Google](anh/02-09-kenh-chat.webp)

Web luôn hiện WhatsApp, cộng thêm một app theo ngôn ngữ của trang: Messenger (Anh, Pháp), KakaoTalk (Hàn), LINE (Nhật), WeChat (Trung), Zalo (Việt). App nào chưa bật thì không hiện.

## Kết quả mong đợi

- [ ] Lưu cài đặt báo "Đã lưu cài đặt."; tải lại trang (F5) vẫn thấy đúng các giá trị vừa nhập.
- [ ] Dòng ví dụ phí giao đổi theo số bạn nhập (thử sửa "Tiền mỗi km" thành 20.000 rồi xem ví dụ, xong sửa lại 15.000 và **Lưu**).
- [ ] Danh sách cơ sở có "Cơ sở Sơn Trà".
- [ ] Bảng phí có đủ ba khoản với đúng số tiền.
- [ ] Có cuốn T, số 1 tới 50.
- [ ] Lưu kênh chat báo "Đã lưu kênh chat."
- [ ] Nhập số WhatsApp sai dạng (ví dụ `abc`) thì A2 báo lỗi ngay dưới ô, không cho lưu.
- [ ] Khoảng một phút sau khi lưu, trang web A1 hiện tên, địa chỉ, giờ mở cửa và nút chat mới ([kịch bản 11](11-trang-web-a1.md)).
