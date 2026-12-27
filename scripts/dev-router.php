<?php
// Local preview of public/ with the headers the site needs (php -S localhost:8092 scripts/dev-router.php).
// Cross-origin isolation (COOP + COEP) lets the console use SharedArrayBuffer for real input.
// The same rules as public/_headers: the embedded editor (/embed/, /embed.js) may be shown in other
// sites; tests/embed-host*.html stands for such a site (no isolation of its own), tests/coop-host*.html
// for one that isolates its own pages (COOP same-origin + COEP, as cakirefekan.com's playgrounds): it
// gets the default headers below.
$root = realpath(__DIR__ . '/../public');
$path = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
$embed = str_starts_with($path, '/embed/') || $path === '/embed';
// /onizle: the preview of a project's web pages, with no isolation (public/_headers)
$preview = $path === '/onizle' || str_starts_with($path, '/onizle/');
if (!str_starts_with($path, '/__tests/embed-host') && !$preview) {
    // /embed/handoff: no COOP, so that the frame that opens it can post it programs (public/_headers)
    if (!str_starts_with($path, '/embed/handoff')) header('Cross-Origin-Opener-Policy: same-origin');
    header('Cross-Origin-Embedder-Policy: require-corp');
}
header('Cross-Origin-Resource-Policy: ' . ($embed || $path === '/embed.js' ? 'cross-origin' : 'same-origin'));
if ($embed) header('Document-Isolation-Policy: isolate-and-require-corp');
elseif ($path === '/embed.js') header('Access-Control-Allow-Origin: *');
else header("Content-Security-Policy: frame-ancestors 'self'");
header('Cache-Control: no-cache');
// conformance tests (tests/), local only: /__tests/<file>
if (str_starts_with($path, '/__tests/')) {
    $root = realpath(__DIR__ . '/../tests');
    $path = substr($path, 8);
}
$file = realpath($root . $path);
if ($file && is_dir($file)) {
    $file = realpath($file . '/index.html');
}
// /x serves x.html, as Cloudflare does (which answers /x.html with a redirect to /x)
if (!$file && !str_contains(basename($path), '.')) {
    $file = realpath($root . $path . '.html');
}
if (!$file || !str_starts_with($file, $root) || !is_file($file)) {
    http_response_code(404);
    $file = $root . '/404.html';
    if (!is_file($file)) { echo 'Not found'; return true; }
}
$types = ['html' => 'text/html; charset=utf-8', 'js' => 'text/javascript; charset=utf-8', 'mjs' => 'text/javascript; charset=utf-8',
    'css' => 'text/css; charset=utf-8', 'json' => 'application/json', 'webmanifest' => 'application/manifest+json', 'wasm' => 'application/wasm',
    'svg' => 'image/svg+xml', 'png' => 'image/png', 'ico' => 'image/x-icon', 'txt' => 'text/plain; charset=utf-8', 'java' => 'text/plain; charset=utf-8', 'c' => 'text/plain; charset=utf-8', 'h' => 'text/plain; charset=utf-8', 'py' => 'text/plain; charset=utf-8', 'zip' => 'application/zip'];
header('Content-Type: ' . ($types[strtolower(pathinfo($file, PATHINFO_EXTENSION))] ?? 'application/octet-stream'));
readfile($file);
return true;
