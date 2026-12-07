-- Thư phòng (sách nói). Chỉ thêm cột và bảng, không xóa gì. Dữ liệu cũ tự đúng nhờ DEFAULT.
-- Chạy một lần trên DB thật sau khi đã sao lưu (mysqldump).
SET NAMES utf8mb4;

ALTER TABLE tracks
  ADD COLUMN kind ENUM('music','audio') NOT NULL DEFAULT 'music' AFTER visibility,
  ADD COLUMN duration_sec INT UNSIGNED NULL,
  ADD KEY idx_kind (kind, deleted_at);

CREATE TABLE genres (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id INT UNSIGNED NOT NULL,
  name VARCHAR(40) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_owner_name (owner_id, name),
  CONSTRAINT fk_genre_owner FOREIGN KEY (owner_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE playlists
  ADD COLUMN kind ENUM('playlist','book') NOT NULL DEFAULT 'playlist' AFTER name,
  ADD COLUMN genre_id INT UNSIGNED NULL,
  ADD KEY idx_owner_kind (owner_id, kind),
  ADD CONSTRAINT fk_pl_genre FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE SET NULL;

-- Vị trí nghe dở của từng người, từng sách. Một dòng cho mỗi (người, sách).
CREATE TABLE book_progress (
  user_id INT UNSIGNED NOT NULL,
  playlist_id INT UNSIGNED NOT NULL,
  track_id INT UNSIGNED NOT NULL,
  position_sec DECIMAL(10,2) NOT NULL DEFAULT 0,
  speed DECIMAL(3,2) NOT NULL DEFAULT 1.00,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, playlist_id),
  CONSTRAINT fk_bp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_bp_pl FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
  CONSTRAINT fk_bp_track FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
