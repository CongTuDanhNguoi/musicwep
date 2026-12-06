#!/usr/bin/env bash
# Chạy thật qua curl, cần: docker compose up -d --build. Dùng: bash tools/smoke.sh
set -u
cd "$(dirname "$0")/.."
B=http://localhost:8080/api
H='X-Requested-With: fetch'
T=$(mktemp -d)
fail=0
want() { # tên, mã mong đợi, mã thật
  if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1 (muốn $2, được $3)"; fail=1; fi
}
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }

# Chạy lại nhiều lần không bị chặn bởi giới hạn đoán mã
docker compose exec -T db mariadb -uncp -pncp-dev nhaccophong -e 'DELETE FROM login_attempts'
U1=a$RANDOM; U2=b$RANDOM
INV1=$(docker compose exec -T api php tools/tao-ma-moi.php 1 1 | tr -d '\r\n')
INV2=$(docker compose exec -T api php tools/tao-ma-moi.php 1 1 | tr -d '\r\n')

# file thử: 8 khung mp3 và một ảnh png nhỏ
docker compose exec -T api php -r '
 file_put_contents("/tmp/t.mp3", str_repeat("\xFF\xFB\x90\x64".str_repeat("\0",413), 8));
 $i=imagecreatetruecolor(50,50); imagepng($i,"/tmp/t.png");'
docker compose cp api:/tmp/t.mp3 $T/t.mp3 >/dev/null 2>&1
docker compose cp api:/tmp/t.png $T/t.png >/dev/null 2>&1
echo "<?php echo 1;" > $T/x.mp3

want "chưa đăng nhập: /me 401" 401 "$(code $B/me)"
want "thiếu header chống CSRF: 403" 403 "$(code -X POST -d '{}' $B/auth/login)"
want "mã mời sai: 422" 422 "$(code -H "$H" -H 'Content-Type: application/json' -d "{\"username\":\"$U1\",\"password\":\"matkhau123\",\"invite\":\"SAISAISAI1\"}" $B/auth/register)"
want "đăng ký bằng mã mời: 201" 201 "$(code -c $T/j1 -H "$H" -H 'Content-Type: application/json' -d "{\"username\":\"$U1\",\"password\":\"matkhau123\",\"invite\":\"$INV1\"}" $B/auth/register)"
want "dùng lại mã đã hết lượt: 422" 422 "$(code -H "$H" -H 'Content-Type: application/json' -d "{\"username\":\"x$U1\",\"password\":\"matkhau123\",\"invite\":\"$INV1\"}" $B/auth/register)"
want "người 2 đăng ký: 201" 201 "$(code -c $T/j2 -H "$H" -H 'Content-Type: application/json' -d "{\"username\":\"$U2\",\"password\":\"matkhau123\",\"invite\":\"$INV2\"}" $B/auth/register)"
want "sai mật khẩu: 401" 401 "$(code -H "$H" -H 'Content-Type: application/json' -d "{\"username\":\"$U1\",\"password\":\"saisaisai\"}" $B/auth/login)"

want "file giả .mp3 bị từ chối: 422" 422 "$(code -b $T/j1 -H "$H" -F title=x -F rights=1 -F audio=@$T/x.mp3 $B/tracks/upload)"
want "thiếu ô quyền: 422" 422 "$(code -b $T/j1 -H "$H" -F title=x -F audio=@$T/t.mp3 $B/tracks/upload)"
R=$(curl -s -b $T/j1 -H "$H" -F 'title=Bai rieng tu' -F visibility=private -F rights=1 -F audio=@$T/t.mp3 -F cover=@$T/t.png $B/tracks/upload)
ID=$(echo "$R" | sed -n 's/.*"id":\([0-9]*\).*/\1/p')
[ -n "$ID" ] && echo "ok   đăng bài riêng tư có hình, id=$ID" || { echo "FAIL đăng bài: $R"; fail=1; ID=0; }
R2=$(curl -s -b $T/j1 -H "$H" -F 'title=Khong hinh' -F visibility=members -F rights=1 -F audio=@$T/t.mp3 $B/tracks/upload)
ID2=$(echo "$R2" | sed -n 's/.*"id":\([0-9]*\).*/\1/p')
[ -n "$ID2" ] && echo "ok   đăng bài công khai không hình, id=$ID2" || { echo "FAIL đăng bài 2: $R2"; fail=1; ID2=0; }

