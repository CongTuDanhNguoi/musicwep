# Bạch Câu Hiên (trước đây là Nhạc Cổ Phong): bản thiết kế

Ngày: 2026-12-07. Trạng thái: **chờ duyệt** (chưa viết code, chưa tạo project). Sửa lần 2: đăng bài chỉ gồm mp3 + tiêu đề + hình bìa, bỏ YouTube, chốt hosting H1. Đã dựng xong các giai đoạn 1 đến 4 (xem README); còn thiếu thanh tìm kiếm, xáo trộn/lặp, màn hình trình phát đầy đủ.
Tên app là "Bạch Câu Hiên", nhà của linh vật Bạch Câu. Tên cũ "Nhạc Cổ Phong" đã bỏ.

## 1. Mục đích

Một web nghe nhạc riêng cho bạn bè và người quen, phong cách cổ phong (đêm Trung Hoa xưa, trăng, đèn lồng, đình gỗ, núi sương, giấy da). Mỗi người có tài khoản, tự làm playlist, đăng nhạc mình thích (một file mp3, tiêu đề, hình bìa), xem lại lịch sử nghe như YouTube. Có trang quản trị cho chủ site.

Vì sao: nghe chung một chỗ có không khí riêng, không quảng cáo, không bị thuật toán đẩy, và là sân chơi để Bao làm một web đủ bộ (đăng nhập, upload, phân quyền, quản trị) bằng React + PHP + MySQL.

## 2. Mục tiêu, không làm, và điều coi là thất bại

**Làm (bản 1):**
- Đăng ký bằng mã mời, đăng nhập, đăng xuất.
- Đăng nhạc: tải lên **một file mp3 + tiêu đề + một hình bìa**. Chỉ vậy, không có thêm ô nào khác.
- Mỗi bài chọn **Riêng tư** (chỉ mình tôi) hoặc **Công khai** (mọi thành viên đã đăng nhập thấy).
- Playlist cá nhân (tạo, đổi tên, thêm/bớt/sắp xếp bài, xóa).
- Lịch sử nghe, xem lại, xóa từng dòng hoặc xóa hết.
- Trình phát cố định ở đáy màn hình, chạy tiếp khi chuyển trang; hàng đợi; trên điện thoại hiện điều khiển ở màn khóa.
- Trang quản trị: thành viên, mã mời, bài hát, dung lượng.
- Giao diện cổ phong, dùng tốt trên điện thoại trước, máy tính sau.
- Sao lưu tự động.

**Không làm (bản 1):** link YouTube (không dán, không nhúng, không trích mp3), ô nghệ sĩ, bình luận, thích, theo dõi, lời bài hát, nghe offline, video, tìm kiếm toàn văn, đăng nhập bằng Google/Facebook, gửi email (quên mật khẩu do admin đặt lại).

**Không bao giờ làm:**
- **Tải/chuyển link YouTube thành MP3 ngay trong web.** Web không có chức năng này (hosting cũng không chạy được yt-dlp/ffmpeg). Bao tự chuyển mp3 ở máy mình nếu cần và chịu trách nhiệm về bản quyền file mình đăng. File tải lên dành cho nhạc tự làm hoặc nhạc được phép dùng; nhạc có bản quyền nên để Riêng tư.
- Bán quảng cáo, theo dõi người dùng, mở cho người lạ.

**Coi là thất bại dù chạy được:** bài Riêng tư lọt ra cho người khác; file âm thanh tải được hoặc phát được khi chưa đăng nhập; site bị công cụ tìm kiếm lập chỉ mục; giao diện đẹp trên máy tính nhưng khó dùng trên điện thoại.

## 3. Ràng buộc

- Stack: React (Vite, TypeScript) + PHP 8.2 trở lên + MySQL 8 / MariaDB 10.6 trở lên. Bao có tên miền riêng.
- Người dùng chủ yếu dùng điện thoại; số người nhỏ (vài chục).
- Chủ site là một người, không có đội vận hành: phải ít việc bảo trì.
- Tiếng Việt là ngôn ngữ giao diện; font phải có đủ dấu tiếng Việt.

## 4. Các hướng làm (đã chọn A)

| | Mô tả | Được | Mất |
|---|---|---|---|
| **A. App riêng, mượn khuôn của Proficio** (chọn) | Project mới. Mượn cách làm: trang admin, mã mời/quyền, file kiểm thử smoke, thói quen sao lưu. Không dùng chung code hay DB. | Sạch, không ảnh hưởng web ôn thi; đúng stack React + PHP + MySQL | Viết lại phần đăng nhập, admin |
| B. Thêm vào Proficio | Chung tài khoản và hạ tầng | Ít việc hạ tầng | Proficio là .NET, khác stack; nhạc lẫn với web học; một lỗi kéo cả hai |
| C. Dùng phần mềm có sẵn (Navidrome, Funkwhale) | Cài, đổi giao diện | Gần như không code | Không có YouTube link, khó làm đúng giao diện cổ phong, không học được gì |

