#!/usr/bin/env bash
# Sao lưu: dump MySQL + nén storage/audio, covers, avatars, bgm, marks và bgm.json, giữ 7 bản mới nhất.
# Chạy tay hoặc bằng cron mỗi đêm, ví dụ: 30 3 * * * /home/uXXXX/nhaccophong/tools/backup.sh
# Cần đặt biến (hoặc sửa tại đây): DB_HOST DB_NAME DB_USER DB_PASS STORAGE_DIR
set -euo pipefail

STORAGE_DIR="${STORAGE_DIR:?Chưa đặt STORAGE_DIR}"
DB_HOST="${DB_HOST:-localhost}"
OUT="$STORAGE_DIR/backups"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$OUT"

# Mật khẩu qua file tạm thay vì dòng lệnh, để không lộ trong danh sách tiến trình.
CNF="$(mktemp)"
# Tên file tạm riêng cho từng lần chạy, để chạy tay trùng giờ cron không ghi đè nhau.
PART="$OUT/.part-$STAMP-$$"
trap 'rm -f "$CNF" "$PART"-*' EXIT
printf '[client]\nuser=%s\npassword=%s\nhost=%s\n' "${DB_USER:?}" "${DB_PASS:?}" "$DB_HOST" > "$CNF"

# Ghi ra file .part rồi mới đổi tên: lỗi thì script dừng ở đây, không có bản hỏng và không xóa bản cũ.
mysqldump --defaults-extra-file="$CNF" --single-transaction "${DB_NAME:?}" | gzip > "$PART-db"
mkdir -p "$STORAGE_DIR/audio" "$STORAGE_DIR/covers" "$STORAGE_DIR/avatars" "$STORAGE_DIR/bgm" "$STORAGE_DIR/marks"
# tar trả mã 1 khi có file thay đổi lúc đang nén (có người tải lên): vẫn dùng được. Từ 2 trở lên mới là lỗi.
BGM=""; [ -f "$STORAGE_DIR/bgm.json" ] && BGM=bgm.json
tar -czf "$PART-files" -C "$STORAGE_DIR" audio covers avatars bgm marks $BGM || [ $? -eq 1 ]
mv "$PART-db" "$OUT/db-$STAMP.sql.gz"
mv "$PART-files" "$OUT/files-$STAMP.tar.gz"

# Giữ 7 bản mới nhất của mỗi loại.
for prefix in db files; do
  ls -1t "$OUT"/$prefix-* 2>/dev/null | tail -n +8 | xargs -r rm -f
done
echo "Đã sao lưu vào $OUT ($STAMP). Nhớ chép một bản ra khỏi hosting."
