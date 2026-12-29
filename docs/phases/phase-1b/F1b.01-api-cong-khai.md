# F1b.01 API công khai cho A1 và tỷ giá

**Trạng thái:** Xong

A3 có ba route không cần đăng nhập để A1 đọc: thông tin tiệm, danh sách dòng xe, và một dòng xe theo đường dẫn. Mỗi route giới hạn 120 lượt mỗi phút mỗi địa chỉ, và cho phép cache 15 giây. A1 (kế hoạch 2) đọc lại sau tối đa 45 giây, nên thay đổi lưu trong A2 lên web trong vòng 1 phút (§6.4).

## Route

| Route                                  | Trả về                                                                                                                      |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/public/site`              | Tên tiệm, điện thoại, địa chỉ, email, giờ mở cửa, quy tắc phí giao, các app chat đang bật, mã QR WeChat, tỷ giá             |
| `GET /api/v1/public/bike-models`       | Các dòng xe đang dùng và còn ít nhất một xe đang dùng: thông số, 4 mức giá, tiền cọc, ảnh, trạng thái, từng chiếc (`units`) |
| `GET /api/v1/public/bike-models/:slug` | Một dòng xe; không có thì `404`                                                                                             |

Với mỗi chiếc đang dùng, `units` trả biển số, màu, năm sản xuất và tình trạng (từ kế hoạch 8, [F2.14](../phase-2/F2.14-du-lieu-tung-xe.md)). Các route này không bao giờ trả mã xe, số km, ngày và cách mua, hạn bảo hành, ghi chú, tên khách, hợp đồng hay ảnh riêng tư.

## Trạng thái dòng xe

Tính từ lịch của các xe trong dòng (§6.4):

- **Còn xe hôm nay** (`AVAILABLE_TODAY`): có một xe trống liền ít nhất một ngày thuê (24 giờ), bắt đầu trước 24:00 hôm nay giờ Đà Nẵng, và không còn trong tay khách.
- **Đang cho thuê** (`BACK_ON`): `availableFrom` là ngày sớm nhất có một xe trống như trên. Từ kế hoạch 9 ([quy tắc ngày 29/12/2026](../../superpowers/specs/2026-12-11-motorent-design.md)), ngày này có thể là hôm nay (khách hẹn trả lát nữa), hoặc `null` (mọi xe dùng được đều quá hẹn trả, chưa biết khi nào về).
- **Đang bảo dưỡng** (`MAINTENANCE`): mọi xe đang dùng của dòng đều đang bảo dưỡng.

Xe bị chiếm bởi hợp đồng chưa trả (tới giờ hẹn trả, trễ hạn thì chưa có ngày về; đổi xe thì mỗi xe phần của nó) và đơn giữ còn hiệu lực. Đơn đã hủy hay đã thành hợp đồng không tính.

## Đường dẫn của dòng xe

Mỗi dòng xe có một `slug` duy nhất, ví dụ `honda-lead-125`. Dòng xe có sẵn được điền từ tên (bỏ dấu, chữ thường, gạch ngang). Khi tạo dòng xe mới, A2 điền slug theo tên cho tới khi chủ tiệm tự gõ. Dòng xe đã lưu giữ nguyên slug khi đổi tên, vì đổi slug sẽ làm hỏng link cũ.

## Tỷ giá

- Giá quy đổi theo ngôn ngữ (§6.6.5): USD, EUR, KRW, JPY, CNY.
- Nguồn: ExchangeRate-API, bản mở (miễn phí, không cần key, cập nhật mỗi ngày). Điều khoản của nguồn yêu cầu web ghi "Rates by Exchange Rate API" kèm link (làm ở kế hoạch 3).
- A3 trả ngay số đang lưu. Khi số cũ hơn một ngày, A3 đọc lại nguồn ở nền, hạn 5 giây. Đọc hỏng thì giữ số cũ và chờ một giờ mới thử lại.
- Đặt bằng biến `EXCHANGE_RATES_URL` (đã có trong `env.production.example`). Để trống thì A3 không gọi ra ngoài, và web chỉ hiện giá VND.

## Checklist

- [x] contracts: `slug`, trạng thái dòng xe, schema công khai, ngôn ngữ của web, tỷ giá
- [x] api: route công khai, slug và migration điền slug, tỷ giá đọc lười
- [x] admin: ô đường dẫn trong form dòng xe
- [x] test: unit, e2e của api (trạng thái, không lộ dữ liệu riêng, 404, cache, tỷ giá hỏng), Playwright trên stack Docker
