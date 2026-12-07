# Thư phòng (sách nói) — thiết kế luồng

Ngày: 2026-12-08. Ứng dụng: Bạch Câu Hiên (`web/` React + TypeScript, `api/` Node + Express + MySQL).
Trạng thái: bản thiết kế, chưa viết code. Tổng hợp từ 4 báo cáo: lập trình viên backend, lập trình viên frontend, QA và dữ liệu, cố vấn UX/UI.

## 1. Mục tiêu

- Người dùng tải lên sách nói (audiobook).
- Tái dùng tối đa code của phần nhạc: upload, stream, trình phát, hàng đợi, danh sách phát.
- Người dùng tự tạo thể loại (ví dụ "Kiếm hiệp", "Lịch sử").
- Một sách là một danh sách phát có thứ tự các chương. Ví dụ: "Tam Quốc" gồm 120 chương.
- Lưu vị trí nghe dở theo từng người và từng sách. Lần sau mở sách thì nghe tiếp đúng chỗ đã dừng.
- Giao diện đẹp trên điện thoại và máy tính, theo phong cách pixel cổ phong Trung Hoa.

## 2. Quyết định đã chốt

Các câu hỏi đã nêu trong báo cáo được quyết định như sau, để làm tiếp không cần chờ:

| Câu hỏi | Quyết định | Lý do |
|---|---|---|
| Thể loại riêng hay dùng chung? | Riêng từng người | Mỗi người tự sắp giá sách của mình, không ảnh hưởng người khác |
| Sách công khai hay riêng tư? | Riêng tư (bản đầu) | Chia sẻ cho thành viên để làm sau, cột `visibility` đã chừa sẵn |
| Ghi lịch sử nghe cho chương sách? | Không | Một sách 200 chương sẽ lấp đầy lịch sử nhạc |
| Tốc độ phát lưu ở đâu? | Lưu theo từng sách | Mỗi sách có tốc độ nghe khác nhau |
| Thể loại có phân cấp không? | Không, một cấp | Đơn giản, đủ cho nhu cầu |
| Định dạng âm thanh | mp3, m4a, m4b (sách nói hay dùng m4b) | Trình duyệt phát được cả ba |
| Giới hạn dung lượng | 150 MB mỗi chương, 300 MB mỗi người | Chặn trước khi ghi đĩa; spec cũ hứa 20 MB không đủ cho sách |
| Vị trí nghe lưu ở đâu? | Trên máy chủ, theo người dùng | Nghe trên hai máy vẫn tiếp tục đúng chỗ |

## 3. Việc phải làm trước (bước 0)

Các điểm dưới đây phát hiện khi đọc code, nên sửa trước khi thêm tính năng:

1. **Spec và README còn ghi PHP.** Code thật là Node/Express (`api/src/*.js`, `server.js`). README nhắc các file không còn (`tools/smoke.sh`, `api/tests/run.php`, `tools/tao-admin.php`). Cập nhật trước để người làm sau không bị lạc.
2. **Spec hứa giới hạn (mp3 20 MB, ảnh 3 MB, 300 MB mỗi người) nhưng code chưa có.** Multer không đặt `fileSize`, không có quota. Cần thêm giới hạn trước khi mở tải sách lớn.
3. **Thay đổi chưa commit:** `web/src/Admin.tsx` (cuộn tới mật khẩu tạm sau khi đặt lại). Commit riêng trước khi bắt đầu.
4. **Sao lưu trước mọi migration:** `mysqldump`, thư mục `storage/` (audio, covers, backups), và ghi số liệu đối chiếu (số dòng `tracks`, `playlist_tracks`, `play_history`, tổng dung lượng từ `GET /admin/stats`). Tải một bản về máy, không chỉ để trên hosting. `tools/backup.sh` đang nuốt lỗi tar (`2>/dev/null || true`), cần kiểm kích thước file sau khi tạo.

## 4. Dữ liệu (backend)

Migration mới `db/migrations/003_thu_phong.sql`. Chỉ thêm, không xóa cột, mọi cột mới có `DEFAULT` để dữ liệu cũ tự đúng.

**Bảng `tracks`:**
- `kind ENUM('music','audio') NOT NULL DEFAULT 'music'`
- `duration_sec INT UNSIGNED NULL`

