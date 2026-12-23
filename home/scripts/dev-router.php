<?php
// Local preview of compu.tr's landing page (home/public) with the headers of public/_headers:
//   php -S localhost:8097 home/scripts/dev-router.php
// The links and forwards to https://ide.compu.tr and https://3d.compu.tr point at the local previews of
// those sites instead: IDE_ORIGIN (default http://localhost:8092, scripts/dev-router.php) and
// THREED_ORIGIN (default http://localhost:8095, 3d/scripts/dev-router.php).
$root = realpath(__DIR__ . '/../public');
$path = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
$ide = getenv('IDE_ORIGIN') ?: 'http://localhost:8092';
$three = getenv('THREED_ORIGIN') ?: 'http://localhost:8095';
header('Cache-Control: ' . ($path === '/sw.js' ? 'no-store' : 'no-cache'));
header('X-Content-Type-Options: nosniff');
if ($path === '/embed.js') {
    header('Cross-Origin-Resource-Policy: cross-origin');
    header('Access-Control-Allow-Origin: *');
} elseif (str_starts_with($path, '/embed/') || $path === '/embed') {
    header('Cross-Origin-Embedder-Policy: require-corp');
    header('Cross-Origin-Resource-Policy: cross-origin');
} else {
    header("Content-Security-Policy: frame-ancestors 'self'");
}
$file = realpath($root . $path);
if ($file && is_dir($file)) $file = realpath($file . '/index.html');
if (!$file && !str_contains(basename($path), '.')) $file = realpath($root . $path . '.html');
if (!$file || !str_starts_with($file, $root) || !is_file($file)) {
    http_response_code(404);
    $file = $root . '/404.html';
}
$ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
$types = ['html' => 'text/html; charset=utf-8', 'js' => 'text/javascript; charset=utf-8', 'css' => 'text/css; charset=utf-8',
    'svg' => 'image/svg+xml', 'json' => 'application/json', 'txt' => 'text/plain; charset=utf-8'];
header('Content-Type: ' . ($types[$ext] ?? 'application/octet-stream'));
$body = file_get_contents($file);
if ($ext === 'html' || $ext === 'js') $body = str_replace(['https://ide.compu.tr', 'https://3d.compu.tr'], [$ide, $three], $body);
echo $body;
return true;
