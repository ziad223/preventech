<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');

$endpoint = isset($_GET['endpoint']) ? (string)$_GET['endpoint'] : '';
if ($endpoint === '' || strpos($endpoint, '/api/') !== 0 || strpos($endpoint, '..') !== false) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid API endpoint']);
    exit;
}

$queryParams = $_GET;
unset($queryParams['endpoint']);
$qs = http_build_query($queryParams);
$upstreamUrl = 'https://preventech-api.negm.workers.dev' . $endpoint . ($qs !== '' ? '?' . $qs : '');

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$reqHeaders = [
    'Origin: https://preventech.solutions',
    'Content-Type: application/json',
];
if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
    $reqHeaders[] = 'Authorization: ' . $_SERVER['HTTP_AUTHORIZATION'];
} elseif (function_exists('apache_request_headers')) {
    $allHdrs = apache_request_headers();
    if (!empty($allHdrs['Authorization'])) {
        $reqHeaders[] = 'Authorization: ' . $allHdrs['Authorization'];
    } elseif (!empty($allHdrs['authorization'])) {
        $reqHeaders[] = 'Authorization: ' . $allHdrs['authorization'];
    }
}

$body = file_get_contents('php://input');

if (function_exists('curl_init')) {
    $ch = curl_init($upstreamUrl);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $reqHeaders);
    curl_setopt($ch, CURLOPT_TIMEOUT, 20);
    if ($body !== false && $body !== '' && in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
    }
    $response = curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($response === false || $httpCode === 0) {
        http_response_code(502);
        echo json_encode(['ok' => false, 'error' => 'Upstream connection failed', 'detail' => $curlErr]);
        exit;
    }

    http_response_code($httpCode);
    echo $response;
    exit;
}

http_response_code(500);
echo json_encode(['ok' => false, 'error' => 'cURL extension is not enabled on server']);
