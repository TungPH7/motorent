Hãy giúp tôi xây dựng website về cho thuê xe máy, xe tay ga, xe điện, đối tượng khách hàng là khách du lịch nước ngoài. Phạm vi hoạt động tại Đà Nẵng.

> **CRITICAL PRIORITY:** Mobile-first UI/UX & SEO. Luôn đặt trải nghiệm người dùng trên mobile và khả năng tối ưu hóa SEO lên hàng đầu trong mọi quyết định về thiết kế, kiến trúc và triển khai code. Đảm bảo responsive hoàn hảo, tốc độ tải nhanh.

## Cách làm việc

Cùng brainstorm trước về những mục sau trước khi xây dựng.

Hãy phỏng vấn tôi về các mục dưới, mục nào tôi đã có idea thì sẽ trả lời, mục nào chưa có idea thì sẽ bảo bạn research, nghiên cứu để chọn giải pháp, xử lý phù hợp.

## Các mục brainstorm

- **UI/UX:**
  - font chữ website (hiển thị tốt trên các ngôn ngữ bên dưới), kiểu cạnh bo tròn nhẹ
- **các Features của website:**
  - Nghiên cứu nghành cho thuê xe máy, xe tay ga, xe điện, website của các đối thủ đầu ngành ở Huế, Đà Nẵng, miền Trung, Việt Nam để làm chuẩn nghành, đầy đủ tính năng cốt lõi, hữu ích.
  - Truy cập các website của các đối thủ đứng đầu ở Đà Nẵng, Miền Trung (bạn cần tool gì? MCP gì thì bảo tôi để cài đặt trước)
  - mong đợi website Có đầy đủ trang, tính năng của nghành.
  - Google Analytics
  - Gooogle Ads
  - Tiếp cận với nhiều khách hàng nhất có thể
  - SEO trên Chrome, Safari, Edge, Firefox
  - Đa ngôn ngữ: Tiếng Anh, Tiếng Hàn, Tiếng Pháp, Tiếng Trung Quốc, Tiếng Nhật, Tiếng Việt. Sẽ mở rộng thêm ngôn ngữ trong tương lai
- Thảo luận về Tech stack của website này.

## Các phần của website

web gồm:

### A1: User-facing website (landing page).

Mong đợi:

- Nghiên cứu để chọn Giao diện, UI/UX, phù hợp với dịch vụ cho thuê xe máy, xe tay ga, xe điện, đẹp mắt, khác biệt. (Tham khảo D:\Document\1Khoahoc\4LapTrinh\AI-for-coding\my-pro\motobike-rental-v1-sp\misc\inspiration-designs)
- Giao diện trang chủ cần có các tính năng sau:
  - Mobile-first, Responsive Design
  - 3D Product Scene with Realistic Lighting System
  - 3D Scroll Animation
  - ScrollTrigger Effects, animations
  - Smooth animations
  - Masking effects
  - Amazing parallax effect
  - Scroll Storytelling, Interactive website
- Tham khảo giao diện của các website qua các link và source code (chạy website ở local và dùng skill web-design-system-extractor để học và làm đúng chính xác styles, animation):
  - `D:\Document\1Khoahoc\4LapTrinh\AI-for-coding\my-pro\iphone`
  - `D:\Document\1Khoahoc\4LapTrinh\AI-for-coding\my-pro\gsap_macbook_landing`
- Công nghệ: Next.js, GSAP, Three.js, WebGL, style library (đề xuất giúp)
- SEO: làm chuẩn SEO, đạt điểm đạt tối thiểu ở các tiêu chí, audits trong hình (D:\Document\1Khoahoc\4LapTrinh\AI-for-coding\my-pro\motobike-rental-v1-sp\misc\ac)
- Performance: làm chuẩn best practice, đạt điểm đạt tối thiểu ở các tiêu chí, audits trong hình (D:\Document\1Khoahoc\4LapTrinh\AI-for-coding\my-pro\motobike-rental-v1-sp\misc\ac, D:\Document\1Khoahoc\4LapTrinh\AI-for-coding\my-pro\motobike-rental-v1-sp\misc\ac)

### A2: Admin Dashboard (quản lý nội dung cho A1)


### Yêu cầu chung của A1, A2 (frontend)
- design system: D:\Document\1Khoahoc\4LapTrinh\AI-for-coding\my-pro\design-extract\vitrea
- style library (đề xuất giúp), UI-Component (đề xuất giúp, không bị conflict với design system)
- Cần làm best practice về UI và UX
- Có dark/light mode
- Có tính năng chọn theme cho A2, A1 (tới mỗi dịp lễ sẽ đổi theme như giáng sinh, quốc khánh,...)
- học UI/UX, animation dùng skill web-design-system-extractor

### A3: Backend

- A3: Backend API

## Tool, MCP Server, Agents, Plugins, Skills hỗ trợ

tìm, đề xuất, cài trước các tool, MCP Server để hỗ trợ, tăng cường khả năng phát triển website này tối đa (ví dụ như chrome-devtool, playwright, scraper, claude in chrome,...)

Tham khảo các best practices trên trang https://aiforui.dev/skills.
Cân nhắc dùng plugin emil:

Source code template tham khảo:
- SC1: D:\Document\1Khoahoc\4LapTrinh\nextjs\00-tungph7-codebase1-ui-nextjs16
- SC2: D:\Document\1Khoahoc\4LapTrinh\nestjs\00-tungph7-codebase1-api-nestjs

## Quản lý tính năng và tiến độ
 
Tổ chức cấu trúc folders/files để quản lý toàn bộ tính năng và màn hình của website một cách có hệ thống. Mỗi tính năng cần có checklist và trạng thái tiến độ rõ ràng, dễ theo dõi, bảo trì và mở rộng. Phân chia công việc theo từng Phase, trong đó mỗi Phase là một phiên bản hoàn chỉnh, có thể sử dụng và release độc lập.