**Bảng `playlists`:**
- `kind ENUM('playlist','book') NOT NULL DEFAULT 'playlist'`
- `genre_id INT UNSIGNED NULL` (FK tới `genres`, `ON DELETE SET NULL`)
- `visibility ENUM('private','members') NOT NULL DEFAULT 'private'`

**Bảng mới `genres`:** `id`, `owner_id`, `name VARCHAR(40)`, `UNIQUE(owner_id, name)`, FK tới `users`.

**Bảng mới `book_progress`:** `user_id`, `playlist_id`, `track_id`, `position_sec DECIMAL(10,2)`, `speed DECIMAL(3,2)`, `updated_at DATETIME(3)`, khóa chính `(user_id, playlist_id)`. Mỗi người chỉ có một dòng cho mỗi sách.

**Chỉ mục:** `playlists(owner_id, kind)`, `tracks(kind, deleted_at)`.

**Lọc để không lẫn:** `GET /tracks`, `GET /playlists`, `GET /admin/tracks`, danh sách Khám phá và thống kê phải mặc định lọc `kind = 'music'`. Nếu không, chương sách sẽ lọt vào thư viện nhạc.

## 5. API

Tái dùng các hàm có sẵn: `trackVisible`, `visibleTrack`, `sendRanged`, pipeline upload (`audioError`, `coverError`, `purgeTrack`), và CRUD playlist (`PUT /playlists/:id/tracks` đã giữ thứ tự).

| Method | Đường dẫn | Ghi chú |
|---|---|---|
| GET | `/genres` | `[{id, name, count}]`, chỉ của người gọi |
| POST | `/genres` | `{name}` → 201; trùng tên → 409 |
| PATCH | `/genres/:id` | Đổi tên |
| DELETE | `/genres/:id` | Sách của thể loại này chuyển về "chưa phân loại" (`genre_id = NULL`), không xóa sách |
| GET | `/books?genre_id=` | Như `GET /playlists`, lọc `kind = 'book'` |
| POST | `/books` | `{name, genre_id?}` → 201 `{id}` |
| GET | `/books/:id` | Chi tiết, kèm `items[]` và `progress` |
| PUT | `/books/:id/tracks` | `{track_ids[]}`, tối đa 500 chương |
| POST | `/tracks/upload` | Thêm trường `kind=audio` |
| GET | `/books/:id/progress` | `{track_id, position_sec, speed, updated_at}` hoặc `null` |
| PUT | `/books/:id/progress` | `{track_id, position_sec, speed}` → `{ok, updated_at}` |

**Quyền:** mọi endpoint sách và tiến độ đều kiểm chủ sở hữu. Stream và cover của chương đi qua `trackVisible`. Sách của người khác trả 404, không trả 403, để không lộ sự tồn tại.

**Chương đã bị xóa:** khi lưu tiến độ hoặc mở sách, nếu `track_id` không còn thì trả về chương đầu còn lại, không lỗi.

## 6. Lưu vị trí nghe

- **Khi ghi:** mỗi 15 giây đang phát, khi tạm dừng, khi tua, khi đổi chương, khi chuyển tab. Mỗi lần là một upsert.
- **Chống ghi đè:** `INSERT ... ON DUPLICATE KEY UPDATE`, chỉ cập nhật khi thời điểm server nhận mới hơn. Bản ghi cuối cùng thắng.
- **Khi thoát trang:** dùng `fetch(..., {keepalive: true})`. Không dùng `sendBeacon`, vì không gửi được header `X-Requested-With` mà `requireCsrfHeader` yêu cầu.
- **Mạng rớt:** thử lại sau 15 giây, giống cơ chế lịch sử nghe hiện có. Mất tối đa một khoảng ngắn, không mất cả sách.
- **Hai máy:** nếu `updated_at` từ máy khác mới trong 30 giây thì hiện "đang nghe ở máy khác". Không khóa.
- **Khi mở sách:** không tự phát. Chờ `loadedmetadata` rồi tua về `position_sec` (cùng cờ `hold` như hàng đợi hiện có).

## 7. Frontend

