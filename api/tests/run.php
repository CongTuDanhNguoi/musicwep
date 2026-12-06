<?php
// Test không cần thư viện ngoài: php api/tests/run.php  (thoát mã 1 nếu có test hỏng)
declare(strict_types=1);
require __DIR__ . '/../src/core.php';
require __DIR__ . '/../src/validate.php';

$fail = 0;
function check(string $name, bool $ok): void
{
    global $fail;
    echo ($ok ? 'ok   ' : 'FAIL ') . $name . "\n";
    $fail += $ok ? 0 : 1;
}

// Quy tắc xem bài: chủ / thành viên khác / bị ẩn / đã xóa
$t = fn(array $o = []) => $o + ['owner_id' => 1, 'visibility' => 'private', 'hidden_by_admin' => 0, 'deleted_at' => null];
check('chủ thấy bài riêng tư', track_visible($t(), 1));
check('người khác KHÔNG thấy bài riêng tư', !track_visible($t(), 2));
check('người khác thấy bài công khai', track_visible($t(['visibility' => 'members']), 2));
check('bài bị admin ẩn thì chủ cũng không thấy', !track_visible($t(['hidden_by_admin' => 1]), 1));
check('bài đã xóa không ai thấy', !track_visible($t(['deleted_at' => '2026-01-01 00:00:00']), 1));
check('admin không tự thấy bài riêng tư của người khác', !track_visible($t(), 99));

// Tên đăng nhập, tiêu đề
check('username hợp lệ', valid_username('bao_01'));
check('username có chữ hoa bị chặn', !valid_username('Bao'));
check('username quá ngắn bị chặn', !valid_username('ab'));
check('username có khoảng trắng bị chặn', !valid_username('a b c'));
check('tiêu đề rỗng bị chặn', !valid_title('   '));
check('tiêu đề tiếng Việt 120 ký tự ok', valid_title(str_repeat('ề', 120)));
check('tiêu đề sai mã hóa UTF-8 bị chặn', !valid_title("\xE0i"));
check('tiêu đề 121 ký tự bị chặn', !valid_title(str_repeat('a', 121)));

// File âm thanh
$dir = sys_get_temp_dir();
$mk = function (string $bytes) use ($dir): string {
    $p = tempnam($dir, 'ncp');
    file_put_contents($p, $bytes);
    return $p;
};
$frame = "\xFF\xFB\x90\x64" . str_repeat("\0", 413);   // một khung MPEG layer 3, 128 kbps, 44.1 kHz
$mp3 = $mk(str_repeat($frame, 8));
check('mp3 thật được nhận', audio_error($mp3, 'a.mp3') === null);
check('đuôi sai bị chặn', audio_error($mp3, 'a.exe') === 'audio_type');
check('file rỗng bị chặn', audio_error($mk(''), 'a.mp3') === 'audio_empty');
check('văn bản đổi đuôi .mp3 bị chặn', audio_error($mk("xin chao day khong phai nhac\n"), 'a.mp3') === 'audio_type');
check('PHP đổi đuôi .mp3 bị chặn', audio_error($mk('<?php echo 1;'), 'a.mp3') === 'audio_type');
check('file quá lớn bị chặn', audio_error($mk(str_repeat('a', MAX_AUDIO_BYTES + 1)), 'a.mp3') === 'audio_too_large');

// Hình bìa
check('văn bản làm hình bìa bị chặn', cover_error($mk('hello')) === 'cover_type');
check('hình bìa rỗng bị chặn', cover_error($mk('')) === 'cover_empty');
if (function_exists('imagecreatetruecolor')) {
    $im = imagecreatetruecolor(300, 200);
    $png = tempnam($dir, 'ncp');
    imagepng($im, $png);
    check('png thật được nhận', cover_error($png) === null);
    $out = tempnam($dir, 'ncp');
    redraw_cover($png, $out);
    $info = getimagesize($out);
    check('hình bìa được vẽ lại thành jpeg 600x600', $info && $info[2] === IMAGETYPE_JPEG && $info[0] === 600 && $info[1] === 600);
} else {
    check('PHP có GD', false);
}

exit($fail ? 1 : 0);
