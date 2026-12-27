<?php
// Local preview of learn/public/ with the site's headers: php -S localhost:8098 learn/scripts/dev-router.php
// Build first, with the local embeds: node learn/scripts/build.mjs --dev --watch (the IDE on :8092,
// php -S localhost:8092 scripts/dev-router.php; 3d on :8095, php -S localhost:8095 3d/scripts/dev-router.php).
$root = realpath(__DIR__ . '/../public');
if (!$root) { http_response_code(500); echo "learn/public yok: node learn/scripts/build.mjs --dev"; return true; }
$path = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
// as site/_headers: the pages are cross-origin isolated, so the embeds' frames are too
header('Cross-Origin-Opener-Policy: same-origin');
header('Cross-Origin-Embedder-Policy: require-corp');
header('Cross-Origin-Resource-Policy: same-origin');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-cache');
header("Content-Security-Policy: frame-ancestors 'self'");
$file = realpath($root . $path);
if ($file && is_dir($file)) {
    // as Workers' auto-trailing-slash: /a/b -> /a/b/
    if (!str_ends_with($path, '/')) { header('Location: ' . $path . '/', true, 307); return true; }
    $file = realpath($file . '/index.html');
}
if (!$file || !str_starts_with($file, $root) || !is_file($file)) {
    http_response_code(404);
    $file = $root . '/404.html';
}
$types = ['html' => 'text/html; charset=utf-8', 'js' => 'text/javascript; charset=utf-8', 'css' => 'text/css; charset=utf-8',
    'json' => 'application/json', 'svg' => 'image/svg+xml', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'webp' => 'image/webp'];
header('Content-Type: ' . ($types[strtolower(pathinfo($file, PATHINFO_EXTENSION))] ?? 'application/octet-stream'));
readfile($file);
return true;