want "chủ phát được: 200" 200 "$(code -b $T/j1 $B/tracks/$ID/stream)"
want "chủ xem được hình: 200" 200 "$(code -b $T/j1 $B/tracks/$ID/cover)"
want "chưa đăng nhập phát: 401" 401 "$(code $B/tracks/$ID/stream)"
want "người khác phát bài riêng tư: 404" 404 "$(code -b $T/j2 $B/tracks/$ID/stream)"
want "người khác xem hình bài riêng tư: 404" 404 "$(code -b $T/j2 $B/tracks/$ID/cover)"
want "người khác phát bài công khai: 200" 200 "$(code -b $T/j2 $B/tracks/$ID2/stream)"
want "bài không hình: cover 404" 404 "$(code -b $T/j1 $B/tracks/$ID2/cover)"
want "Range trả 206" 206 "$(code -b $T/j1 -H 'Range: bytes=0-99' $B/tracks/$ID/stream)"
LEN=$(curl -s -b $T/j1 -H 'Range: bytes=10-19' $B/tracks/$ID/stream | wc -c | tr -d ' ')
want "Range 10-19 trả đúng 10 byte" 10 "$LEN"
want "Range quá cỡ: 416" 416 "$(code -b $T/j1 -H 'Range: bytes=999999-' $B/tracks/$ID/stream)"
want "người 2 không sửa được bài của người 1: 404" 404 "$(code -b $T/j2 -X PATCH -H "$H" -H 'Content-Type: application/json' -d '{"title":"hack"}' $B/tracks/$ID)"
want "người 2 không xóa được: 404" 404 "$(code -b $T/j2 -X DELETE -H "$H" $B/tracks/$ID)"

L1=$(curl -s -b $T/j1 $B/tracks)
L2=$(curl -s -b $T/j2 $B/tracks)
want "người 1 thấy bài riêng tư của mình" 1 "$(echo "$L1" | grep -c "\"id\":$ID,")"
want "người 2 KHÔNG thấy bài riêng tư của người 1" 0 "$(echo "$L2" | grep -c "\"id\":$ID,")"
want "người 2 thấy bài công khai" 1 "$(echo "$L2" | grep -c "\"id\":$ID2,")"