**Nơi đặt web (cần Bao chọn, xem mục 12):**
- **H1. Hosting có PHP + MySQL** (kiểu Hostinger mà Bao đang mở): hợp nhất với stack này, bật 24/7, không cần để máy tính mở. Cần kiểm tra dung lượng đĩa (nhạc ăn chỗ), `upload_max_filesize`, có cron, có chỗ cất file nằm ngoài thư mục web. **Đã chốt H1** (gói Single Web Hosting của Bao hỗ trợ PHP + MySQL, frontend tĩnh, Node.js; không có yt-dlp/ffmpeg).
- **H2. Docker trên máy Bao + Cloudflare Tunnel** (như Proficio): miễn phí, đĩa lớn, nhưng máy phải bật thì mọi người mới nghe được.

Thiết kế giữ cho cả hai đều chạy được (đường dẫn lưu file đặt trong cấu hình, không viết cứng).

## 5. Cấu trúc project

```
Nhac-co-phong/
  web/                 React + Vite + TS (build ra file tĩnh)
  api/                 PHP thuần, không framework
    public/index.php   cửa vào duy nhất, router nhỏ
    src/               Auth, Tracks, Playlists, History, Admin, Upload
    tests/             PHPUnit
  db/migrations/       001_init.sql ...
  storage/             (đặt NGOÀI thư mục web) audio/, covers/, backups/
  tools/               smoke.sh, backup.sh, tao-admin.php
  docs/superpowers/    specs, plans
```

Tôi chọn PHP thuần + PDO (câu lệnh có tham số, không nối chuỗi SQL) thay vì Laravel/Slim: ít thứ phải học, ít thứ phải cập nhật, đủ cho khoảng 25 đường API. Nếu sau này lớn thì chuyển Slim.

## 6. Dữ liệu (MySQL, mã hóa utf8mb4)

- `users`: id, username (duy nhất), display_name, password_hash, is_admin, is_active, created_at, last_login_at.
- `invite_codes`: id, code (ngẫu nhiên, duy nhất), created_by, max_uses, used_count, expires_at, revoked.
- `tracks`: id, owner_id, title, visibility (`private` | `members`), file_name (tên ngẫu nhiên), mime, size_bytes, cover_name (tên ngẫu nhiên, có thể rỗng), hidden_by_admin, created_at, deleted_at.
- `playlists`: id, owner_id, name, created_at.
- `playlist_tracks`: playlist_id, track_id, position.
- `play_history`: id, user_id, track_id, played_at. Chỉ thêm khi nghe được 30 giây hoặc nửa bài (cái nào ngắn hơn).
- `login_attempts`: ip, username, at (để chặn đoán mật khẩu).

Quy tắc xem bài (một chỗ duy nhất trong code, có test): người dùng U thấy bài T khi `T.deleted_at IS NULL` và `T.hidden_by_admin = 0` và (`T.owner_id = U` hoặc `T.visibility = 'members'`). Admin chỉ thêm quyền ẩn/xóa trong trang quản trị, không tự nhiên nghe được bài riêng tư của người khác.

Bài trong playlist của A nhưng sau đó chủ bài đổi sang Riêng tư: A thấy dòng "Bài không còn khả dụng", không phát được.

## 7. API (JSON, tiền tố `/api`)

| Nhóm | Đường |
|---|---|
| Phiên | `POST /auth/register` (kèm mã mời), `POST /auth/login`, `POST /auth/logout`, `GET /me` |
| Bài | `GET /tracks` (của tôi + công khai, có tìm theo tên), `POST /tracks/upload` (multipart: `audio`, `cover`, `title`, `visibility`), `PATCH /tracks/{id}` (tiêu đề, riêng tư/công khai), `DELETE /tracks/{id}` |
| Phát | `GET /tracks/{id}/stream` (kiểm quyền rồi phát file, hỗ trợ Range), `GET /tracks/{id}/cover` (hình bìa, cùng quy tắc quyền; 404 nếu bài không có hình) |
| Playlist | `GET/POST /playlists`, `PATCH/DELETE /playlists/{id}`, `PUT /playlists/{id}/tracks` (gửi cả danh sách thứ tự) |
| Lịch sử | `GET /history`, `POST /history`, `DELETE /history/{id}`, `DELETE /history` |
| Admin | `GET /admin/users`, `PATCH /admin/users/{id}` (khóa, đặt lại mật khẩu, cấp admin), `GET/POST/DELETE /admin/invites`, `GET /admin/tracks`, `PATCH/DELETE /admin/tracks/{id}`, `GET /admin/stats` |