**Tái dùng nguyên:**
- `queue.ts`: `startQueue`, `nextIndex`, `goBack`, `jumpTo`. Một sách là một hàng đợi chương, chuyển chương tự động nhờ `ended()` có sẵn.
- `playlist.ts` và `PlaylistView`: kéo thả, thêm chương, hoàn tác.
- `TrackList.tsx` (`TrackRow`, `Cover`, `Empty`, `Skeleton`), `Dialogs.tsx` (`Sheet`, `useUi`), `QueuePanel.tsx`.

**Phải tách trước:**
- `Player.tsx` (gộp audio, mini bar, sheet, hẹn giờ) tách thành lõi âm thanh `PlayerCore` và các giao diện. Làm trước, không đổi hành vi, và kiểm tra bằng tay.
- `Playlists.tsx` tách danh sách và chi tiết để dùng lại `PlaylistView`.

**Điều hướng:** thêm mục con "Thư phòng" trong Thư viện (`Sub = 'tracks' | 'playlists' | 'books'`). Không thêm tab thứ năm, vì thanh tab dưới điện thoại đã có bốn mục.

**Chế độ sách trong trình phát:** lấy từ `track.kind` của bài đang phát.
- Giữ lùi/tiến chương.
- Thêm nút lùi 15 giây và tiến 15 giây.
- Chọn tốc độ 0.75x, 1x, 1.25x, 1.5x, 2x. Áp vào `audio.playbackRate`, lưu theo sách.
- Ẩn xáo trộn và lặp một bài.
- Đăng ký `seekbackward`, `seekforward` trong MediaSession.
- Hẹn giờ tắt: 15, 30, 60 phút hoặc hết chương.

**Trạng thái:** `qs` ở `App.tsx`. Thêm hàm `playBook` (`startQueue` cộng vị trí đã lưu). Danh sách thể loại để state cục bộ trong màn hình Thư phòng.

## 8. Giao diện (UX/UI)

Hướng thẩm mỹ: góc đọc sách ban đêm. Giá gỗ, cuộn giấy, dấu triện đỏ, đèn dầu. Không hình người, không tranh hay hình có bản quyền, không chữ Hán trang trí. Chỉ vẽ bằng khối pixel, lưới 8px hoặc 16px.

**Bảng màu** (kế thừa biến CSS hiện có):
- Nền đêm `#10161A`, lớp nổi `#1B2328`
- Gỗ giá sách `#3A2A1D`, viền gỗ `#2A1D14`
- Giấy `#EFE3C8`, sáng `#F6ECD3`, viền `#8D7A55`
- Chữ trên giấy `#2B1F17`, chữ phụ `#6B5646`
- Nhấn vàng `#E8A548`, dấu triện `#B3392B`, xanh rêu `#4F5D3A`

Tương phản đã tính: chữ trên giấy 12.6:1, chữ phụ 5.4:1, vàng trên nền đêm 8.6:1. Tất cả đạt từ 4.5:1.

**Kiểu chữ:** tiêu đề VT323 cỡ 28–34px. Nội dung, số chương, thời gian dùng Be Vietnam Pro, không dưới 14px. Không dùng VT323 cho đoạn văn dài.

**Màn hình:**
- *Danh sách thể loại:* giá sách, mỗi thể loại một ngăn. Hiện số sách và dải "đang nghe dở". Có nút thêm thể loại.
- *Chi tiết sách:* bìa pixel lớn, tên, tác giả, tổng thời lượng. Nút chính "Tiếp tục nghe: Chương X, mm:ss" nằm trên cùng. Mục lục chương: đã nghe có dấu triện nhỏ, đang nghe có viền vàng.
- *Trình phát sách:* hàng nút lớn (lùi 15, phát/dừng, tiến 15, mỗi nút từ 44px). Thanh tiến độ kéo được, có thời gian đã nghe và còn lại. Chọn tốc độ, hẹn giờ.
- *Mini bar:* giữ bìa, tên chương, nút phát, thêm nút lùi 15 giây khi đang nghe sách.
- *Rỗng:* giá sách trống, dòng "Thư phòng còn trống. Hãy thêm sách đầu tiên." và nút thêm.
- *Đang tải:* khung giấy với thanh tiến độ pixel chạy từng bước, không xoay vòng.
- *Lỗi:* dấu triện đỏ và nút thử lại.

