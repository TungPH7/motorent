# @motorent/living-photo

Bộ vẽ "ảnh sống" dùng chung cho A1 và A2: từ ảnh xe và bản đồ sống của nó, vẽ lên một `<canvas>` WebGL 1 ảnh có chiều sâu (parallax theo hướng nghiêng), một vệt sáng chạy trên thân xe và bóng (hoặc quầng đỏ) dưới xe. Không phụ thuộc React, không có dependency lúc chạy.

Package là mã nguồn TypeScript, không có bước build: A1 dịch qua `transpilePackages` của Next, A2 qua Vite. Import thẳng từng file:

- `@motorent/living-photo/capability`: `canAnimate`, `readEnvironment` (nhẹ, import tĩnh được);
- `@motorent/living-photo/mount`: `mountLivingPhoto` (khoảng 7 KB gzip, nên `import()` động khi trình duyệt rảnh);
- `@motorent/living-photo/renderer`: `createLivingPhoto`, kiểu `Halo`, tên token màu.

## Dùng thế nào

1. Kiểm tra máy: `canAnimate(readEnvironment(window))`. Kết quả `false` khi khách bật giảm chuyển động, bật Save-Data, máy không có WebGL, hoặc `navigator.deviceMemory` ≤ 2. Khi đó giữ ảnh tĩnh, đừng tải module.
2. Khung ảnh: `position: relative`, kích thước đặt bằng `aspect-ratio`. Ảnh tĩnh dùng `object-fit: cover; object-position: center`. Canvas nằm trong khung với `position: absolute; inset: 0; touch-action: pan-y`.
3. Gọi `mountLivingPhoto({ frame, canvas, photoUrl, depthUrl, halo, win: window })`:
   - nhận `null` khi có bất kỳ lỗi nào (không có WebGL, ảnh không tải được, shader lỗi). Khi không có WebGL, hàm trả về trước khi tải ảnh hay gắn listener nào;
   - promise chỉ resolve sau khi khung hình đầu tiên đã vẽ xong. Lúc đó mới ẩn ảnh tĩnh (ví dụ `data-living="on"` rồi `opacity: 0`, ảnh vẫn giữ chỗ trong layout);
   - gọi `destroy()` khi gỡ component, kể cả khi component đã gỡ trước lúc promise resolve;
   - gọi `setHalo('red' | 'shadow')` khi đổi chế độ sáng/tối.
   - truyền `cutout: true` khi xe đứng trên cảnh nền của trang (đảo ở trang chủ): không bao giờ vẽ nền của ảnh, dù quầng nào;
   - truyền thêm `thinEdge: true` khi trang tự cắt ảnh tĩnh bằng bản đồ độ sâu đặt hai lần (áp phích xe): canvas cắt bằng mask × mask, nên viền xe không đổi lúc canvas thay ảnh tĩnh;
4. Nên truyền `photoUrl` là `img.currentSrc` của ảnh tĩnh. Lý do: trình duyệt đã tải sẵn, đúng các điểm ảnh đang hiển thị, kích thước gần với khung. WebGL 1 không có mipmap cho ảnh có cạnh không phải lũy thừa của 2, nên ảnh gốc quá lớn sẽ bị răng cưa khi chuyển động. Ảnh phải cùng origin hoặc có CORS.

## Màu bóng và quầng

Trang đặt hai token màu (dạng hex hoặc `rgb()`/`rgba()`). Bộ vẽ đọc chúng từ style của canvas, lúc tạo và mỗi lần `setHalo`:

| Token                         | Dùng khi                    |
| ----------------------------- | --------------------------- |
| `--color-living-photo-shadow` | `halo: 'shadow'` (nền sáng) |
| `--color-living-photo-halo`   | `halo: 'red'` (nền tối)     |

Thiếu token, hoặc token viết dạng khác (`oklch()`, `color-mix()`…), thì không vẽ hình elip. Kênh alpha của token quyết định độ đậm.

Canvas tự vẽ bóng hoặc quầng của nó. Nếu ảnh tĩnh có quầng bằng CSS, nên ẩn quầng đó khi canvas đã bật, để không bị hai lớp chồng nhau.

## Lúc chuyển từ ảnh tĩnh sang canvas

