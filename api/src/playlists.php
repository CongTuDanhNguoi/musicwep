<?php
declare(strict_types=1);

const MAX_PLAYLIST_TRACKS = 500;

function own_playlist(int $id, int $uid): array
{
    $st = db()->prepare('SELECT * FROM playlists WHERE id = ? AND owner_id = ?');
    $st->execute([$id, $uid]);
    return $st->fetch() ?: throw new ApiError('not_found', 404);
}

function handle_playlists_list(): never
{
    $u = require_user();
    $st = db()->prepare('SELECT p.id, p.name, COUNT(pt.track_id) AS n
                         FROM playlists p LEFT JOIN playlist_tracks pt ON pt.playlist_id = p.id
                         WHERE p.owner_id = ? GROUP BY p.id, p.name ORDER BY p.created_at DESC, p.id DESC');
    $st->execute([$u['id']]);
    json_out(array_map(static fn(array $r): array => ['id' => (int) $r['id'], 'name' => $r['name'], 'count' => (int) $r['n']], $st->fetchAll()));
}

function handle_playlist_create(): never
{
    $u = require_user();
    $name = trim((string) (body_json()['name'] ?? ''));
    if (!valid_name($name, 80)) {
        throw new ApiError('bad_name', 422);
    }
    db()->prepare('INSERT INTO playlists (owner_id, name) VALUES (?, ?)')->execute([$u['id'], $name]);
    json_out(['id' => (int) db()->lastInsertId()], 201);
}

// Bài không còn xem được (chủ đổi sang riêng tư, bị ẩn, đã xóa) vẫn giữ chỗ nhưng chỉ báo "không khả dụng".
function handle_playlist_get(int $id): never
{
    $u = require_user();
    $p = own_playlist($id, (int) $u['id']);
    $st = db()->prepare('SELECT t.*, u.display_name AS owner_name
                         FROM playlist_tracks pt JOIN tracks t ON t.id = pt.track_id JOIN users u ON u.id = t.owner_id
                         WHERE pt.playlist_id = ? ORDER BY pt.position');
    $st->execute([$id]);
    $items = array_map(static function (array $r) use ($u): array {
        return track_visible($r, (int) $u['id'])
            ? ['id' => (int) $r['id'], 'available' => true, 'track' => track_public($r, (int) $u['id'])]
            : ['id' => (int) $r['id'], 'available' => false, 'track' => null];
    }, $st->fetchAll());
    json_out(['id' => (int) $p['id'], 'name' => $p['name'], 'items' => $items]);
}

function handle_playlist_patch(int $id): never
{
    $u = require_user();
    own_playlist($id, (int) $u['id']);
    $name = trim((string) (body_json()['name'] ?? ''));
    if (!valid_name($name, 80)) {
        throw new ApiError('bad_name', 422);
    }
    db()->prepare('UPDATE playlists SET name = ? WHERE id = ?')->execute([$name, $id]);
    json_out(['ok' => true]);
}

function handle_playlist_delete(int $id): never
{
    $u = require_user();
    own_playlist($id, (int) $u['id']);
    db()->prepare('DELETE FROM playlists WHERE id = ?')->execute([$id]);
    json_out(['ok' => true]);
}

// Gửi cả danh sách theo thứ tự mới. Chỉ nhận bài đang xem được, hoặc bài đã có sẵn trong playlist.
function handle_playlist_set_tracks(int $id): never
{
    $u = require_user();
    own_playlist($id, (int) $u['id']);
    $raw = body_json()['track_ids'] ?? null;
    if (!is_array($raw) || count($raw) > MAX_PLAYLIST_TRACKS) {
        throw new ApiError('bad_request', 422);
    }
    $ids = [];
    foreach ($raw as $v) {
        if (!is_int($v) || $v < 1) {
            throw new ApiError('bad_request', 422);
        }
        $ids[$v] = $v;
    }
    $ids = array_values($ids);

    $pdo = db();
    $st = $pdo->prepare('SELECT track_id FROM playlist_tracks WHERE playlist_id = ?');
    $st->execute([$id]);
    $existing = array_map('intval', $st->fetchAll(PDO::FETCH_COLUMN));
    foreach ($ids as $tid) {
        if (in_array($tid, $existing, true)) {
            continue;
        }
        $st = $pdo->prepare('SELECT * FROM tracks WHERE id = ?');
        $st->execute([$tid]);
        $t = $st->fetch();
        if (!$t || !track_visible($t, (int) $u['id'])) {
            throw new ApiError('not_found', 404);
        }
    }
    $pdo->beginTransaction();
    try {
        $pdo->prepare('DELETE FROM playlist_tracks WHERE playlist_id = ?')->execute([$id]);
        $ins = $pdo->prepare('INSERT INTO playlist_tracks (playlist_id, track_id, position) VALUES (?, ?, ?)');
        foreach ($ids as $pos => $tid) {
            $ins->execute([$id, $tid, $pos]);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
    json_out(['ok' => true]);
}
