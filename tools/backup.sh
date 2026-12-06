#!/usr/bin/env bash
# Sao lưu: dump MySQL + nén storage/audio và storage/covers, giữ 7 bản mới nhất.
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
trap 'rm -f "$CNF"' EXIT
printf '[client]\nuser=%s\npassword=%s\nhost=%s\n' "${DB_USER:?}" "${DB_PASS:?}" "$DB_HOST" > "$CNF"

mysqldump --defaults-extra-file="$CNF" --single-transaction "${DB_NAME:?}" | gzip > "$OUT/db-$STAMP.sql.gz"
tar -czf "$OUT/files-$STAMP.tar.gz" -C "$STORAGE_DIR" audio covers 2>/dev/null || true

# Giữ 7 bản mới nhất của mỗi loại.
for prefix in db files; do
  ls -1t "$OUT"/$prefix-* 2>/dev/null | tail -n +8 | xargs -r rm -f
done
echo "Đã sao lưu vào $OUT ($STAMP). Nhớ chép một bản ra khỏi hosting."
