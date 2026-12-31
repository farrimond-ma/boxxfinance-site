<?php
// Boxx Finance bridging chatbot — backend proxy.
//
// Exists for one reason: the frontend must never hold the Anthropic API key
// (see docs/chatbot-brief.md item 26). This endpoint receives the visitor's
// message history + current page context, calls Anthropic server-side using
// a key that only ever lives in config.php on the server, and returns just
// the reply text plus a couple of lead-status flags — never the raw model
// output, never the key.
//
// Also does the actual lead delivery: when the model's own structured
// lead_data says the visitor has given enough to be a real lead, this file
// posts it straight to the same Google Sheet every other form on the site
// uses — server-side, so it happens even if the visitor closes the tab a
// second after typing their number.

header('Content-Type: application/json; charset=utf-8');

// Same-origin only. This is a soft check (Origin isn't sent on every
// same-origin request by every browser), not a security boundary on its
// own — paired with the rate limit below, not a replacement for it.
$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
if ($origin !== '' && strpos($origin, 'boxxfinance.co.uk') === false && strpos($origin, 'localhost') === false) {
    http_response_code(403);
    echo json_encode(['error' => 'Forbidden']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$configPath = __DIR__ . '/config.php';
if (!file_exists($configPath)) {
    http_response_code(500);
    echo json_encode(['error' => 'Chat is not configured yet.']);
    exit;
}
$config = require $configPath;
// The public phone number is set here, not read from config.php: that file only
// lives on the server, so it kept giving out the old number after a change.
// Keep in step with src/lib/contact.js.
$config['PHONE_NUMBER'] = '0333 006 8311';

require_once __DIR__ . '/prompt.php';

// ─── Rate limiting ────────────────────────────────────────────────────────
// File-based, per-IP, no database needed. Generous enough for genuine
// conversations (this is a sales chat, not a high-volume API), tight enough
// to bound cost if someone scripts requests at it. 40 requests/hour/IP.
function rateLimitOk($ip) {
    $dir = sys_get_temp_dir() . '/boxx_chat_ratelimit';
    if (!is_dir($dir)) { @mkdir($dir, 0700, true); }
    $file = $dir . '/' . md5($ip) . '.json';
    $now = time();
    $window = 3600;
    $limit = 40;

    $data = ['count' => 0, 'windowStart' => $now];
    $fp = @fopen($file, 'c+');
    if (!$fp) return true; // fail open — don't break chat if temp dir is unwritable
    flock($fp, LOCK_EX);
    $contents = stream_get_contents($fp);
    if ($contents) {
        $decoded = json_decode($contents, true);
        if ($decoded && $now - $decoded['windowStart'] < $window) {
            $data = $decoded;
        }
    }
    $data['count']++;
    $ok = $data['count'] <= $limit;
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($data));
    flock($fp, LOCK_UN);
    fclose($fp);
    return $ok;
}

$clientIp = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : 'unknown';
if (!rateLimitOk($clientIp)) {
    http_response_code(429);
    echo json_encode(['error' => 'Too many messages. Please try again shortly, or call ' . $config['PHONE_NUMBER'] . '.']);
    exit;
}

// ─── Parse and validate the request ──────────────────────────────────────
$raw = file_get_contents('php://input');
$body = json_decode($raw, true);
if (!$body || !isset($body['messages']) || !is_array($body['messages'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid request']);
    exit;
}

$messages = $body['messages'];
$pageContext = isset($body['pageContext']) ? $body['pageContext'] : null;

// Bound conversation size — both a cost guard and a sanity check. 40 turns
// (80 messages) is far beyond what this chat is designed for; if a real
// conversation runs that long it should already have converted or moved to
// a phone call.
if (count($messages) > 80) {
    http_response_code(400);
    echo json_encode(['error' => 'Conversation too long']);
    exit;
}

$anthropicMessages = [];
foreach ($messages as $m) {
    if (!isset($m['role'], $m['content']) || !in_array($m['role'], ['user', 'assistant'], true)) continue;
    // Cap individual message length defensively.
    $content = mb_substr((string) $m['content'], 0, 4000);
    $anthropicMessages[] = ['role' => $m['role'], 'content' => $content];
}
if (count($anthropicMessages) === 0) {
    http_response_code(400);
    echo json_encode(['error' => 'No valid messages']);
    exit;
}

$systemPrompt = buildSystemPrompt($config['PHONE_NUMBER'], $pageContext);

// ─── Call Anthropic ───────────────────────────────────────────────────────
$payload = json_encode([
    'model' => $config['MODEL'],
    'max_tokens' => 700, // headroom for reply + the lead_data JSON block
    'system' => $systemPrompt,
    'messages' => $anthropicMessages,
]);

$ch = curl_init('https://api.anthropic.com/v1/messages');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'x-api-key: ' . $config['ANTHROPIC_API_KEY'],
        'anthropic-version: 2023-06-01',
    ],
    CURLOPT_TIMEOUT => 30,
]);
$responseRaw = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

