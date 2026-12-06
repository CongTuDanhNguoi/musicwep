<?php
declare(strict_types=1);

// Kiểm quyền ở API, không chỉ ẩn nút trên giao diện.
function require_admin(): array
{
    $u = require_user();
    if (!$u['is_admin']) {
        throw new ApiError('forbidden', 403);
    }
    return $u;
}

function handle_admin_users(): never
{
    require_admin();
    $rows = db()->query('SELECT u.id, u.username, u.display_name, u.is_admin, u.is_active, u.created_at, u.last_login_at,
                                (SELECT COUNT(*) FROM tracks t WHERE t.owner_id = u.id AND t.deleted_at IS NULL) AS track_count
                         FROM users u ORDER BY u.id')->fetchAll();
    json_out(array_map(static fn(array $r): array => [
        'id' => (int) $r['id'], 'username' => $r['username'], 'display_name' => $r['display_name'],
        'is_admin' => (bool) $r['is_admin'], 'is_active' => (bool) $r['is_active'],
        'created_at' => $r['created_at'], 'last_login_at' => $r['last_login_at'], 'track_count' => (int) $r['track_count'],
    ], $rows));
}

function handle_admin_user_patch(int $id): never
{
    $me = require_admin();
    $b = body_json();
    $st = db()->prepare('SELECT id FROM users WHERE id = ?');
    $st->execute([$id]);
    if (!$st->fetch()) {
        throw new ApiError('not_found', 404);
    }
    $touchesRole = array_key_exists('is_active', $b) || array_key_exists('is_admin', $b);
    if ($touchesRole && $id === (int) $me['id']) {
        throw new ApiError('cannot_change_self', 422);
    }
    $out = ['ok' => true];
    foreach (['is_active', 'is_admin'] as $col) {
        if (array_key_exists($col, $b)) {
            db()->prepare("UPDATE users SET $col = ? WHERE id = ?")->execute([$b[$col] ? 1 : 0, $id]);
        }
    }
    if (!empty($b['reset_password'])) {
        // Mật khẩu tạm chỉ hiện đúng một lần ở phản hồi này.
        $alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
        $tmp = '';
        for ($i = 0; $i < 12; $i++) {
            $tmp .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }
        db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($tmp, PASSWORD_DEFAULT), $id]);
        $out['temp_password'] = $tmp;
    }
    json_out($out);
}

function handle_admin_invites(): never
{
    require_admin();
    $rows = db()->query('SELECT id, code, max_uses, used_count, expires_at, revoked, created_at FROM invite_codes ORDER BY id DESC LIMIT 200')->fetchAll();
    json_out(array_map(static fn(array $r): array => [
        'id' => (int) $r['id'], 'code' => $r['code'], 'max_uses' => (int) $r['max_uses'], 'used_count' => (int) $r['used_count'],
        'expires_at' => $r['expires_at'], 'revoked' => (bool) $r['revoked'],
    ], $rows));
}

function handle_admin_invite_create(): never
{
    $me = require_admin();
    $b = body_json();
    $uses = max(1, min(100, (int) ($b['max_uses'] ?? 1)));
    $days = max(0, min(365, (int) ($b['days'] ?? 7)));
    $code = strtoupper(substr(bin2hex(random_bytes(5)), 0, 10));
    db()->prepare('INSERT INTO invite_codes (code, created_by, max_uses, expires_at) VALUES (?, ?, ?, ?)')
        ->execute([$code, $me['id'], $uses, $days > 0 ? date('Y-m-d H:i:s', time() + $days * 86400) : null]);
    json_out(['code' => $code], 201);
}

function handle_admin_invite_revoke(int $id): never
{
    require_admin();
    db()->prepare('UPDATE invite_codes SET revoked = 1 WHERE id = ?')->execute([$id]);
    json_out(['ok' => true]);
}

function handle_admin_tracks(): never
{
    require_admin();
    $rows = db()->query('SELECT t.id, t.title, t.visibility, t.size_bytes, t.cover_bytes, t.hidden_by_admin, t.created_at, u.display_name AS owner_name
                         FROM tracks t JOIN users u ON u.id = t.owner_id WHERE t.deleted_at IS NULL ORDER BY t.id DESC LIMIT 500')->fetchAll();
    json_out(array_map(static fn(array $r): array => [
        'id' => (int) $r['id'], 'title' => $r['title'], 'visibility' => $r['visibility'], 'owner_name' => $r['owner_name'],
        'bytes' => (int) $r['size_bytes'] + (int) $r['cover_bytes'], 'hidden' => (bool) $r['hidden_by_admin'], 'created_at' => $r['created_at'],
    ], $rows));
}

function handle_admin_track_patch(int $id): never
{
    require_admin();
    $t = track_row($id);
    if ($t['deleted_at'] !== null) {
        throw new ApiError('not_found', 404);
    }
    $hidden = !empty(body_json()['hidden']) ? 1 : 0;
    db()->prepare('UPDATE tracks SET hidden_by_admin = ? WHERE id = ?')->execute([$hidden, $id]);
    json_out(['ok' => true]);
}

function handle_admin_track_delete(int $id): never
{
    require_admin();
    $t = track_row($id);
    if ($t['deleted_at'] !== null) {
        throw new ApiError('not_found', 404);
    }
    purge_track($t);
    json_out(['ok' => true]);
}

function handle_admin_stats(): never
{
    require_admin();
    $pdo = db();
    $users = (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
    $tracks = (int) $pdo->query('SELECT COUNT(*) FROM tracks WHERE deleted_at IS NULL')->fetchColumn();
    $bytes = (int) $pdo->query('SELECT COALESCE(SUM(size_bytes + cover_bytes), 0) FROM tracks WHERE deleted_at IS NULL')->fetchColumn();
    $warn = (int) cfg('DISK_WARN_MB', '2000') * 1024 * 1024;
    json_out(['users' => $users, 'tracks' => $tracks, 'bytes_used' => $bytes, 'warn_bytes' => $warn, 'over_warning' => $bytes >= $warn]);
}