Mọi lỗi trả dạng `{ "error": "ma_loi" }` (mã ngắn, giao diện tự dịch ra tiếng Việt), mã HTTP đúng nghĩa (401, 403, 404, 422, 429).

## 8. Bảo mật và xử lý file

- **Mật khẩu:** `password_hash` / `password_verify` (Argon2id hoặc bcrypt). Tối thiểu 8 ký tự.
- **Phiên:** phiên PHP, cookie `HttpOnly`, `Secure`, `SameSite=Lax`; đổi mã phiên sau khi đăng nhập. Mọi yêu cầu thay đổi dữ liệu bắt buộc `Content-Type: application/json` hoặc form có header riêng `X-Requested-With`, để chặn CSRF.
- **Chặn đoán mật khẩu:** quá 5 lần sai trong 15 phút theo cặp (IP, tên đăng nhập) thì trả 429.
- **Mã mời:** ngẫu nhiên 10 ký tự, có hạn, có số lần dùng, thu hồi được. Không có mã thì không đăng ký được.
- **Tải nhạc lên:** mỗi bài gồm **đúng 3 thứ: một file mp3, một tiêu đề (bắt buộc, tối đa 120 ký tự), một hình bìa (không bắt buộc, không có thì hiện hình mặc định)**, cộng lựa chọn Riêng tư/Công khai. Âm thanh chỉ nhận `mp3`, tối đa 20 MB; hình bìa nhận `jpg, png, webp`, tối đa 3 MB và cạnh tối đa 4000 px. Hạn mức mỗi người 300 MB tính cả hình (tôi chọn, admin chỉnh được). Kiểm tra đuôi **và** nội dung thật bằng `finfo` (không tin tên file hay `Content-Type` do trình duyệt gửi); hình còn kiểm bằng `getimagesize`. Server **vẽ lại hình bìa** thành JPEG vuông 600×600 bằng GD (cắt giữa) rồi mới lưu, để bỏ siêu dữ liệu và mã lạ nhúng trong ảnh. Hai file đổi tên thành chuỗi ngẫu nhiên, đặt ở `storage/audio/` và `storage/covers/` nằm ngoài thư mục web. Có ô tích "Tôi có quyền đăng bài này".
- **Phát nhạc:** chỉ qua `GET /tracks/{id}/stream`: kiểm đăng nhập + quy tắc xem bài (mục 6), rồi gửi file kèm `Accept-Ranges` và xử lý `Range` (để tua được và iOS chịu phát). Không có đường dẫn trực tiếp đến file. Hình bìa cũng chỉ qua `GET /tracks/{id}/cover` với cùng quy tắc quyền, nên bài Riêng tư không lộ hình. Nếu hosting hỗ trợ `X-Sendfile`/`X-Accel-Redirect` thì dùng để nhẹ máy.
- **Chống lộ:** thêm `X-Robots-Tag: noindex` và `robots.txt` chặn tất cả; header `X-Content-Type-Options: nosniff`, `Referrer-Policy`, CSP chỉ cho phép script, ảnh, âm thanh từ chính site (`default-src 'self'`). Mọi chuỗi hiển thị do React tự escape; không dùng `dangerouslySetInnerHTML`.
- **Quản trị:** admin đầu tiên tạo bằng `tools/tao-admin.php` chạy tay (không có trang đăng ký admin).

## 9. Trình phát

- Một trình phát duy nhất ở đáy màn hình, nằm ngoài vùng đổi trang nên không bị ngắt khi chuyển trang. Thu nhỏ (thanh mini) và mở rộng (màn hình đầy đủ: ảnh bìa, thanh thời gian, trước/sau, lặp, xáo trộn, hàng đợi).
- Dùng thẻ `<audio>`; đăng ký **Media Session API** (tiêu đề, hình bìa, nút trên màn khóa).
- Hàng đợi chuyển bài liền mạch.
- Lịch sử ghi theo mục 6; khi mạng rớt thì thử lại lần sau, không báo lỗi to.

## 10. Trang quản trị (mượn ý Proficio)