- Khung hình đầu tiên giống hệt ảnh tĩnh: cùng cách cắt `cover`, góc nhìn thẳng, chưa có hiệu ứng. Đo trong trình duyệt: lệch trung bình 0,12/255, tối đa 11/255, chỉ do cách nội suy điểm ảnh.
  - Nền sáng (`shadow`): vẽ cả nền của ảnh.
  - Nền tối (`red`): chỉ vẽ phần xe, giống ảnh tĩnh đã cắt nền bằng `mask-image`.
- Trong 0,8 giây sau đó: nền của ảnh mờ dần (ở nền sáng), vệt sáng và hình elip hiện dần.
- Đầu vào:
  - rê chuột trên khung (máy `pointer: fine`);
  - kéo ngang bằng ngón tay;
  - nghiêng máy (`deviceorientation`), có tự cân lại theo tư thế cầm máy;
  - không có thao tác nào trong 2 giây thì xe "thở" (chu kỳ 6 giây, biên độ 0,25).
  - Mọi đầu vào đi qua một lò xo giảm chấn tới hạn.
- Tiết kiệm pin:
  - dừng vẽ khi khung ra khỏi màn hình hoặc tab bị ẩn;
  - khi lò xo đã đứng yên thì không vẽ lại.
- WebGL mất context thì dựng lại khi trình duyệt trả context về.

## Bản đồ sống

PNG cùng tỷ lệ khung với ảnh (lệch tối đa 1%), cạnh dài tối đa 1024 px:

- kênh R là độ sâu: gần thì sáng;
- kênh A là vùng xe: 255 là xe, 0 là nền, mép mềm.

Ảnh và bản đồ được nạp nguyên byte: không nhân trước alpha, không chuyển hệ màu.

## Cách vẽ

`src/shaders.ts` chứa shader và mọi con số chỉnh "cảm giác".

1. **Dựng "field"** (một lần, trên GPU, cạnh dài 256 texel).
   - Thu nhỏ bản đồ có lọc, để các bậc 8-bit của độ sâu không thành sọc.
   - Từ đó dựng ba thứ:
     - độ sâu dùng để dịch chuyển: hàm Lipschitz nhỏ nhất nằm trên độ sâu × vùng xe. Phép tìm điểm parallax vì vậy là ánh xạ co: không gấp ảnh, không nhân đôi mép;
     - độ sâu làm mờ;
     - vùng xe làm mờ.
   - Tính độ dốc của độ sâu (16 bit) cho pháp tuyến. Nội suy độ dốc chứ không đạo hàm độ sâu đã nội suy, nên vệt sáng không lộ lưới texel.
2. **Mỗi khung hình:**
   - **Parallax:** dịch toạ độ ảnh theo `tilt × (độ sâu − 0,5) × STRENGTH` (0,03 bề rộng khung), một lần đoán rồi hai lần tinh chỉnh. Toạ độ luôn được kẹp trong ảnh.
   - **Vệt sáng:** Blinn-Phong, nguồn sáng theo con trỏ. Bỏ phần mà mặt phẳng nhìn thẳng cũng nhận được, nên vệt sáng chỉ nằm trên các mặt cong quay về phía sáng, chỉ trong thân xe.
   - **Elip dưới xe:** tâm và bề rộng đo từ chân xe trên vùng xe, dịch ngược chiều nghiêng.
   - **Đầu ra:** alpha nhân trước (premultiplied), ghép đúng trên cả nền trắng lẫn nền `#111113`.
3. **Độ phân giải canvas:** theo mật độ điểm ảnh của màn hình, tối đa 2×.

## Giới hạn đã biết

- Khi xoay ngang điện thoại, trục nghiêng không được đổi theo hướng màn hình.
- iOS 13 trở lên cần xin quyền mới có `deviceorientation`. Package hỏi ở lần đầu khách chạm (không kéo) vào ảnh đang sống, mỗi lượt xem trang chỉ hỏi một lần. Khách từ chối thì vẫn kéo ngang được. Luồng này mới kiểm bằng hàm giả, chưa chạy trên iPhone thật.
- Màu ở mép xe vẫn còn lẫn nền gốc của ảnh, giống hệt cách `mask-image` cắt ảnh tĩnh.

## Kiểm thử

`pnpm --filter @motorent/living-photo test`. jsdom không có WebGL, nên test chỉ phủ:

- phần toán: lò xo, nghiêng, `cover`, chân xe, đọc màu, khả năng của máy;
- đường "không có WebGL": trả `null`, không gắn listener nào.

Shader được kiểm tra bằng tay trong Chromium.