if ($curlError || $httpCode !== 200) {
    http_response_code(502);
    echo json_encode(['error' => 'Chat is temporarily unavailable. Please call ' . $config['PHONE_NUMBER'] . ' instead.']);
    exit;
}

$response = json_decode($responseRaw, true);
$modelText = '';
if (isset($response['content']) && is_array($response['content'])) {
    foreach ($response['content'] as $block) {
        if (isset($block['type']) && $block['type'] === 'text') {
            $modelText .= $block['text'];
        }
    }
}

// ─── Parse the <reply>/<lead_data> envelope ──────────────────────────────
$reply = '';
if (preg_match('/<reply>(.*?)<\/reply>/s', $modelText, $m)) {
    $reply = trim($m[1]);
} else {
    // Model didn't follow the format exactly (e.g. dropped the closing tag).
    // Strip out the lead_data block and any stray envelope tags so the raw
    // JSON never reaches the visitor, even in this fallback path.
    $fallback = preg_replace('/<lead_data>.*?<\/lead_data>/s', '', $modelText);
    $fallback = str_replace(['<reply>', '</reply>'], '', $fallback);
    $fallback = trim($fallback);
    $reply = $fallback !== '' ? $fallback : "Sorry, could you rephrase that?";
}

// House style: no em or en dashes in anything the visitor sees. The prompt asks for this,
// but the model still slips, so enforce it here. Numeric ranges become "to" ("65 to 70%"),
// any other dash becomes a comma, then tidy any doubled punctuation that leaves behind.
// A hyphen with spaces round it is the same dash in disguise, so it's treated the same; a
// hyphen at the start of a line is a list bullet and is left alone.
$reply = preg_replace('/(\d[kKmM%]?)\s*(?:[\x{2013}\x{2014}]|[ \t]-[ \t])\s*(£?\d)/u', '$1 to $2', $reply);
$reply = preg_replace('/^[ \t]*[\x{2013}\x{2014}][ \t]*/mu', '- ', $reply);
$reply = preg_replace('/[ \t]*[\x{2013}\x{2014}][ \t]*/u', ', ', $reply);
$reply = preg_replace('/(?<=\S)[ \t]+-[ \t]+(?=\S)/u', ', ', $reply);
$reply = preg_replace('/,\s*([.,;:!?])/u', '$1', $reply);

$leadData = null;
if (preg_match('/<lead_data>(.*?)<\/lead_data>/s', $modelText, $m)) {
    $leadData = json_decode(trim($m[1]), true);
}

$leadCaptured = false;
$leadQuality = $leadData['lead_quality'] ?? 'COLD';

if (is_array($leadData) && !empty($leadData['ready_to_submit'])) {
    $hasName = !empty($leadData['name']);
    $hasContact = !empty($leadData['telephone']) || !empty($leadData['email']);
    if ($hasName && $hasContact) {
        $leadCaptured = submitLead($leadData, $pageContext, $config['GOOGLE_SCRIPT_URL']);
        // CRM push is independent of the Sheet write above — if CRM_CHATBOT_URL
        // isn't configured yet (see docs/chatbot-crm-sync.md), this is a no-op,
        // not a failure. $leadCaptured (used for the UI confirmation banner)
        // reflects the Sheet write only.
        if (!empty($config['CRM_CHATBOT_URL'])) {
            // Include this turn's reply — $anthropicMessages only has the
            // conversation up to the visitor's latest message, not the
            // assistant's response that (usually) confirms the details back.
            $fullTranscript = array_merge($anthropicMessages, [['role' => 'assistant', 'content' => $reply]]);
            submitLeadToCrm($leadData, $pageContext, $fullTranscript, $config);
        }
    }
}

echo json_encode([
    'reply' => $reply,
    'leadCaptured' => $leadCaptured,
    'leadQuality' => $leadQuality,
]);
exit;

