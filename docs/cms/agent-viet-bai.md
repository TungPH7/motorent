# Viết bài bằng agent `cms-writer`

Agent `cms-writer` là một subagent của Claude Code (`.claude/agents/cms-writer.md`). Agent viết bản nháp cẩm nang đủ 6 thứ tiếng (vi, en, ko, zh, ja, fr), kèm bản dịch ngược sang tiếng Việt cho các bản tiếng Hàn, Trung, Nhật và Pháp.

- Agent lưu bài qua api bằng một tài khoản **Người viết**, với token riêng do bạn cấp. Agent chỉ lưu bản nháp, không đăng được: bạn đọc rồi đăng trong A2.
- Agent theo bảng thuật ngữ và từ khóa SEO trong [`bang-thuat-ngu.md`](bang-thuat-ngu.md). Về bằng lái, luật, giá và giấy tờ, agent chỉ nói những gì có ở mục "Điều được nói" của file đó.
- Agent không bao giờ gõ tay giá, phí giao, tiền cọc hay giờ mở cửa. Agent chèn các con số đó từ A2, nên bạn đổi giá thì bài ở cả 6 thứ tiếng đổi theo.

## 1. Tạo tài khoản Người viết trong A2

1. Đăng nhập A2 bằng tài khoản chủ tiệm, mở **Người dùng**, bấm **Thêm tài khoản**.
2. Điền:
   - **Tên đăng nhập** và **Tên hiển thị**, ví dụ `agent-viet-bai` và "Agent viết bài";
   - **Vai trò:** **Người viết**;
   - **Mật khẩu:** một mật khẩu dài, cất vào trình quản lý mật khẩu. Agent không dùng mật khẩu này, chỉ dùng token.
3. Lưu.

Người viết chỉ làm được bản nháp: không đăng bài, không thấy dữ liệu khách hay tiền.

## 2. Tạo token ở trang của tài khoản đó

1. Trong **Người dùng**, mở tài khoản Người viết vừa tạo. Trang có khung **Token cho agent viết bài**.
2. Bấm **Tạo token**, đặt tên để sau này nhận ra, ví dụ "Agent trên laptop".
3. Token chỉ hiện **một lần**. Bấm **Chép**, rồi dán ngay vào trình quản lý mật khẩu.

Ghi nhớ:

- Ai có token thì viết được bản nháp dưới tên Người viết này.
- Mỗi tài khoản có tối đa 5 token chưa thu hồi.
- Khóa tài khoản, đổi vai trò khỏi Người viết, hay đặt lại mật khẩu đều thu hồi mọi token của tài khoản đó.

## 3. Chuẩn bị máy và đặt hai biến môi trường

### Chuẩn bị máy

Công cụ của agent là một chương trình Node trong repo, dùng chung gói `packages/contracts` đã build. Máy chưa chuẩn bị thì lệnh đầu tiên báo `ERR_MODULE_NOT_FOUND` hay `does not provide an export named …`.

1. Cài Node 24 trở lên và pnpm 11 (qua Corepack: `corepack enable`). Phiên bản đúng ghi ở `package.json` (`engines`, `packageManager`).
2. Clone repo, hoặc `git pull` nếu đã có.
3. Ở thư mục gốc repo chạy `pnpm install`, rồi `pnpm contracts:build`.
4. **Sau mỗi lần `git pull`**, chạy lại cả hai lệnh. Bản build cũ làm công cụ báo lỗi module dù code đúng.

### Đặt hai biến môi trường

| Biến                 | Giá trị                                                                          |
| -------------------- | -------------------------------------------------------------------------------- |
| `MOTORENT_API_URL`   | địa chỉ gốc của api, không kèm `/api/v1`, ví dụ `https://motorent-api.t2g.io.vn` |
| `MOTORENT_API_TOKEN` | token vừa tạo ở bước 2                                                           |

**Địa chỉ api phải là `https://`.** Công cụ từ chối `http://` thường, trừ khi api chạy trên chính máy này (`localhost`, `127.0.0.1` hay `[::1]`, ví dụ `http://localhost:3000`).

**Token là bí mật:**

- không ghi vào file nào trong repo, kể cả `.env`, và không commit;
- không dán vào chat với Claude;
- không gõ thẳng trong một lệnh, vì lịch sử lệnh lưu lại;
- **không đặt thành biến môi trường của tài khoản Windows hay trong file cấu hình shell** (`~/.bashrc`, `$PROFILE`…): khi đó mọi chương trình và mọi phiên Claude Code đều thấy token.