Chỉ `is_admin` vào được; kiểm quyền ở API chứ không chỉ ẩn nút.
1. **Thành viên:** danh sách, khóa/mở, đặt lại mật khẩu (hiện mật khẩu tạm một lần), cấp/thu quyền admin.
2. **Mã mời:** tạo (số lần dùng, hạn), sao chép, thu hồi.
3. **Bài hát:** xem tất cả (tên, người đăng, loại, dung lượng), ẩn hoặc xóa bài vi phạm.
4. **Thống kê:** số thành viên, số bài, dung lượng đã dùng/ngưỡng cảnh báo.

Giao diện admin dùng cùng bộ màu, ưu tiên rõ ràng hơn trang trí.

## 11. Thiết kế giao diện

**Cảm hứng từ ảnh Bao đưa** (đêm cổ trang: trăng, đèn lồng, đình gỗ, núi sương, nửa dưới giấy da có thư pháp). Chỉ lấy không khí và bảng màu; **không dùng lại bức ảnh đó** (tác giả khác). Hình nền tự dựng bằng SVG/CSS (xem dưới); nếu sau này Bao có tranh tự vẽ hoặc mua bản quyền thì thay vào một chỗ.

**Bảng màu** (tôi lấy theo ảnh, kiểm tương phản bằng công cụ khi làm):
| Vai trò | Màu |
|---|---|
| Nền đêm | `#10161A` |
| Nền nổi (thẻ, thanh) | `#1B2328` |
| Rêu (phụ, viền) | `#4F5D3A` |
| Hổ phách (nhấn, nút chính, ánh đèn lồng) | `#E8A548` |
| Giấy da (mặt thẻ sáng) | `#EFE3C8` |
| Mực nâu (chữ trên giấy da) | `#2B1F17` |
| Son đỏ (dấu ấn, lỗi) | `#B3392B` |
| Chữ trên nền đêm | `#EFE3C8` (tương phản > 12:1) |

Chỉ một giao diện tối (không có chế độ sáng). Chữ nhấn hổ phách trên nền đêm đạt hơn 7:1; chữ mực nâu trên giấy da hơn 10:1.

**Chữ:** tiêu đề dùng serif có đủ dấu Việt (ứng viên: *Noto Serif* hoặc *Cormorant Garamond*, subset `vietnamese`); thân bài dùng *Be Vietnam Pro*. Tự lưu font trong project (gói `@fontsource`, như Proficio), không gọi Google Fonts. **Phải thử hiển thị đủ dấu tiếng Việt trước khi chốt font.**

**Hình nền (tự dựng):** nhiều lớp SVG: trời đêm chuyển sắc, trăng tròn có quầng, 2 đến 3 lớp núi sương xếp chồng, bóng đình gỗ, vài đèn lồng. Đèn lồng lắc rất nhẹ và quầng sáng thở chậm. Chỉ animate `transform` và `opacity`. Tắt hết khi `prefers-reduced-motion`. Trên điện thoại hình nền là một lớp cố định phía sau, giảm số lớp để nhẹ.

**Mặt thẻ giấy da:** khối nội dung chính (danh sách bài, form) nằm trên "tờ giấy" màu giấy da có viền mảnh kiểu khung gỗ, góc có con dấu son nhỏ. Hạt giấy bằng ảnh lặp nhỏ (dưới 30 KB) hoặc `feTurbulence`. Tiêu đề trang như chữ viết lụa, vạch ngăn bằng nét cọ SVG.

**Bố cục điện thoại (chính):**
```
┌──────────────────────┐
│ Bạch Câu Hiên      ⚙ │  đầu trang, chừa vùng tai thỏ
├──────────────────────┤
│  (nền đêm + trăng)   │
│ ┌──────────────────┐ │
│ │ giấy da          │ │  nội dung
│ │ ▸ Bài 1   ⋮      │ │
│ │ ▸ Bài 2   ⋮      │ │
│ └──────────────────┘ │
├──────────────────────┤
│ ▶ Đang phát … ⏭      │  thanh mini
├──────────────────────┤
│ Khám phá Thư viện Lịch sử Tôi │  thanh dưới
└──────────────────────┘
```
Máy tính: thanh bên trái thay thanh dưới, trình phát ở đáy, nội dung rộng tối đa khoảng 960 px.

**Màn hình:** Đăng nhập/đăng ký (mã mời) · Khám phá (bài công khai mới, tìm kiếm) · Thư viện của tôi (bài đã đăng, đổi riêng tư/công khai) · Đăng bài (một form: chọn file mp3, nhập tiêu đề, chọn hình bìa (không bắt buộc, có xem trước), chọn Riêng tư/Công khai, tích quyền) · Playlist (danh sách, chi tiết, sắp xếp) · Lịch sử · Trình phát đầy đủ · Admin (4 mục mục 10).

