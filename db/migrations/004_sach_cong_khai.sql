-- Sách nói công khai cho thành viên, giống bài nhạc công khai. Chỉ thêm một cột, mặc định riêng tư.
SET NAMES utf8mb4;

ALTER TABLE playlists
  ADD COLUMN visibility ENUM('private','members') NOT NULL DEFAULT 'private' AFTER kind,
  ADD KEY idx_book_public (kind, visibility);
