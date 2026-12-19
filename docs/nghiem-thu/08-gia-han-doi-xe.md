# 08. Gia hạn và đổi xe

- **Vai:** chủ tiệm (máy tính); nhân viên làm được y hệt trên điện thoại.
- **Tính năng:** [F1a.09 Phụ lục: gia hạn và đổi xe](../phases/phase-1a/F1a.09-phu-luc.md).
- **Cần có trước:** [06](06-hop-dong-anh.md), phần A (hợp đồng T001 của Anna).

**Mục đích.** Anna đang ở Hội An, nhắn xin thuê thêm 2 ngày và chuyển khoản tiền thêm. Hôm sau xe của Anna chết máy, tiệm đổi xe khác. Cả hai việc là **phụ lục** gắn vào hợp đồng gốc. Hợp đồng gốc không bị sửa, và không tạo hợp đồng mới.

## Các bước

### 1. Mở hợp đồng của Anna

Bấm **Hợp đồng**, bấm thẻ **Anna Weber**. Đầu trang có các nút **Gia hạn**, **Đổi xe**, **Trả xe**.

![Trang hợp đồng T001, ba nút Gia hạn, Đổi xe, Trả xe](anh/08-01-trang-hop-dong.webp)

### 2. Gia hạn thêm 2 ngày

1. Bấm **Gia hạn**. Trang ghi "Giờ trả hiện tại: …".
2. **Giờ trả mới**: giờ trả hiện tại cộng 2 ngày, cùng giờ.
3. A2 hiện "Giá niêm yết thêm: 300.000 đ" và điền sẵn **Tiền thêm trên giấy** và **Thu ngay** 300.000 đ. **Hình thức**: Chuyển khoản. Khách không cần về tiệm: **Thu ngay** là số tiền khách trả lúc gia hạn, chưa trả thì để 0.
4. Bấm **Lưu phụ lục gia hạn**.

![Gia hạn: giờ trả mới, giá niêm yết thêm 300.000 đ](anh/08-02-gia-han.webp)

**Vì sao 300.000 đ:** tổng thời gian mới là 5 ngày, vẫn dưới 7 ngày nên tính giá ngày: 5 × 150.000 = 750.000 đ. Trừ giá niêm yết cũ 450.000 đ, còn 300.000 đ. Nếu tổng mới vượt mốc 7 ngày, giá mỗi ngày tính lại theo giá tuần, nên tiền thêm có thể ít hơn số ngày thêm nhân giá ngày.

3. Về trang hợp đồng, phần **Phụ lục** có dòng gia hạn. Ở **Ảnh tin nhắn gia hạn**, chụp màn hình tin nhắn Anna xin gia hạn và tải lên.

![Phụ lục gia hạn trên trang hợp đồng, kèm ảnh tin nhắn](anh/08-03-da-gia-han.webp)

### 3. Đổi xe

1. Bấm **Đổi xe**.
2. **Xe mới**: `43B1-678.90`. **Giờ đổi**: để bây giờ.
3. **Xe nhận về (43B1-123.45)**: **Số km xe cũ** `1260`, mức xăng ½.
4. **Xe giao mới**: A2 điền sẵn km hiện tại 3.500 và mức xăng đầy.
5. **Lý do đổi xe**: `Xe chết máy giữa đường`.
6. Công tắc **Đưa xe cũ vào bảo dưỡng** bật sẵn: để nguyên.
7. Bấm **Lưu phụ lục đổi xe**.

![Form đổi xe: xe mới, km xe cũ, lý do, đưa xe cũ vào bảo dưỡng](anh/08-04-doi-xe.webp)

8. Trên trang hợp đồng, chụp 5 ảnh cho **Ảnh xe nhận về** (4 góc và đồng hồ km của xe cũ) và 5 ảnh cho **Ảnh xe giao mới**.

![Ảnh xe nhận về và ảnh xe giao mới](anh/08-05-anh-doi-xe.webp)

### 4. Xem lịch

Bấm **Lịch xe**. Hợp đồng của Anna giờ là hai thanh: trên làn 43B1-123.45 tới lúc đổi xe, và trên làn 43B1-678.90 từ lúc đổi tới giờ trả mới.

![Lịch xe sau khi đổi: hai thanh của Anna trên hai xe](anh/08-06-lich-sau-doi-xe.webp)

## Kết quả mong đợi

Gia hạn:

- [ ] Giá niêm yết thêm **300.000 đ**.
- [ ] Phụ lục ghi "Gia hạn: (giờ trả cũ) → (giờ trả mới)" và "Tiền thêm: niêm yết 300.000 đ, trên giấy 300.000 đ".
- [ ] Phần **Đã thu** có thêm "Tiền thuê · Chuyển khoản 300.000 đ".
- [ ] Sửa **Tiền thêm trên giấy** khác 300.000 thì A2 bắt ghi lý do (như giảm giá lúc lập hợp đồng).
- [ ] Gia hạn vào khoảng giờ xe đã có đơn giữ hay hợp đồng khác thì A2 cảnh báo trùng lịch, có nút **Vẫn gia hạn**.
- [ ] Giờ trả mới sớm hơn giờ trả hiện tại thì A2 không cho lưu.

Đổi xe:

- [ ] Gõ **Số km xe cũ** nhỏ hơn lúc giao (1.200) thì A2 báo lỗi.
- [ ] Sau khi lưu, đầu trang hợp đồng ghi xe mới 43B1-678.90.
- [ ] Ở **Xe**, chiếc 43B1-123.45 có nhãn **Đang bảo dưỡng**.
- [ ] Lịch xe có hai thanh của Anna như ảnh trên.
- [ ] Tiền của hợp đồng không đổi.
- [ ] Hợp đồng đã trả xe thì không gia hạn hay đổi xe được nữa.

## Thử thêm (không bắt buộc)

- **Khách trả sau:** làm sau khi xong mọi kịch bản, vì việc này đổi giờ trả và tiền còn thiếu của hợp đồng. Gia hạn một hợp đồng đang thuê, để **Thu ngay** = 0, rồi lưu.
  - [ ] A2 lưu được phụ lục, phần **Đã thu** không có thêm dòng nào.
  - [ ] Thẻ Tiền hiện "Đến hạn chưa thu: …" bằng tiền thêm của phụ lục. Lúc trả xe, A2 tính cả khoản này vào tiền khách phải trả.
