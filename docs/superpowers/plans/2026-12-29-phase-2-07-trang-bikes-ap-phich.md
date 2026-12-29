# Phase 2, plan 7: trang Bikes thành các tấm áp phích

> Thực hiện bằng superpowers:executing-plans, từng task một, TDD.

**Mục tiêu:** trang `/bikes` giống bản vẽ đã duyệt ngày 29/12 (canvas "Motorent", trang "Trang Bikes · Hướng B hoàn thiện"): mỗi mẫu xe là một tấm áp phích màu riêng, xe đang thuê nhìn là biết.

**Cách làm:** server dựng sẵn dữ liệu chữ của từng áp phích (`posterViews`); một component client nhỏ giữ áp phích nào đang mở. Một DOM duy nhất: dưới 80rem là các thẻ bằng nhau, từ 80rem là hàng áp phích đặt sát nhau, CSS quyết định.

## Ràng buộc chung

- Không nới ngưỡng Lighthouse, không hạ ngưỡng test.
- Đủ 6 ngôn ngữ, không viết cứng chuỗi, màu hay cỡ. Token của trang nằm trong `poster-tokens.module.css`, không vào `tokens.css` (file đó nằm trong CSS chặn vẽ của mọi trang).
- Chữ đạt tương phản 4,5:1 trên cả nền lẫn chữ khổng lồ, sáng và tối, kể cả màu phai.
- Không bịa số liệu: thông số nào chưa có thì bỏ.

## Quyết định

| Việc                      | Quyết định                                                                                                   | Vì sao                                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Màu của xe                | Theo thứ tự xe trong api, lặp 3 màu; trùng màu với áp phích ngay trước thì lấy màu kế tiếp                   | Xe giữ màu khi bị đẩy xuống sau vì đang thuê                                                                              |
| Xe nằm đâu trong ảnh      | Server đọc bản đồ chiều sâu bằng `sharp`, lấy khung của xe, nhớ mãi (khóa ảnh không đổi nội dung)            | Ba ảnh có lề khác nhau; không đo thì xe lệch so với bản vẽ                                                                |
| Tách nền                  | Bản đồ chiều sâu làm mask CSS ngay trong HTML khi server đọc được nó; không thì hiện cả ảnh, trộn `multiply` | Xe hiện đúng từ lần vẽ đầu. Không kiểm lại mask bằng script: tải lại cùng địa chỉ làm WebKit bỏ bản đang dùng, xe bị chớp |
| Từ 48rem tới dưới 80rem   | Dùng thẻ của điện thoại, 2–3 cột                                                                             | Áp phích rộng cần ít nhất 780 px                                                                                          |
| Nhiều hơn 3 xe            | Chia đều vào các hàng, mỗi hàng tối đa 3                                                                     | 4 xe thành 2 + 2, không thành 3 + 1                                                                                       |
| Xe số "không cần bóp côn" | Chỉ ghi khi động cơ từ 125 cc trở xuống                                                                      | Xe số lớn hơn ở Việt Nam thường có côn tay                                                                                |

## Các task

1. **Logic thuần** (`lib/bikes/*`, `lib/photos/bike-frame.ts`): tên ngắn, màu, thứ tự và chia hàng, thông số, khung xe trong ảnh. Test trước.
2. **Dữ liệu áp phích và chữ 6 ngôn ngữ** (`poster-views.ts`, `messages/*.json`).
3. **Component và CSS**: áp phích, tờ lịch, bảng treo, chữ khổng lồ, hàng áp phích, trạng thái rỗng. Bỏ `ModelGrid`, `ModelCard`.
4. **Kiểm**: lint, typecheck, vitest, build, `check:stylesheets`; so từng khung với bản vẽ ở 1440 và 390, sáng và tối, cả xe đang thuê và bảo dưỡng; e2e.
5. **Tài liệu, PR, merge, deploy, so bản live với bản vẽ.**
