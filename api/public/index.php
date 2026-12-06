<?php
declare(strict_types=1);

require __DIR__ . '/../src/core.php';
require __DIR__ . '/../src/validate.php';
require __DIR__ . '/../src/auth.php';
require __DIR__ . '/../src/tracks.php';
require __DIR__ . '/../src/playlists.php';
require __DIR__ . '/../src/history.php';
require __DIR__ . '/../src/admin.php';

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('X-Robots-Tag: noindex, nofollow');

$method = $_SERVER['REQUEST_METHOD'];
$path = '/' . trim(preg_replace('#^/api#', '', parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/'), '/');

try {
    // Chặn CSRF: mọi yêu cầu đổi dữ liệu phải có header riêng, form từ trang khác không gửi được.
    if ($method !== 'GET' && $method !== 'HEAD' && ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') {
        throw new ApiError('csrf', 403);
    }

    $routes = [
        ['POST', '#^/auth/register$#', 'handle_register'],
        ['POST', '#^/auth/login$#', 'handle_login'],
        ['POST', '#^/auth/logout$#', 'handle_logout'],
        ['GET', '#^/me$#', 'handle_me'],
        ['GET', '#^/tracks$#', 'handle_tracks_list'],
        ['POST', '#^/tracks/upload$#', 'handle_upload'],
        ['PATCH', '#^/tracks/(\d+)$#', 'handle_track_patch'],
        ['DELETE', '#^/tracks/(\d+)$#', 'handle_track_delete'],
        ['GET', '#^/tracks/(\d+)/stream$#', 'handle_stream'],
        ['GET', '#^/tracks/(\d+)/cover$#', 'handle_cover'],
        ['GET', '#^/playlists$#', 'handle_playlists_list'],
        ['POST', '#^/playlists$#', 'handle_playlist_create'],
        ['GET', '#^/playlists/(\d+)$#', 'handle_playlist_get'],
        ['PATCH', '#^/playlists/(\d+)$#', 'handle_playlist_patch'],
        ['DELETE', '#^/playlists/(\d+)$#', 'handle_playlist_delete'],
        ['PUT', '#^/playlists/(\d+)/tracks$#', 'handle_playlist_set_tracks'],
        ['GET', '#^/history$#', 'handle_history_list'],
        ['POST', '#^/history$#', 'handle_history_add'],
        ['DELETE', '#^/history$#', 'handle_history_clear'],
        ['DELETE', '#^/history/(\d+)$#', 'handle_history_delete'],
        ['GET', '#^/admin/users$#', 'handle_admin_users'],
        ['PATCH', '#^/admin/users/(\d+)$#', 'handle_admin_user_patch'],
        ['GET', '#^/admin/invites$#', 'handle_admin_invites'],
        ['POST', '#^/admin/invites$#', 'handle_admin_invite_create'],
        ['DELETE', '#^/admin/invites/(\d+)$#', 'handle_admin_invite_revoke'],
        ['GET', '#^/admin/tracks$#', 'handle_admin_tracks'],
        ['PATCH', '#^/admin/tracks/(\d+)$#', 'handle_admin_track_patch'],
        ['DELETE', '#^/admin/tracks/(\d+)$#', 'handle_admin_track_delete'],
        ['GET', '#^/admin/stats$#', 'handle_admin_stats'],
    ];
    foreach ($routes as [$m, $re, $fn]) {
        if ($m === $method && preg_match($re, $path, $mt)) {
            $fn(...array_map('intval', array_slice($mt, 1)));
        }
    }
    throw new ApiError('not_found', 404);
} catch (ApiError $e) {
    json_out(['error' => $e->errorCode], $e->status);
} catch (Throwable $e) {
    error_log((string) $e);
    json_out(['error' => 'server_error'], 500);
}