Chỉ đặt hai biến trong **cửa sổ terminal bạn dùng để mở Claude Code khi cần viết bài**, rồi mở Claude Code ngay trong cửa sổ đó. Đóng cửa sổ là hai biến mất.

Git Bash:

```sh
export MOTORENT_API_URL=https://motorent-api.t2g.io.vn
read -rs MOTORENT_API_TOKEN && export MOTORENT_API_TOKEN   # dán token, bấm Enter; màn hình không hiện token
cd <thư mục gốc của repo>
claude
```

PowerShell:

```powershell
$env:MOTORENT_API_URL = 'https://motorent-api.t2g.io.vn'
$env:MOTORENT_API_TOKEN = [System.Net.NetworkCredential]::new('', (Read-Host 'Dán token' -AsSecureString)).Password   # dán token, bấm Enter; token không hiện lên màn hình
cd <thư mục gốc của repo>
claude
```

Nếu token từng bị in ra màn hình, dán vào chat hay vào một file, vào A2 thu hồi token đó (mục 2) rồi tạo token mới.

Kiểm tra: mở Claude Code ở thư mục gốc của repo và nhờ Claude chạy `pnpm --silent --filter @motorent/cms-writer cms whoami`. Kết quả đúng có tên hiển thị, tên đăng nhập và vai trò `WRITER`.

**Lưu ý:** nếu tên miền của api còn bật basic auth (xem `infra/caddy/motorent.caddy.example`), công cụ không đi qua được, vì basic auth và token cùng dùng header `Authorization`. Cách bỏ basic auth của api: [`docs/runbook/truoc-khi-dung-that.md`](../runbook/truoc-khi-dung-that.md), mục 5 "Bỏ basic auth của A2 và A3" (thiết kế §6.2). Trước đó chỉ dùng agent với api chạy trên máy bạn. Khi gặp lỗi này, agent báo `401` kèm mã `UNKNOWN`; còn `401` kèm một mã khác nghĩa là token sai hoặc đã bị thu hồi.

## 4. Gọi agent `cms-writer` với chủ đề bài

Mở Claude Code ở thư mục gốc của repo rồi viết, ví dụ:

> Dùng agent cms-writer viết cẩm nang về đi đèo Hải Vân bằng xe máy. Nhấn mạnh trời mưa và chỗ dừng chụp ảnh. Video: https://www.youtube.com/watch?v=…

Nên nói rõ:

- đề tài, người đọc, những ý bạn muốn có;
- bài thuộc chủ đề nào trong bốn chủ đề của web, nếu bạn đã biết (mục 5, bước 4);
- trải nghiệm của chính tiệm, nếu có;
- link YouTube muốn chèn. Agent không tự tìm video;
- muốn sửa bài có sẵn thì đưa id bài, hoặc tên bài.

Agent làm theo thứ tự:

1. đọc bảng thuật ngữ;
2. kiểm token, lấy danh sách con số của tiệm;
3. viết bản tiếng Việt, tạo bài;
4. lần lượt viết và lưu bản `en`, `ko`, `zh`, `ja`, `fr`, kèm bản dịch ngược cho `ko`, `zh`, `ja`, `fr`.

Agent để file nháp trong `tmp/cms-writer/`; git bỏ qua thư mục này.

Cuối cùng agent báo:

- id bài và các thứ tiếng đã lưu;
- chủ đề agent đề nghị cho bài, để bạn chọn trong A2;
- những chỗ bạn cần kiểm: đề tài agent bỏ qua vì chưa chốt, điều agent không chắc, bản đồ và tọa độ, link, ảnh, từ còn thiếu trong bảng thuật ngữ.

## 5. Đọc bản nháp và bản dịch ngược trong A2, rồi đăng

1. Mở **Nội dung**, mục **Cẩm nang**, chọn bài theo tên hay theo id agent báo.
2. Đọc từng tab:
   - **Tiếng Việt** là bản gốc. Kiểm từng điều agent nói về giá, giao xe, giấy tờ.
   - Ở tab **Hàn, Trung, Nhật, Pháp**, mở **Bản dịch ngược sang tiếng Việt** để kiểm nghĩa. Nếu A2 báo bản dịch ngược viết cho một lần lưu cũ, thì chính tab đó đã được sửa sau khi viết bản dịch ngược: nhờ agent viết lại bản dịch ngược, hoặc đọc kỹ tab đó trước khi đăng.
