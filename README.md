# Bạch Câu Hiên

Web nghe nhạc riêng cho bạn bè. React + PHP thuần + MySQL. Thiết kế đầy đủ nằm ở `docs/superpowers/specs/2026-12-07-nhac-co-phong-design.md`.

Đã làm: đăng ký bằng mã mời, đăng nhập, đăng bài (một mp3, tiêu đề, hình bìa tùy chọn), Riêng tư hoặc Công khai, trình phát cố định ở đáy, playlist (thêm, bớt, đổi thứ tự), lịch sử nghe, trang admin (thành viên, mã mời, bài hát, thống kê), nền núi và đèn lồng, sao lưu.
Chưa làm: thanh tìm kiếm trên giao diện (API đã có `?q=`), xáo trộn và lặp bài, màn hình trình phát đầy đủ.

## Chạy thử trên máy

Cần Docker và Node.

```powershell
docker compose up -d --build
```

```powershell
cd web
npm install
npm run dev
```

Mở http://localhost:5173. API chạy ở cổng 8080.

Tạo tài khoản đầu tiên bằng mã mời:

```powershell
docker compose exec api php tools/tao-ma-moi.php 5 7
```

Hai số là số lần dùng và số ngày hết hạn. Tạo admin (chưa có trang riêng, chỉ lưu cờ trong DB):

```powershell
docker compose exec api php tools/tao-admin.php ten_dang_nhap "Tên hiển thị" mat_khau_8_ky_tu
```

## Kiểm thử

```powershell
docker compose exec api php api/tests/run.php
```

```powershell
cd web; npm test
```

`tools/smoke.sh` chạy thật qua curl (cần `docker compose up`): đăng ký, đăng nhập, tải lên, bài riêng tư phải trả 404 cho người khác, Range trả 206.

```powershell
bash tools/smoke.sh
```

## Đưa lên hosting PHP + MySQL

1. Tạo database, chạy `db/migrations/001_init.sql` trong phpMyAdmin.
2. Chép `api/config.example.php` thành `api/config.php`, điền thông tin. `STORAGE_DIR` đặt ngoài `public_html`.
3. Chạy `npm run build` trong `web/`. Chép nội dung `web/dist/` (kèm `.htaccess`) vào `public_html/`.
4. Chép cả thư mục `api/` vào `public_html/api/`.
5. Đặt `upload_max_filesize` và `post_max_size` từ 25M trở lên. Bắt buộc dùng HTTPS.
6. Chạy `db/migrations/002_playlists_history.sql` sau file 001, rồi `003_thu_phong.sql`, rồi `004_sach_cong_khai.sql`, đúng thứ tự.
7. Tạo admin đầu tiên bằng `tools/tao-admin.php` qua SSH. Mã mời tạo trong trang Quản trị.

PHP cần các phần mở rộng `pdo_mysql`, `gd` (có WebP), `fileinfo`.

## Sao lưu

`tools/backup.sh` dump MySQL và nén `storage/audio`, `storage/covers`, `storage/avatars`, giữ 7 bản. Đặt `STORAGE_DIR`, `DB_USER`, `DB_PASS`, `DB_NAME` rồi chạy bằng cron mỗi đêm. Nó chỉ chép trong cùng hosting, nên mỗi tuần hãy tải một bản về máy, và thử khôi phục một lần trước khi mở cho bạn bè.

## Đưa lên hosting (PHP + MySQL)

1. Đóng gói: `cd web`, chạy `npm install` rồi `npm run pack`. Kết quả nằm ở `release/`:
   `public_html/` (giao diện + `api/`) và `db/` (file SQL).
2. Trong hPanel, tạo một database MySQL. Ghi lại tên database, user, mật khẩu.
3. Vào phpMyAdmin, import lần lượt `release/db/001_init.sql` rồi `002_playlists_history.sql`.
4. Upload nội dung `release/public_html` vào `public_html` của hosting (File Manager hoặc FTP).
5. Tạo thư mục lưu file **ngoài** `public_html`, ví dụ `/home/uXXXX/storage`.
6. Trong `public_html/api`, chép `config.example.php` thành `config.php` và điền thông tin ở bước 2 và 5.
   Không đưa `config.php` lên git.
7. Trong hPanel, mục cấu hình PHP: bật HTTPS, đặt `upload_max_filesize` và `post_max_size` từ 25M, bảo đảm có `gd` (WebP) và `fileinfo`.
8. Tạo tài khoản admin đầu tiên: chạy `php tools/tao-admin.php` bằng SSH, hoặc tạo bản ghi trực tiếp trong phpMyAdmin.
9. Kiểm tra: mở `https://tên-miền/api/me` (phải trả JSON, không phải trang trắng) rồi đăng nhập thử.

Giới hạn: `api/.htaccess` chưa được thử trên Apache thật. Nếu `/api/me` báo lỗi 404 của hosting, gửi lại nội dung lỗi để chỉnh.
