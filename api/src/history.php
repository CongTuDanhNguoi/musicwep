<?php
declare(strict_types=1);

function handle_history_list(): never
{
    $u = require_user();
    $st = db()->prepare('SELECT h.id AS history_id, h.played_at, t.*, u.display_name AS owner_name
                         FROM play_history h JOIN tracks t ON t.id = h.track_id JOIN users u ON u.id = t.owner_id
                         WHERE h.user_id = ? ORDER BY h.played_at DESC, h.id DESC LIMIT 200');
    $st->execute([$u['id']]);
    $out = [];
    foreach ($st->fetchAll() as $r) {
        if (track_visible($r, (int) $u['id'])) {
            $out[] = ['history_id' => (int) $r['history_id'], 'played_at' => $r['played_at'], 'track' => track_public($r, (int) $u['id'])];
        }
    }
    json_out($out);
}

// Client chỉ gọi khi đã nghe đủ 30 giây hoặc nửa bài. Server vẫn kiểm quyền xem bài.
function handle_history_add(): never
{
    $u = require_user();
    $tid = body_json()['track_id'] ?? null;
    if (!is_int($tid)) {
        throw new ApiError('bad_request', 422);
    }
    visible_track($tid, (int) $u['id']);
    db()->prepare('INSERT INTO play_history (user_id, track_id) VALUES (?, ?)')->execute([$u['id'], $tid]);
    json_out(['ok' => true], 201);
}

function handle_history_delete(int $id): never
{
    $u = require_user();
    db()->prepare('DELETE FROM play_history WHERE id = ? AND user_id = ?')->execute([$id, $u['id']]);
    json_out(['ok' => true]);
}

function handle_history_clear(): never
{
    $u = require_user();
    db()->prepare('DELETE FROM play_history WHERE user_id = ?')->execute([$u['id']]);
    json_out(['ok' => true]);
}
