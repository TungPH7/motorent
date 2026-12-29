# @motorent/brand

Mọi tài sản thương hiệu (font, logo) chỉ nằm ở đây. App import từ `@motorent/brand/fonts/*` và `@motorent/brand/logo/*`, không chép file sang app.

## Font

Google Sans Flex, giấy phép SIL OFL 1.1 (`fonts/OFL.txt`), tự host:

- ghim `ROND=100` (bo tròn), giữ `wght` 400–900, các trục khác ở giá trị mặc định;
- hai subset WOFF2 theo `unicode-range` của Google Fonts: `latin` và `vietnamese`;
- `fonts/google-sans-flex.css` khai báo hai `@font-face` cùng tên `'Google Sans Flex'`;
- `fonts/google-sans-flex-sign-digits.woff2` và `fonts/google-sans-flex-sign-capitals.woff2`: hai bản cắt nhỏ cho biển giá ở trang Prices (font chung không có trục `wdth`): chữ số 0–9 và dấu chấm, `wght=800`, `wdth` 62–80; chữ hoa Latin không dấu, `wght=900`, `wdth=125`. Khai báo ở `apps/web/src/features/prices/components/price-page/price-tokens.module.css`, chỉ trang đó tải;
- `fonts/google-sans-flex-og.ttf`: bản tĩnh `wght=800`, gộp hai subset, cho ảnh Open Graph của A1 (`next/og` không đọc được WOFF2).

Tên "Google Sans Flex" là thương hiệu của Google LLC; chỉ dùng làm tên font, không dùng trong tên sản phẩm.

### Dựng lại

1. Tải bản variable TTF từ [google/fonts](https://github.com/google/fonts/tree/main/ofl/googlesansflex).
2. Chép file vào `packages/brand/` (đừng commit file TTF), rồi chạy ở root repo:

   ```bash
   docker run --rm -v "$PWD/packages/brand:/w" -w /w python:3.13-slim \
     sh -c "pip install -q fonttools brotli && python scripts/build-fonts.py <file.ttf>"
   ```

   Trên Git Bash của Windows, thêm `MSYS_NO_PATHCONV=1` trước `docker`.

3. Chạy lại lệnh trên với `--og` trước tên file (`python scripts/build-fonts.py --og <file.ttf>`) để dựng `fonts/google-sans-flex-og.ttf`.
4. Tương tự với `--sign` để dựng hai file `fonts/google-sans-flex-sign-*.woff2`.

## Logo

`logo/logo-mark.svg`: ô vuông bo góc màu `#E11D2E`, chữ "R" trắng, 64×64 (§6.9 của tài liệu thiết kế). Là logo tạm cho tới khi có tên và logo chính thức (điều kiện của Phase 1b).
