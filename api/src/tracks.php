<?php
declare(strict_types=1);

function track_row(int $id): array
{
    $st = db()->prepare('SELECT * FROM tracks WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch() ?: throw new ApiError('not_found', 404);
}

// Bài không xem được và bài không tồn tại cùng trả 404, để không lộ bài riêng tư.
function visible_track(int $id, int $uid): array
{
    $t = track_row($id);
    if (!track_visible($t, $uid)) {
        throw new ApiError('not_found', 404);
    }
    return $t;
}

// Dạng gửi ra ngoài của một bài. $r cần có các cột của tracks và owner_name.
function track_public(array $r, int $uid): array
{
    return [
        'id' => (int) $r['id'],
        'title' => $r['title'],
        'visibility' => $r['visibility'],
        'has_cover' => $r['cover_name'] !== null || !empty($r['has_cover']),
        'created_at' => $r['created_at'],
        'owner_name' => $r['owner_name'],
        'mine' => (int) $r['owner_id'] === $uid,
    ];
}

function handle_tracks_list(): never
{
    $u = require_user();
    $q = trim((string) ($_GET['q'] ?? ''));
    $sql = 'SELECT t.id, t.title, t.visibility, t.size_bytes, t.cover_name,
                   t.created_at, t.owner_id, u.display_name AS owner_name
            FROM tracks t JOIN users u ON u.id = t.owner_id
            WHERE t.deleted_at IS NULL AND t.hidden_by_admin = 0
              AND (t.owner_id = :uid OR t.visibility = \'members\')';
    $args = ['uid' => $u['id']];
    if ($q !== '') {
        $sql .= ' AND t.title LIKE :q';
        $args['q'] = '%' . addcslashes($q, '%_\\') . '%';
    }
    $st = db()->prepare($sql . ' ORDER BY t.created_at DESC, t.id DESC LIMIT 500');
    $st->execute($args);
    $rows = array_map(static fn(array $r): array => track_public($r, (int) $u['id']), $st->fetchAll());
    json_out($rows);
}

function handle_upload(): never
{
    $u = require_user();

    // Quá post_max_size thì PHP bỏ trống cả $_FILES lẫn $_POST.
    if (empty($_FILES) && empty($_POST) && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
        throw new ApiError('audio_too_large', 413);
    }
    $title = trim((string) ($_POST['title'] ?? ''));
    $vis = ($_POST['visibility'] ?? 'private') === 'members' ? 'members' : 'private';
    if (!valid_title($title)) {
        throw new ApiError('bad_title', 422);
    }
    if (($_POST['rights'] ?? '') !== '1') {
        throw new ApiError('rights_required', 422);
    }

    $a = $_FILES['audio'] ?? null;
    if (!$a || $a['error'] === UPLOAD_ERR_NO_FILE) {
        throw new ApiError('audio_missing', 422);
    }
    if ($a['error'] === UPLOAD_ERR_INI_SIZE || $a['error'] === UPLOAD_ERR_FORM_SIZE) {
        throw new ApiError('audio_too_large', 413);
    }
    if ($a['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($a['tmp_name'])) {
        throw new ApiError('upload_failed', 400);
    }
    if ($err = audio_error($a['tmp_name'], $a['name'])) {
        throw new ApiError($err, 422);
    }

    $c = $_FILES['cover'] ?? null;
    $hasCover = $c && $c['error'] !== UPLOAD_ERR_NO_FILE;
    if ($hasCover) {
        if ($c['error'] === UPLOAD_ERR_INI_SIZE || $c['error'] === UPLOAD_ERR_FORM_SIZE) {
            throw new ApiError('cover_too_large', 413);
        }
        if ($c['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($c['tmp_name'])) {
            throw new ApiError('upload_failed', 400);
        }
        if ($err = cover_error($c['tmp_name'])) {
            throw new ApiError($err, 422);
        }
    }

    $audioSize = (int) filesize($a['tmp_name']);
    $st = db()->prepare('SELECT COALESCE(SUM(size_bytes + cover_bytes), 0) FROM tracks WHERE owner_id = ? AND deleted_at IS NULL');
    $st->execute([$u['id']]);
    if ((int) $st->fetchColumn() + $audioSize + ($hasCover ? MAX_COVER_BYTES : 0) > USER_QUOTA_BYTES) {
        throw new ApiError('quota_exceeded', 413);
    }

    $audioDir = storage_dir() . '/audio';
    $coverDir = storage_dir() . '/covers';
    foreach ([$audioDir, $coverDir] as $d) {
        if (!is_dir($d) && !mkdir($d, 0775, true)) {
            throw new ApiError('storage_error', 500);
        }
    }

    $audioName = bin2hex(random_bytes(16)) . '.mp3';
    $coverName = null;
    $coverBytes = 0;
    try {
        if (!move_uploaded_file($a['tmp_name'], "$audioDir/$audioName")) {
            throw new ApiError('storage_error', 500);
        }
        if ($hasCover) {
            $coverName = bin2hex(random_bytes(16)) . '.jpg';
            redraw_cover($c['tmp_name'], "$coverDir/$coverName");
            $coverBytes = (int) filesize("$coverDir/$coverName");
        }
        db()->prepare('INSERT INTO tracks (owner_id, title, visibility, file_name, mime, size_bytes, cover_name, cover_bytes)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([$u['id'], $title, $vis, $audioName, 'audio/mpeg', $audioSize, $coverName, $coverBytes]);
    } catch (Throwable $e) {
        @unlink("$audioDir/$audioName");
        if ($coverName) {
            @unlink("$coverDir/$coverName");
        }
        throw $e;
    }
    json_out(['id' => (int) db()->lastInsertId()], 201);
}

function handle_track_patch(int $id): never
{
    $u = require_user();
    $t = track_row($id);
    if ((int) $t['owner_id'] !== (int) $u['id'] || $t['deleted_at'] !== null) {
        throw new ApiError('not_found', 404);
    }
    $b = body_json();
    $title = array_key_exists('title', $b) ? trim((string) $b['title']) : $t['title'];
    $vis = $b['visibility'] ?? $t['visibility'];
    if (!valid_title($title) || !in_array($vis, ['private', 'members'], true)) {
        throw new ApiError('bad_request', 422);
    }
    db()->prepare('UPDATE tracks SET title = ?, visibility = ? WHERE id = ?')->execute([$title, $vis, $id]);
    json_out(['ok' => true]);
}

function purge_track(array $t): void
{
    @unlink(storage_dir() . '/audio/' . $t['file_name']);
    if ($t['cover_name']) {
        @unlink(storage_dir() . '/covers/' . $t['cover_name']);
    }
    db()->prepare('UPDATE tracks SET deleted_at = NOW(), cover_name = NULL, cover_bytes = 0, size_bytes = 0 WHERE id = ?')->execute([$t['id']]);
}

// Xóa là xóa hẳn file khỏi đĩa (để trả lại hạn mức), giữ dòng trong DB đánh dấu đã xóa.
function handle_track_delete(int $id): never
{
    $u = require_user();
    $t = track_row($id);
    if ((int) $t['owner_id'] !== (int) $u['id'] || $t['deleted_at'] !== null) {
        throw new ApiError('not_found', 404);
    }
    purge_track($t);
    json_out(['ok' => true]);
}

function send_file_ranged(string $path, string $mime, string $cache): never
{
    if (!is_file($path)) {
        throw new ApiError('not_found', 404);
    }
    $size = filesize($path);
    $start = 0;
    $end = $size - 1;
    $status = 200;
    if (isset($_SERVER['HTTP_RANGE'])) {
        if (!preg_match('/^bytes=(\d*)-(\d*)$/', trim($_SERVER['HTTP_RANGE']), $m) || ($m[1] === '' && $m[2] === '')) {
            header("Content-Range: bytes */$size");
            http_response_code(416);
            exit;
        }
        if ($m[1] === '') {                 // bytes=-500: 500 byte cuối
            $start = max(0, $size - (int) $m[2]);
        } else {
            $start = (int) $m[1];
            if ($m[2] !== '') {
                $end = min($end, (int) $m[2]);
            }
        }
        if ($start > $end || $start >= $size) {
            header("Content-Range: bytes */$size");
            http_response_code(416);
            exit;
        }
        $status = 206;
        header("Content-Range: bytes $start-$end/$size");
    }
    http_response_code($status);
    header("Content-Type: $mime");
    header('Accept-Ranges: bytes');
    header('Content-Length: ' . ($end - $start + 1));
    header("Cache-Control: $cache");
    header('Content-Disposition: inline');

    $fh = fopen($path, 'rb');
    fseek($fh, $start);
    $left = $end - $start + 1;
    while ($left > 0 && !feof($fh)) {
        $chunk = fread($fh, min(65536, $left));
        if ($chunk === false) {
            break;
        }
        echo $chunk;
        $left -= strlen($chunk);
        flush();
    }
    fclose($fh);
    exit;
}

function handle_stream(int $id): never
{
    $u = require_user();
    // Nhả khóa phiên trước khi gửi file dài, nếu không mọi request khác của người này bị đứng chờ.
    session_write_close();
    $t = visible_track($id, (int) $u['id']);
    send_file_ranged(storage_dir() . '/audio/' . $t['file_name'], 'audio/mpeg', 'private, no-store');
}

function handle_cover(int $id): never
{
    $u = require_user();
    session_write_close();
    $t = visible_track($id, (int) $u['id']);
    if (!$t['cover_name']) {
        throw new ApiError('not_found', 404);
    }
    send_file_ranged(storage_dir() . '/covers/' . $t['cover_name'], 'image/jpeg', 'private, max-age=86400');
}
