<?php
declare(strict_types=1);

const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const MAX_COVER_BYTES = 3 * 1024 * 1024;
const MAX_COVER_SIDE = 4000;
const USER_QUOTA_BYTES = 300 * 1024 * 1024;

function valid_username(string $s): bool
{
    return preg_match('/^[a-z0-9_]{3,20}$/', $s) === 1;
}

function valid_name(string $s, int $max): bool
{
    if (!mb_check_encoding($s, 'UTF-8')) {
        return false;
    }
    $n = mb_strlen(trim($s));
    return $n >= 1 && $n <= $max;
}

function valid_title(string $s): bool
{
    if (!mb_check_encoding($s, 'UTF-8')) {
        return false;
    }
    $n = mb_strlen(trim($s));
    return $n >= 1 && $n <= 120;
}

// Trả về mã lỗi, hoặc null nếu file là mp3 thật. Không tin đuôi tên hay Content-Type của trình duyệt.
function audio_error(string $path, string $origName): ?string
{
    $size = @filesize($path);
    if (!$size) {
        return 'audio_empty';
    }
    if ($size > MAX_AUDIO_BYTES) {
        return 'audio_too_large';
    }
    if (strtolower(pathinfo($origName, PATHINFO_EXTENSION)) !== 'mp3') {
        return 'audio_type';
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($path);
    return $mime === 'audio/mpeg' ? null : 'audio_type';
}

// Trả về mã lỗi, hoặc null nếu là ảnh jpg/png/webp hợp lệ.
function cover_error(string $path): ?string
{
    $size = @filesize($path);
    if (!$size) {
        return 'cover_empty';
    }
    if ($size > MAX_COVER_BYTES) {
        return 'cover_too_large';
    }
    $info = @getimagesize($path);
    if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
        return 'cover_type';
    }
    if ($info[0] > MAX_COVER_SIDE || $info[1] > MAX_COVER_SIDE) {
        return 'cover_too_large';
    }
    return null;
}

// Vẽ lại thành JPEG vuông 600x600 (cắt giữa): bỏ siêu dữ liệu và mã lạ nhúng trong ảnh.
function redraw_cover(string $src, string $dest): void
{
    $img = @imagecreatefromstring((string) file_get_contents($src));
    if (!$img) {
        throw new ApiError('cover_type', 422);
    }
    $w = imagesx($img);
    $h = imagesy($img);
    $side = min($w, $h);
    $out = imagecreatetruecolor(600, 600);
    imagecopyresampled($out, $img, 0, 0, intdiv($w - $side, 2), intdiv($h - $side, 2), 600, 600, $side, $side);
    imagejpeg($out, $dest, 85);
}