**Khả năng tiếp cận:** mọi nút từ 44×44px, viền focus vàng 3px, tôn trọng `prefers-reduced-motion` (tắt cuộn giấy và đèn).

**Tránh:** VT323 cho đoạn văn dài, hoa văn ở mọi khung, hình người hay chữ Hán làm trang trí.

**Lối vào Thư phòng trên nền (ngôi nhà nhỏ góc trên bên phải):**
- Là vùng bấm riêng, tối thiểu 44×44px trên điện thoại.
- Di chuột: nâng 2px, chỉ bật trong `@media (hover: hover) and (pointer: fine)`.
- Bấm: `transform: scale(0.97)`, `transition: transform 160ms cubic-bezier(0.23, 1, 0.32, 1)`.
- Bảng Thư phòng mở từ vị trí ngôi nhà: `transform-origin` đặt tại ngôi nhà, bắt đầu ở `scale(0.95)` và `opacity: 0`. Không bắt đầu từ `scale(0)`.
- Thời lượng: mở 260ms, đóng 200ms, đều dùng `ease-out` tùy chỉnh.
- Không chuyển động liên tục trên ngôi nhà. Đèn cửa sổ đổi sắc một lần khi có "đang nghe dở".
- `prefers-reduced-motion`: chỉ đổi độ mờ, bỏ mọi di chuyển.
- Không có hoạt ảnh khi thao tác bằng bàn phím.

## 9. Kiểm thử

**Tự động (vitest và node --test):**
- `queue.test.ts` (đã có): chuyển chương, lặp, xáo.
- `bookmark.test.ts` (mới): kẹp vị trí khi tua, tạo khóa lưu, giới hạn tần suất ghi.
- Backend: giới hạn dung lượng trả 413 trước khi ghi đĩa; quyền 404 cho sách riêng ở stream, cover, playlist, lịch sử, `?q=` và `PUT` playlist.

**Tay (trên điện thoại thật và máy tính):**
- Tải file 300 MB và 1 GB: phải bị từ chối, không để lại file rác trong `storage/tmp`.
- Ngắt mạng giữa lúc tải: kiểm không còn file dở.
- Sách 200 chương: thứ tự đúng, chuyển chương liền mạch.
- Xóa thể loại đang có sách: sách chuyển về "chưa phân loại", không mồ côi.
- Xóa chương đang nghe: stream trả 404, trình phát chuyển sang chương kế.
- Nghe trên hai máy: vị trí theo mốc mới nhất, có thông báo "đang nghe ở máy khác".
- Mạng rớt khi ghi vị trí: thử lại, không mất cả sách.
- File hỏng (đuôi giả, 0 byte, cắt giữa chừng): từ chối rõ ràng. Hiện chỉ kiểm 4 byte đầu, cần kiểm kỹ hơn cho m4a/m4b.

**Sau deploy:**
- `GET /api/me` trả 401 khi chưa đăng nhập, đăng nhập được.
- Số bài và tổng dung lượng khớp với số đã ghi trước deploy.
- Mở một bài cũ, tua được (phản hồi 206).
- Log không có "Không gom được dữ liệu".
- Đo thời gian khởi động: `hostingStorage` copy lại mọi bản cũ mỗi lần boot, cần theo dõi khi số bản tăng.

## 10. Rủi ro (xếp theo mức độ)

1. **Mất `storage/` khi deploy.** `hostingStorage` chỉ gom khi thấy mẫu `hbuilds/versions`. Đổi đường dẫn là mất. Đây là lỗi đã từng làm mất dữ liệu hai lần.
2. **Đầy đĩa.** Chưa có giới hạn và chưa dọn `storage/tmp`. Cần giới hạn và dọn trước khi mở tải sách.
3. **File đã xóa sống lại.** `cpSync` với `force: false` copy lại từ bản cũ, đĩa tăng, DB và file lệch nhau.
4. **Sách riêng lộ qua danh sách chung** nếu dùng chung bảng `tracks` mà quên lọc `kind`.
5. **Ghi vị trí từ hai máy và lúc mạng rớt.** Đã có cơ chế chống ghi đè và thử lại.
6. **Migration chạy tay (phpMyAdmin), không có bảng theo dõi phiên bản.** Dễ chạy lặp hoặc thiếu. Cần ghi lại file nào đã chạy.
7. **`tools/backup.sh` nuốt lỗi tar.** Phải kiểm kích thước file tar sau khi tạo.
8. **Xóa chương hoặc thể loại đang dùng.** Đã xử lý ở mục 5 và 9.
9. **`play_history` phình** nếu ghi chương sách. Đã quyết định không ghi.
10. **Migration MySQL không rollback được.** Bắt buộc có bản sao lưu và thử trên DB tạm trước.

