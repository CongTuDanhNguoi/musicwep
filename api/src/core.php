<?php
declare(strict_types=1);

// Cấu hình: api/config.php (trả về mảng) hoặc biến môi trường.
function cfg(string $key, ?string $default = null): string
{
    static $file = null;
    if ($file === null) {
        $p = __DIR__ . '/../config.php';
        $file = is_file($p) ? require $p : [];
    }
    $v = $file[$key] ?? getenv($key);
    if ($v === false || $v === null || $v === '') {
        if ($default === null) {
            throw new RuntimeException("Thiếu cấu hình $key");
        }
        return $default;
    }
    return (string) $v;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . cfg('DB_HOST', 'localhost') . ';dbname=' . cfg('DB_NAME') . ';charset=utf8mb4';
        $pdo = new PDO($dsn, cfg('DB_USER'), cfg('DB_PASS', ''), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    }
    return $pdo;
}

function storage_dir(): string
{
    return rtrim(cfg('STORAGE_DIR', __DIR__ . '/../../storage'), '/\\');
}

class ApiError extends Exception
{
    public function __construct(public string $errorCode, public int $status = 400)
    {
        parent::__construct($errorCode);
    }
}

function json_out(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function body_json(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) {
        return [];
    }
    $d = json_decode($raw, true);
    if (!is_array($d)) {
        throw new ApiError('bad_json', 400);
    }
    return $d;
}

// Quy tắc xem bài: một chỗ duy nhất. Dùng cho stream, cover và cả test.
function track_visible(array $t, int $uid): bool
{
    return $t['deleted_at'] === null
        && (int) $t['hidden_by_admin'] === 0
        && ((int) $t['owner_id'] === $uid || $t['visibility'] === 'members');
}

function client_ip(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
}

function is_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}

function start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    session_name('ncp');
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 24 * 30,
        'path' => '/',
        'secure' => is_https(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function current_user(): ?array
{
    start_session();
    $id = $_SESSION['uid'] ?? null;
    if (!$id) {
        return null;
    }
    $st = db()->prepare('SELECT id, username, display_name, is_admin FROM users WHERE id = ? AND is_active = 1');
    $st->execute([$id]);
    return $st->fetch() ?: null;
}

function require_user(): array
{
    $u = current_user();
    if (!$u) {
        throw new ApiError('unauthorized', 401);
    }
    return $u;
}

// Chặn đoán: quá 5 lần sai trong 15 phút theo cặp (IP, khóa) thì 429.
function check_attempts(string $key): void
{
    $st = db()->prepare('SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND username = ? AND at > (NOW() - INTERVAL 15 MINUTE)');
    $st->execute([client_ip(), $key]);
    if ((int) $st->fetchColumn() >= 5) {
        throw new ApiError('too_many_attempts', 429);
    }
}

function record_attempt(string $key): void
{
    db()->prepare('INSERT INTO login_attempts (ip, username) VALUES (?, ?)')->execute([client_ip(), $key]);
}