3. Kiểm những chỗ agent nêu trong báo cáo. Bản đồ và ảnh xem rõ nhất trong **Xem thử**.
4. Ở khối **Chủ đề và tác giả** phía trên các tab, chọn chủ đề, nhập tên thật của người viết rồi bấm **Lưu**. Agent không làm được bước này, và cẩm nang chưa có chủ đề thì A2 không cho đăng. Bài đang có trên web thì thay đổi hiện ngay, không cần đăng lại.

   | Chủ đề              | Dành cho bài về                                                    |
   | ------------------- | ------------------------------------------------------------------ |
   | Cung đường          | một chuyến đi: đường, chỗ dừng, thời điểm nên đi                   |
   | Luật và giấy tờ     | bằng lái, giấy tờ, luật giao thông                                 |
   | Kinh nghiệm thuê xe | chọn xe, nhận và trả xe, chạy xe trong thành phố, chạy xe trời mưa |
   | Ăn chơi Đà Nẵng     | ăn uống, đi chơi buổi tối                                          |

   Tên tác giả bỏ trống được, khi đó web ghi tên tiệm. Đừng ghi tên người không viết bài.

5. Bấm **Đăng** ở từng tab đã đạt. Thứ tiếng chưa đăng thì không có trên web.

Khi bạn sửa tab tiếng Việt, các tab khác hiện nhãn "Bản tiếng Việt đã thay đổi". Nhờ agent cập nhật các bản dịch, hoặc tắt nhãn nếu bạn chỉ sửa lỗi chính tả.

Bảng thuật ngữ và từ khóa SEO vẫn là bản nháp. Cho tới khi người bản ngữ duyệt, nên nhờ người biết thứ tiếng đó đọc các bài quan trọng trước khi đăng.

### Web lấy gì từ bài

- **Ảnh đầu tiên** của bài là ảnh bìa: ảnh lên đầu trang, và không hiện lại trong bài.
- **Tiêu đề cấp 2** vào mục lục của bài.
- **Danh sách đánh số** thành con đường có cột cây số. Chữ in đậm ở đầu mỗi mục là tên chặng, ví dụ "**Nam Ô.** Đổ xăng ở đây trước khi lên đèo."

### Trang Hỏi đáp

Nhờ agent sửa trang Hỏi đáp thì đưa id của trang đó (mục **Nội dung** trong A2). Trang chia nhóm bằng tiêu đề:

- **Tiêu đề cấp 2** là tên nhóm, ví dụ "Trước khi thuê", khi bên dưới có tiêu đề cấp 3.
- **Tiêu đề cấp 3** là câu hỏi. Câu trả lời viết ngay bên dưới, câu quan trọng nhất ở đoạn đầu.
- Tiêu đề cấp 2 **không có** tiêu đề cấp 3 bên dưới vẫn là một câu hỏi, nên bài không chia nhóm vẫn dùng được.
- Chữ trước tiêu đề đầu tiên là lời dẫn của trang.
- Trang chủ hiện 5 câu đầu, trang của một chủ đề cẩm nang hiện 2 câu đầu: đặt câu khách hay hỏi lên trước.
- Trang có hơn 10 câu thì web gập mọi câu trừ câu đầu, khách bấm để mở. Đổi chữ của một câu hỏi thì địa chỉ dẫn thẳng tới câu đó cũng đổi.

## 6. Thu hồi token khi không dùng nữa

1. Trong **Người dùng**, mở tài khoản Người viết, tìm token trong khung **Token cho agent viết bài**.
2. Bấm **Thu hồi**. Agent dùng token đó bị từ chối ngay.
3. Xóa hai biến môi trường trên máy (cùng chỗ đã thêm ở bước 3).

Thu hồi ngay khi:

- token lộ ra ngoài: dán nhầm vào chat, lọt vào file hay ảnh chụp màn hình;
- máy chạy agent bị mất;
- bạn không dùng agent nữa.

Mỗi token trong khung có dòng "Dùng lần cuối", để bạn biết token nào còn được dùng.

## Khi tiệm chốt thêm điều gì

Agent chỉ nói những gì có trong mục "Điều được nói" của [`bang-thuat-ngu.md`](bang-thuat-ngu.md). Ví dụ câu chữ về mũ bảo hiểm và áo mưa kèm xe hiện còn ở mục "Chưa chốt — hỏi chủ tiệm". Khi bạn chốt:

1. chép câu đã chốt vào mục "Điều được nói", kèm nguồn. Về luật và giấy tờ, nguồn là link tới văn bản chính thức (cổng của chính phủ, Liên Hợp Quốc, đại sứ quán): bài viết phải liệt kê các link đó ở mục "Nguồn" cuối bài;
2. xóa dòng đó khỏi mục "Chưa chốt — hỏi chủ tiệm".

Người bản ngữ duyệt bảng thuật ngữ thì sửa thẳng trong file đó. Agent không tự sửa file này.