## 11. Thứ tự triển khai

Mỗi bước là một commit riêng, chạy được độc lập.

1. **Bước 0:** cập nhật spec và README, commit `Admin.tsx`, sao lưu.
2. Tách `Player` và `Playlists` (không đổi hành vi), vitest, kiểm tay.
3. Giới hạn dung lượng và định dạng (mp3, m4a, m4b), dọn `storage/tmp`.
4. Migration `003_thu_phong.sql`, lọc `kind = 'music'` ở mọi danh sách cũ, kiểm thử hồi quy nhạc.
5. Endpoint thể loại và sách, kiểm quyền, test backend.
6. Trình phát chế độ sách: nút ±15 giây, tốc độ, MediaSession.
7. Lưu và khôi phục vị trí (`book_progress`), `bookmark.ts` và test.
8. Màn hình Thư phòng: giá sách, chi tiết sách, mục con trong Thư viện.
9. Tải chương sách: chọn sách và thứ tự, gán thể loại.
10. Kiểm tay trên điện thoại và máy tính, sau đó mới `npm run pack` và deploy khi chủ app đồng ý.

## 11b. Phân công khi triển khai

**Claude (người điều phối):** lập kế hoạch từng bước, viết và kiểm các phần khó: dữ liệu, quyền, lưu vị trí, migration, upload, storage. Đọc diff của các file này trước khi commit.

**agy (Antigravity CLI):** làm các việc đơn giản, lặp lại, có thể kiểm bằng test: thêm biến CSS theo bảng màu, sinh bộ test cho từng endpoint, nối lại các nút và nhãn giống nhau, sửa chính tả và copy, viết lại nhiều file theo một mẫu.
- Chạy qua `tools\agy.ps1` (nằm trong `C:\Users\Bao\Desktop\Web\tools\`). Script này không dùng thư mục chính, mà chạy trên một bản sao làm việc (git worktree). Trước khi dùng cho Nhac-co-phong, cần kiểm tra script có chạy được với repo này không, vì script hiện chỉ chặn thư mục Web.
- Chạy nền, không hỏi lại liên tục. Claude xem tóm tắt test và `git diff --stat`; chỉ đọc diff chi tiết với file nhạy cảm (đăng nhập, upload, storage, migration).
- Tối đa 3 vòng sửa. Sửa nhỏ (1 đến 2 dòng) thì Claude tự làm.
- Commit chỉ khi test xanh, và không commit trên `main` trực tiếp.

**Chuyên gia UI cổ phong Trung Hoa (người giám sát):** không viết code. Đối chiếu mọi màn hình Thư phòng với bảng màu, kiểu chữ, khoảng cách và các quy tắc ở mục 8, cùng quy tắc chuyển động của skill emil-design-eng. Mỗi màn hình có một lượt duyệt riêng trước khi merge: chụp màn hình ở 375px và 1440px, xem tương phản, cỡ chữ, vùng bấm, trạng thái rỗng và đang tải. Chuyên gia viết nhận xét dạng bảng Trước/Sau, và cần đạt trước khi chuyển sang bước kế.

**Điểm kiểm soát:** sau mỗi bước trong mục 11, có một lượt duyệt của chuyên gia UI (nếu có giao diện) và kiểm test của Claude. Không bước nào được đi tiếp khi chưa qua cả hai.

## 12. Ngoài phạm vi (bản đầu)

Chia sẻ sách cho thành viên, bình luận, đồng bộ hàng đợi giữa các máy, sách có nhiều thể loại, phân cấp thể loại, tải tiếp khi đứt mạng.
