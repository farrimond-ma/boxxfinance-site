<?php
// Address lookup for /tell-us-what-you-need. Passes what the visitor types to Ideal Postcodes
// using a key that only lives in config.php on the server ('ADDRESS_KEY').
//   ?q=10 downing st  -> {"hits":[{"id":"paf_1","text":"10 Downing Street, London, SW1A"}]}   (free)
//   ?id=paf_1         -> {"address":"10 Downing Street, London, SW1A 2AA"}                    (uses one paid lookup)
// Any failure returns an error status and the form lets the visitor type the address instead.

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function fail($code, $why) {
    http_response_code($code);
    echo json_encode(['error' => $why]);
    exit;
}

// Soft same-site check, as in chat.php. The limits below are what protect the credits.
$from = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
$host = strtolower((string)parse_url($from, PHP_URL_HOST));
if (!preg_match('/(^|\.)boxxfinance\.co\.uk$/', $host) && $host !== 'localhost') fail(403, 'Forbidden');
if ($_SERVER['REQUEST_METHOD'] !== 'GET') fail(405, 'Method not allowed');

$config = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : [];
$key = (string)($config['ADDRESS_KEY'] ?? '');
if ($key === '' || $key === 'CHANGE_ME') fail(503, 'Address lookup is not set up');

// Counts uses of $name in a fixed window. False once over the limit. If the count can't be kept,
// searching carries on but paid lookups stop ($strict).
function under_limit($name, $limit, $window, $strict) {
    $dir = sys_get_temp_dir() . '/boxx_address_limit';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    $fp = @fopen($dir . '/' . md5($name) . '.json', 'c+');
    if (!$fp) return !$strict;
    flock($fp, LOCK_EX);
    $d = json_decode((string)stream_get_contents($fp), true);
    if (!is_array($d) || time() - ($d['start'] ?? 0) >= $window) $d = ['start' => time(), 'count' => 0];
    $d['count']++;
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($d));
    flock($fp, LOCK_UN);
    fclose($fp);
    return $d['count'] <= $limit;
}

function ask($path, $key, $base) {
    $ch = curl_init($base . $path);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6, CURLOPT_CONNECTTIMEOUT => 3,
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $key, 'Accept: application/json'],
    ]);
    $body = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $json = json_decode((string)$body, true);
    if ($code !== 200 || !isset($json['result'])) {
        error_log('address.php: lookup failed, HTTP ' . $code . ', code ' . ($json['code'] ?? 'none'));
        fail(502, 'Address lookup is unavailable');
    }
    return $json['result'];
}

$base = $config['ADDRESS_API'] ?? 'https://api.ideal-postcodes.co.uk/v1';
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';

$id = (string)($_GET['id'] ?? '');
if ($id !== '') {
    if (!preg_match('/^[A-Za-z0-9_\-]{3,60}$/', $id)) fail(400, 'Bad id');
    if (!under_limit("pick|$ip", 15, 3600, true) || !under_limit('pick|all', (int)($config['ADDRESS_DAILY_MAX'] ?? 60), 86400, true)) fail(429, 'Limit reached');
    $r = ask('/autocomplete/addresses/' . rawurlencode($id) . '/gbr', $key, $base);
    $parts = array_filter([$r['line_1'] ?? '', $r['line_2'] ?? '', $r['line_3'] ?? '', $r['post_town'] ?? '']);
    $parts = array_map(fn($p) => trim((string)$p), $parts);
    if (!empty($r['post_town'])) $parts[array_key_last($parts)] = preg_replace_callback('/(?<=[ -])(On|Upon|Under|By|In|The|Le|Of|And|Next|Super)(?=[ -])/', fn($m) => strtolower($m[0]), ucwords(strtolower((string)$r['post_town']), " -"));
    echo json_encode(['address' => trim(implode(', ', $parts) . ', ' . ($r['postcode'] ?? ''), ', ')]);
    exit;
}

$q = trim((string)($_GET['q'] ?? ''));
if (strlen($q) < 4 || strlen($q) > 150) fail(400, 'Bad search');
if (!under_limit("type|$ip", 300, 3600, false)) fail(429, 'Limit reached');
$r = ask('/autocomplete/addresses?limit=8&query=' . rawurlencode($q), $key, $base);
$hits = [];
foreach (($r['hits'] ?? []) as $h) if (!empty($h['id']) && !empty($h['suggestion'])) $hits[] = ['id' => $h['id'], 'text' => $h['suggestion']];
echo json_encode(['hits' => $hits]);