# --- playlist ---
J='Content-Type: application/json'
PL=$(curl -s -b $T/j2 -H "$H" -H "$J" -d '{"name":"Dem mua"}' $B/playlists | sed -n 's/.*"id":\([0-9]*\).*/\1/p')
[ -n "$PL" ] && echo "ok   tạo playlist, id=$PL" || { echo "FAIL tạo playlist"; fail=1; PL=0; }
want "thêm bài riêng tư của người khác vào playlist: 404" 404 "$(code -b $T/j2 -X PUT -H "$H" -H "$J" -d "{\"track_ids\":[$ID]}" $B/playlists/$PL/tracks)"
want "thêm bài công khai vào playlist: 200" 200 "$(code -b $T/j2 -X PUT -H "$H" -H "$J" -d "{\"track_ids\":[$ID2]}" $B/playlists/$PL/tracks)"
want "người 1 không đọc được playlist người 2: 404" 404 "$(code -b $T/j1 $B/playlists/$PL)"
want "chủ playlist đổi tên: 200" 200 "$(code -b $T/j2 -X PATCH -H "$H" -H "$J" -d '{"name":"Dem nang"}' $B/playlists/$PL)"
want "chủ đổi bài sang riêng tư: 200" 200 "$(code -b $T/j1 -X PATCH -H "$H" -H "$J" -d '{"visibility":"private"}' $B/tracks/$ID2)"
GOT=$(curl -s -b $T/j2 $B/playlists/$PL | grep -o '"available":false' | wc -l | tr -d ' ')
want "bài đổi sang riêng tư hiện 'không khả dụng' trong playlist" 1 "$GOT"
want "bài đó không phát được nữa: 404" 404 "$(code -b $T/j2 $B/tracks/$ID2/stream)"
want "xóa playlist: 200" 200 "$(code -b $T/j2 -X DELETE -H "$H" $B/playlists/$PL)"
# --- lịch sử ---
want "ghi lịch sử bài riêng tư của người khác: 404" 404 "$(code -b $T/j2 -H "$H" -H "$J" -d "{\"track_id\":$ID}" $B/history)"
want "ghi lịch sử bài của mình: 201" 201 "$(code -b $T/j1 -H "$H" -H "$J" -d "{\"track_id\":$ID}" $B/history)"
want "lịch sử có 1 dòng" 1 "$(curl -s -b $T/j1 $B/history | grep -o '"history_id"' | wc -l | tr -d ' ')"
want "xóa hết lịch sử: 200" 200 "$(code -b $T/j1 -X DELETE -H "$H" $B/history)"
want "lịch sử trống" 0 "$(curl -s -b $T/j1 $B/history | grep -o '"history_id"' | wc -l | tr -d ' ')"
# --- admin ---
ADM=adm$RANDOM
docker compose exec -T api php tools/tao-admin.php $ADM "Admin" matkhauadmin1 >/dev/null
want "thành viên thường vào /admin/users: 403" 403 "$(code -b $T/j1 $B/admin/users)"
want "đăng nhập admin: 200" 200 "$(code -c $T/j3 -H "$H" -H "$J" -d "{\"username\":\"$ADM\",\"password\":\"matkhauadmin1\"}" $B/auth/login)"
want "admin xem danh sách thành viên: 200" 200 "$(code -b $T/j3 $B/admin/users)"
want "admin xem thống kê: 200" 200 "$(code -b $T/j3 $B/admin/stats)"
want "admin KHÔNG nghe được bài riêng tư của người khác: 404" 404 "$(code -b $T/j3 $B/tracks/$ID/stream)"
want "admin ẩn bài: 200" 200 "$(code -b $T/j3 -X PATCH -H "$H" -H "$J" -d '{"hidden":true}' $B/admin/tracks/$ID)"
want "bài bị ẩn thì chủ cũng không phát được: 404" 404 "$(code -b $T/j1 $B/tracks/$ID/stream)"
want "admin tạo mã mời: 201" 201 "$(code -b $T/j3 -X POST -H "$H" -H "$J" -d '{"max_uses":2,"days":3}' $B/admin/invites)"
UID2=$(curl -s -b $T/j3 $B/admin/users | python -c 'import sys,json; print([u["id"] for u in json.load(sys.stdin) if u["username"]=="'$U2'"][0])')
TMP=$(curl -s -b $T/j3 -X PATCH -H "$H" -H "$J" -d '{"reset_password":true}' $B/admin/users/$UID2 | sed -n 's/.*"temp_password":"\([^"]*\)".*/\1/p')
want "admin đặt lại mật khẩu, người 2 đăng nhập bằng mật khẩu tạm: 200" 200 "$(code -H "$H" -H "$J" -d "{\"username\":\"$U2\",\"password\":\"$TMP\"}" $B/auth/login)"
want "admin khóa người 2: 200" 200 "$(code -b $T/j3 -X PATCH -H "$H" -H "$J" -d '{"is_active":false}' $B/admin/users/$UID2)"
want "người 2 bị khóa không vào được: 401" 401 "$(code -b $T/j2 $B/me)"
ADMID=$(curl -s -b $T/j3 $B/me | sed -n 's/.*"id":\([0-9]*\).*/\1/p')
want "admin không tự khóa mình: 422" 422 "$(code -b $T/j3 -X PATCH -H "$H" -H "$J" -d '{"is_active":false}' $B/admin/users/$ADMID)"
# bài bị ẩn: chủ không xóa được nhưng admin xóa được
want "admin xóa bài: 200" 200 "$(code -b $T/j3 -X DELETE -H "$H" $B/admin/tracks/$ID)"

want "chủ xóa bài: 200" 200 "$(code -b $T/j1 -X DELETE -H "$H" $B/tracks/$ID2)"
want "bài đã xóa không phát được: 404" 404 "$(code -b $T/j1 $B/tracks/$ID2/stream)"
want "đăng xuất: 200" 200 "$(code -b $T/j1 -X POST -H "$H" $B/auth/logout)"

rm -rf "$T"
[ $fail = 0 ] && echo "TẤT CẢ ĐẠT" || echo "CÓ LỖI"
exit $fail
