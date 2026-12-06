<?php
declare(strict_types=1);

function handle_register(): never
{
    $b = body_json();
    $username = strtolower(trim((string) ($b['username'] ?? '')));
    $display = trim((string) ($b['display_name'] ?? ''));
    $password = (string) ($b['password'] ?? '');
    $invite = trim((string) ($b['invite'] ?? ''));

    // Đoán mã mời cũng bị chặn như đoán mật khẩu.
    check_attempts('register');

    if (!valid_username($username)) {
        throw new ApiError('bad_username', 422);
    }
    if ($display === '' || mb_strlen($display) > 40) {
        $display = $username;
    }
    if (mb_strlen($password) < 8) {
        throw new ApiError('weak_password', 422);
    }

    $pdo = db();
    $pdo->beginTransaction();
    try {
        $st = $pdo->prepare('SELECT id, max_uses, used_count, expires_at, revoked FROM invite_codes WHERE code = ? FOR UPDATE');
        $st->execute([$invite]);
        $c = $st->fetch();
        $ok = $c && !$c['revoked'] && $c['used_count'] < $c['max_uses']
            && ($c['expires_at'] === null || strtotime($c['expires_at']) > time());
        if (!$ok) {
            $pdo->rollBack();
            record_attempt('register');
            throw new ApiError('invite_invalid', 422);
        }
        $st = $pdo->prepare('SELECT 1 FROM users WHERE username = ?');
        $st->execute([$username]);
        if ($st->fetch()) {
            $pdo->rollBack();
            throw new ApiError('username_taken', 422);
        }
        $pdo->prepare('INSERT INTO users (username, display_name, password_hash) VALUES (?, ?, ?)')
            ->execute([$username, $display, password_hash($password, PASSWORD_DEFAULT)]);
        $uid = (int) $pdo->lastInsertId();
        $pdo->prepare('UPDATE invite_codes SET used_count = used_count + 1 WHERE id = ?')->execute([$c['id']]);
        $pdo->commit();
    } catch (ApiError $e) {
        throw $e;
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }

    start_session();
    session_regenerate_id(true);
    $_SESSION['uid'] = $uid;
    json_out(current_user(), 201);
}

function handle_login(): never
{
    $b = body_json();
    $username = strtolower(trim((string) ($b['username'] ?? '')));
    $password = (string) ($b['password'] ?? '');

    check_attempts($username);

    $st = db()->prepare('SELECT id, password_hash, is_active FROM users WHERE username = ?');
    $st->execute([$username]);
    $u = $st->fetch();
    if (!$u || !$u['is_active'] || !password_verify($password, $u['password_hash'])) {
        record_attempt($username);
        throw new ApiError('bad_credentials', 401);
    }

    start_session();
    session_regenerate_id(true);
    $_SESSION['uid'] = (int) $u['id'];
    db()->prepare('UPDATE users SET last_login_at = NOW() WHERE id = ?')->execute([$u['id']]);
    json_out(current_user());
}

function handle_logout(): never
{
    start_session();
    $_SESSION = [];
    session_destroy();
    json_out(['ok' => true]);
}

function handle_me(): never
{
    json_out(require_user());
}