**Chuẩn "như app" trên điện thoại** (theo kỹ năng mobile-native): `viewport-fit=cover`; `theme-color` `#10161A`; chiều cao dùng `dvh`; chừa `env(safe-area-inset-*)` cho thanh dưới và thanh mini; ô nhập chữ ≥ 16 px (không bị phóng to ở iOS); vùng chạm ≥ 44 px; `touch-action: manipulation` cho nút; tắt viền xám khi chạm; mọi hiệu ứng `:hover` bọc trong `@media (hover: hover) and (pointer: fine)` và có `:active` cho cảm giác bấm; `overscroll-behavior: contain` ở danh sách cuộn; có `manifest` để "Thêm vào màn hình chính" (chưa làm chạy offline).

**Trợ năng:** dùng được bằng bàn phím, vòng tiêu điểm thấy rõ trên nền tối, nút chỉ có biểu tượng thì có nhãn đọc được, thanh thời gian chỉnh được bằng phím mũi tên, `prefers-reduced-motion` tắt đèn lồng/chuyển cảnh.

## 12. Kiểm thử và triển khai

- **PHPUnit:** kiểm file âm thanh (đuôi giả, file rỗng, file quá lớn) và hình bìa (đuôi giả, không phải ảnh, ảnh quá lớn), quy tắc xem bài (bảng chân lý: chủ / thành viên khác / bị ẩn / đã xóa), mã mời (hết hạn, hết lượt, thu hồi), giới hạn đoán mật khẩu.
- **Vitest:** trình phát (ghi lịch sử đúng ngưỡng), form đăng bài (thiếu tiêu đề thì báo lỗi; không chọn hình vẫn đăng được), hiển thị bài "không còn khả dụng".
- **`tools/smoke.sh`:** chạy thật qua curl: đăng ký, đăng nhập, tải một mp3 nhỏ kèm hình bìa, bài riêng tư (cả file lẫn hình) **không** truy cập được bằng tài khoản khác (phải 404), phát có Range trả 206, chưa đăng nhập thì 401.
- **Sao lưu:** `tools/backup.sh` (mysqldump + nén `storage/audio`) chạy bằng cron mỗi đêm, giữ 7 bản; nhắc Bao thử khôi phục một lần trước khi mở cho bạn bè.
- **Triển khai:** build `web/` ra file tĩnh; HTTPS bắt buộc (tên miền + chứng chỉ của hosting hoặc Cloudflare). `php.ini`: `upload_max_filesize` và `post_max_size` ≥ 25M.

## 13. Việc để người xây quyết

Tên cuối cùng, font cuối cùng sau khi thử dấu Việt, cỡ hình bìa cuối cùng (600×600 là đề xuất), cách chia lớp SVG nền cho nhẹ, thứ tự màn hình khi viết kế hoạch.

## 14. Những chỗ tôi tự quyết (Bao xem lại)

1. Một giao diện tối duy nhất, không chế độ sáng.
2. "Công khai" = mọi **thành viên đã đăng nhập** thấy; không ai ngoài site thấy, không có link chia sẻ ra ngoài.
3. Đăng ký chỉ bằng mã mời; không gửi email (quên mật khẩu thì nhờ admin).
4. Chỉ nhận mp3 (20 MB) và hình bìa jpg/png/webp (3 MB); 300 MB/người; hình bìa không bắt buộc, nếu có thì được server vẽ lại thành 600×600.
5. PHP thuần thay vì framework.
6. Hình nền tự dựng bằng SVG/CSS, không dùng lại ảnh mẫu.
7. Admin không nghe được bài riêng tư của người khác (chỉ ẩn/xóa).
8. Không có YouTube trong web; Bao tự chuyển mp3 ở máy mình rồi tải lên (nhạc có bản quyền nên để Riêng tư).
9. Lịch sử ghi sau 30 giây hoặc nửa bài.

## 15. Câu cần Bao trả lời

1. **"Công khai" nghĩa là gì?** Chỉ thành viên thấy (tôi đề xuất), hay cho phép cả người có link, không cần tài khoản?
2. **Đặt web ở đâu?** Đã chốt H1 (Single Web Hosting). Còn cần Bao cho biết dung lượng đĩa và `upload_max_filesize` của gói.
3. **Hình nền:** dùng hình tự dựng như mục 11, hay Bao có tranh tự vẽ/có bản quyền để dùng?
4. **Tên web và tên miền** là gì (để đặt thư mục, logo, tiêu đề)?
