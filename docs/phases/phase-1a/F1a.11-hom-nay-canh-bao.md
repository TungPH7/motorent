# F1a.11 Hôm nay và cảnh báo

**Trạng thái:** Xong

Trang đầu của A2 là "Hôm nay". Nó cho thấy:

- **Xe sắp giao:** đơn giữ tới giờ nhận, từ quá giờ nhận tới hết ngày mai. Nhóm theo: quá giờ nhận, hôm nay, ngày mai.
- **Xe sắp trả:** hợp đồng đang thuê tới giờ trả, từ trả trễ tới hết ngày mai. Mỗi dòng có nút "Trả xe".
- **Rủi ro (chỉ chủ tiệm):** số xe đang cho thuê, và số hợp đồng có người lái không đủ bằng.

"Hôm nay" và "ngày mai" tính theo giờ Đà Nẵng. Trang tự tải lại mỗi 5 phút.

## Cảnh báo

Thẻ "Cần xử lý" đọc thẳng từ dữ liệu mỗi lần mở. Không có job chạy nền, không lưu gì thêm.

| Cảnh báo               | Ai thấy                                          | Khi nào                                                                                                  |
| ---------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Thiếu ảnh              | Cả hai vai trò                                   | Ảnh bắt buộc của lần giao, đổi xe hay trả xe còn thiếu sau 2 giờ. Hợp đồng đã trả chỉ xét trong 30 ngày. |
| Km không khớp          | Chủ tiệm                                         | Km ghi lúc giao hay lúc đổi xe khác km A2 đang giữ của xe. Chủ tiệm bấm "Đã xem" kèm ghi chú.            |
| Thiếu số hợp đồng giấy | Chủ tiệm                                         | Trong một cuốn, có số nhỏ hơn số lớn nhất đã dùng mà chưa dùng và chưa hủy. Hiện tối đa 20 số.           |
| Chưa chốt tiền         | Chủ tiệm thấy mọi người; nhân viên thấy của mình | Có tiền mặt từ trước hôm nay mà chưa lần chốt nào lấy.                                                   |
| Chờ xác nhận           | Chủ tiệm                                         | Một lần chốt chưa được xác nhận; có số lệch nếu đếm khác dự kiến.                                        |
| Sao lưu                | Chủ tiệm                                         | Chưa có bản sao lưu nào, hoặc bản gần nhất đã quá 26 giờ.                                                |

Km A2 giữ lúc giao được lưu cùng hợp đồng (`priorOdometerKm`), và lúc đổi xe được lưu cùng phụ lục (`toPriorOdometerKm`). Hợp đồng lập trước kế hoạch 6 không có số này nên không được so.

Script sao lưu ghi mỗi lần chạy xong vào bảng `backup_runs`. Nếu bảng chưa có (lần deploy thêm bảng), script bỏ qua bước ghi.

## Màn hình

| Mã           | Màn hình | Đường dẫn |
| ------------ | -------- | --------- |
| `ADM-HOME01` | Hôm nay  | `/`       |

Danh sách hợp đồng có thêm:

- tab "Tất cả";
- bộ lọc theo khách hoặc số hợp đồng, nhân viên lập, xe, khoảng ngày;
- nhãn "Thiếu ảnh" cho hợp đồng đã trả còn thiếu ảnh;
- dòng báo khi kết quả bị cắt ở 200 hợp đồng.

## Checklist

- [x] contracts: giờ của tiệm (`shopDateOf`, `addCalendarDays`), các loại cảnh báo, `todayResponseSchema`, bộ lọc danh sách hợp đồng.
- [x] api: `GET /today`, `GET /alerts`, `POST /alerts/acknowledgements`, bộ lọc `GET /contracts`, cột `prior_odometer_km`, bảng `alert_acknowledgements`, `backup_runs`; nhật ký `ALERT_ACKNOWLEDGED`.
- [x] infra: `backup-db.sh` ghi `backup_runs` sau khi tải lên S3; sổ tay sao lưu có mục "Theo dõi".
- [x] admin: trang Hôm nay, thẻ "Cần xử lý" và hộp thoại "Đã xem", bộ lọc danh sách hợp đồng.
- [x] test: e2e của api cho từng loại cảnh báo và quyền xem; test MSW cho Hôm nay, thẻ cảnh báo, bộ lọc; Playwright: km không khớp hiện cho chủ tiệm, bấm "Đã xem" thì mất.
