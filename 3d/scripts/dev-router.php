<?php
// Local preview of 3d/public/ with the site's headers: php -S localhost:8093 3d/scripts/dev-router.php
// /__tests/<file> serves 3d/tests/ (the lesson test page). A second server on another port stands
// for a site that embeds the tool: php -S localhost:8094 3d/scripts/dev-router.php; its pages
// (/__tests/...) get COOP same-origin + COEP, as cakirefekan.com's.
$root = realpath(__DIR__ . '/../public');
$path = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
// Authoring an example model (local only, never on the site): a page on this server POSTs a scene
// to /__save/examples/<name>.json and it is written to public/examples/<name>.json.
if ($_SERVER['REQUEST_METHOD'] === 'POST' && preg_match('#^/__save/examples/([a-z0-9-]{1,40})\.json$#', $path, $m)) {
    $body = file_get_contents('php://input');
    if (strlen($body) > 4000000 || json_decode($body) === null) { http_response_code(400); echo 'bad'; return true; }
    @mkdir($root . '/examples', 0755, true);
    file_put_contents($root . '/examples/' . $m[1] . '.json', $body);
    echo 'saved';
    return true;
}
$embed = str_starts_with($path, '/embed/') || $path === '/embed';
if (str_starts_with($path, '/__tests/')) {
    header('Cross-Origin-Opener-Policy: same-origin');
    header('Cross-Origin-Embedder-Policy: require-corp');
    $root = realpath(__DIR__ . '/../tests');
    $path = substr($path, 8);
} elseif ($embed) {
    // the frame: shown in other sites, also in isolated ones (COEP needs CORP and COEP of it)
    header('Cross-Origin-Embedder-Policy: require-corp');
    header('Cross-Origin-Resource-Policy: cross-origin');
} elseif ($path === '/embed.js') {
    header('Cross-Origin-Resource-Policy: cross-origin');
    header('Access-Control-Allow-Origin: *');
} else {
    header('Cross-Origin-Resource-Policy: same-origin');
    if (!preg_match('#^/(app|core|vendor)/#', $path)) header("Content-Security-Policy: frame-ancestors 'self'");
}
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-cache');
$file = realpath($root . $path);
if ($file && is_dir($file)) $file = realpath($file . '/index.html');
if (!$file && !str_contains(basename($path), '.')) $file = realpath($root . $path . '.html');
if (!$file || !str_starts_with($file, $root) || !is_file($file)) {
    http_response_code(404);
    echo 'Not found';
    return true;
}
$types = ['html' => 'text/html; charset=utf-8', 'js' => 'text/javascript; charset=utf-8', 'mjs' => 'text/javascript; charset=utf-8',
    'css' => 'text/css; charset=utf-8', 'json' => 'application/json', 'wasm' => 'application/wasm', 'svg' => 'image/svg+xml',
    'png' => 'image/png', 'txt' => 'text/plain; charset=utf-8', 'ttf' => 'font/ttf'];
header('Content-Type: ' . ($types[strtolower(pathinfo($file, PATHINFO_EXTENSION))] ?? 'application/octet-stream'));
readfile($file);
return true;
