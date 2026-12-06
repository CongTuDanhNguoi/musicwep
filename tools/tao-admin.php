<?php
// Tạo tài khoản admin đầu tiên. Chạy tay: php tools/tao-admin.php ten_dang_nhap "Tên hiển thị" mat_khau
declare(strict_types=1);
require __DIR__ . '/../api/src/core.php';
require __DIR__ . '/../api/src/validate.php';

if (PHP_SAPI !== 'cli') {
    exit(1);
}
[$_, $username, $display, $password] = $argv + [null, '', '', ''];
if (!valid_username($username) || mb_strlen($password) < 8) {
    fwrite(STDERR, "Dùng: php tools/tao-admin.php ten_dang_nhap \"Tên hiển thị\" mat_khau (từ 8 ký tự)\n");
    exit(1);
}
db()->prepare('INSERT INTO users (username, display_name, password_hash, is_admin) VALUES (?, ?, ?, 1)')
    ->execute([$username, $display ?: $username, password_hash($password, PASSWORD_DEFAULT)]);
echo "Đã tạo admin $username\n";