// ─── Deliver the lead to the same Sheet every other form uses ────────────
function submitLead($lead, $pageContext, $googleScriptUrl) {
    $summaryParts = [];
    // First, so the team sees when to call before anything else.
    if (!empty($lead['callback_time'])) {
        $summaryParts[] = 'CALLBACK REQUESTED: ' . $lead['callback_time'];
    }
    foreach ([
        'purpose', 'property_type', 'property_location', 'property_value',
        'purchase_price', 'loan_required', 'existing_mortgage', 'ltv_estimate',
        'exit_strategy', 'required_completion_date', 'term_required', 'borrower_type',
    ] as $field) {
        if (!empty($lead[$field])) {
            $label = ucwords(str_replace('_', ' ', $field));
            $summaryParts[] = "{$label}: {$lead[$field]}";
        }
    }
    if (!empty($lead['additional_information'])) {
        $summaryParts[] = 'Notes: ' . $lead['additional_information'];
    }
    if (!empty($lead['conversation_summary'])) {
        $summaryParts[] = 'Summary: ' . $lead['conversation_summary'];
    }
    $summaryParts[] = 'Lead quality: ' . ($lead['lead_quality'] ?? 'COLD');
    if ($pageContext && !empty($pageContext['url'])) {
        $summaryParts[] = 'Started chat on: ' . $pageContext['url'];
    }

    $params = [
        'name' => $lead['name'] ?? '',
        'email' => $lead['email'] ?? '',
        'phone' => $lead['telephone'] ?? '',
        'company' => $lead['company'] ?? '',
        'funding_type' => 'AI Chatbot (' . ($lead['finance_type'] ?? 'bridging') . ')',
        'funding_purpose' => implode(' | ', $summaryParts),
        'funding_amount' => $lead['loan_required'] ?? '',
        'property_value' => $lead['property_value'] ?? '',
        'source' => 'AI Chatbot',
    ];

    $ch = curl_init($googleScriptUrl);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query($params),
        CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
        CURLOPT_TIMEOUT => 15,
    ]);
    curl_exec($ch);
    $ok = curl_errno($ch) === 0;
    curl_close($ch);
    return $ok;
}

// ─── Deliver the lead + full transcript to the CRM directly ──────────────
// Separate from submitLead() above (which posts a one-line summary to the
// Sheet every other form uses) — this sends the structured fields AND the
// full back-and-forth conversation to a dedicated CRM endpoint, so an
// adviser can read exactly how the visitor described their situation
// instead of only a compressed summary. See docs/chatbot-crm-sync.md for
// the receiving-endpoint spec. Best-effort: failure here never blocks the
// chat response or the Sheet write above.
function submitLeadToCrm($lead, $pageContext, $transcript, $config) {
    $transcriptText = '';
    foreach ($transcript as $turn) {
        $speaker = $turn['role'] === 'user' ? 'Visitor' : 'Boxx AI';
        $transcriptText .= "{$speaker}: {$turn['content']}\n\n";
    }

    $params = [
        'intake_key' => $config['CRM_CHATBOT_KEY'] ?? '',
        'source' => 'AI Chatbot',
        'full_name' => $lead['name'] ?? '',
        'email' => $lead['email'] ?? '',
        'phone' => $lead['telephone'] ?? '',
        'company' => $lead['company'] ?? '',
        'finance_type' => $lead['finance_type'] ?? '',
        'purpose' => $lead['purpose'] ?? '',
        'property_type' => $lead['property_type'] ?? '',
        'property_location' => $lead['property_location'] ?? '',
        'property_value' => $lead['property_value'] ?? '',
        'purchase_price' => $lead['purchase_price'] ?? '',
        'loan_amount' => $lead['loan_required'] ?? '',
        'existing_mortgage' => $lead['existing_mortgage'] ?? '',
        'ltv_estimate' => $lead['ltv_estimate'] ?? '',
        'exit_strategy' => $lead['exit_strategy'] ?? '',
        'required_completion_date' => $lead['required_completion_date'] ?? '',
        'term_required' => $lead['term_required'] ?? '',
        'borrower_type' => $lead['borrower_type'] ?? '',
        'callback_time' => $lead['callback_time'] ?? '',
        // Also prefixed here so it's visible even where the CRM doesn't map callback_time.
        'additional_information' => trim((!empty($lead['callback_time']) ? 'CALLBACK REQUESTED: ' . $lead['callback_time'] . '. ' : '') . ($lead['additional_information'] ?? '')),
        'conversation_summary' => $lead['conversation_summary'] ?? '',
        'lead_quality' => $lead['lead_quality'] ?? 'COLD',
        'chat_transcript' => trim($transcriptText),
        'page_url' => $pageContext['url'] ?? '',
        'landing_page' => $pageContext['landingPage'] ?? '',
        'referrer' => substr((string)($pageContext['referrer'] ?? ''), 0, 300),
    ];

    $ch = curl_init($config['CRM_CHATBOT_URL']);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query($params),
        CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
        CURLOPT_TIMEOUT => 15,
    ]);
    curl_exec($ch);
    curl_close($ch);
}
