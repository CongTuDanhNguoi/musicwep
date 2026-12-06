<?php
// Tạo mã mời (trang admin chưa làm). Chạy tay: php tools/tao-ma-moi.php [so_lan_dung] [so_ngay_het_han]
declare(strict_types=1);
require __DIR__ . '/../api/src/core.php';

if (PHP_SAPI !== 'cli') {
    exit(1);
}
$uses = max(1, (int) ($argv[1] ?? 1));
$days = (int) ($argv[2] ?? 7);
$code = strtoupper(substr(bin2hex(random_bytes(5)), 0, 10));
db()->prepare('INSERT INTO invite_codes (code, max_uses, expires_at) VALUES (?, ?, ?)')
    ->execute([$code, $uses, $days > 0 ? date('Y-m-d H:i:s', time() + $days * 86400) : null]);
echo $code . "\n";
