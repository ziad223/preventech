<?php
declare(strict_types=1);

header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');

$endpoint = isset($_GET['endpoint']) ? (string)$_GET['endpoint'] : '';
if ($endpoint === '' || strpos($endpoint, '/api/') !== 0 || strpos($endpoint, '..') !== false) {
    header('Content-Type: application/json; charset=utf-8');
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid API endpoint'], JSON_UNESCAPED_UNICODE);
    exit;
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// =========================================================================
// Helper Utilities (Response, Auth, Storage, Validation)
// =========================================================================

function pt_json(int $status, array $payload): void {
    header('Content-Type: application/json; charset=utf-8');
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function pt_get_bearer_token(): string {
    $hdr = '';
    if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
        $hdr = (string)$_SERVER['HTTP_AUTHORIZATION'];
    } elseif (function_exists('apache_request_headers')) {
        $all = apache_request_headers();
        if (!empty($all['Authorization'])) {
            $hdr = (string)$all['Authorization'];
        } elseif (!empty($all['authorization'])) {
            $hdr = (string)$all['authorization'];
        }
    }
    if (preg_match('/^\s*Bearer\s+(.+?)\s*$/i', $hdr, $m)) {
        return $m[1];
    }
    return '';
}

function pt_storage_dir(): string {
    static $dir = null;
    if ($dir !== null) {
        return $dir;
    }

    // Prefer a private directory one level above document root; fallback to locked private_data/
    $aboveRoot = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'preventech_private';
    $candidates = [$aboveRoot, __DIR__ . DIRECTORY_SEPARATOR . 'private_data'];

    foreach ($candidates as $candidate) {
        if (!is_dir($candidate)) {
            @mkdir($candidate, 0750, true);
        }
        if (is_dir($candidate) && is_writable($candidate)) {
            $dir = $candidate;
            break;
        }
    }

    if ($dir === null) {
        $dir = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'preventech_private';
        @mkdir($dir, 0750, true);
    }

    // Harden private directory if inside web root
    $htaccessPath = $dir . DIRECTORY_SEPARATOR . '.htaccess';
    if (!file_exists($htaccessPath)) {
        @file_put_contents(
            $htaccessPath,
            "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Order allow,deny\n  Deny from all\n</IfModule>\n"
        );
    }
    $indexGuard = $dir . DIRECTORY_SEPARATOR . 'index.php';
    if (!file_exists($indexGuard)) {
        @file_put_contents($indexGuard, "<?php http_response_code(403); exit;");
    }

    $filesDir = $dir . DIRECTORY_SEPARATOR . 'files';
    if (!is_dir($filesDir)) {
        @mkdir($filesDir, 0750, true);
    }
    if (!file_exists($filesDir . DIRECTORY_SEPARATOR . '.htaccess')) {
        @file_put_contents($filesDir . DIRECTORY_SEPARATOR . '.htaccess', "Require all denied\nDeny from all\n");
    }

    return $dir;
}

function pt_verify_admin(): void {
    $token = pt_get_bearer_token();
    if ($token === '') {
        pt_json(401, ['ok' => false, 'error' => 'Unauthorized: Missing Admin API Key']);
    }

    $storage = pt_storage_dir();
    $cacheFile = $storage . DIRECTORY_SEPARATOR . 'auth_cache.json';
    $tokenHash = hash('sha256', $token);
    $now = time();

    if (file_exists($cacheFile)) {
        $raw = @file_get_contents($cacheFile);
        $cache = is_string($raw) ? json_decode($raw, true) : null;
        if (is_array($cache) && isset($cache[$tokenHash]) && (int)$cache[$tokenHash] > $now) {
            return;
        }
    }

    if (!function_exists('curl_init')) {
        pt_json(500, ['ok' => false, 'error' => 'cURL extension is not enabled on server']);
    }

    $ch = curl_init('https://preventech-api.negm.workers.dev/api/admin/bookings?limit=1');
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Origin: https://preventech.solutions',
        'Authorization: Bearer ' . $token,
    ]);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($httpCode !== 200) {
        pt_json(401, ['ok' => false, 'error' => 'Unauthorized: Invalid Admin API Key']);
    }

    $cacheData = [];
    if (file_exists($cacheFile)) {
        $existing = json_decode((string)@file_get_contents($cacheFile), true);
        if (is_array($existing)) {
            foreach ($existing as $h => $exp) {
                if ((int)$exp > $now) {
                    $cacheData[$h] = (int)$exp;
                }
            }
        }
    }
    $cacheData[$tokenHash] = $now + 300; // 5-minute verification cache
    @file_put_contents($cacheFile, json_encode($cacheData), LOCK_EX);
}

function pt_default_training_config(): array {
    return [
        'max_pdf_mb' => 5,
        'section' => [
            'title_ar' => 'فرص التدريب',
            'title_en' => 'Training Opportunities',
            'desc_ar' => 'انضم إلى برامج التدريب والتطوير المهني في PrevenTech واكتسب خبرة عملية في تطوير تقنيات الرعاية الصحية الذكية والذكاء الاصطناعي الطبي.',
            'desc_en' => 'Join PrevenTech’s professional training programs and gain hands-on experience building AI-driven Healthcare Technology & Digital Health innovations.',
            'banner_image' => '',
            'banner_title_ar' => 'بيئة ابتكار صحي متكاملة',
            'banner_title_en' => 'HealthTech Innovation Hub',
            'banner_desc_ar' => 'إشراف مباشر • مشاريع تقنية وطبية حقيقية • شهادات وتطوير مهني',
            'banner_desc_en' => 'Direct Mentorship • Real AI HealthTech Projects • Career Growth',
            'testimonials_title_ar' => 'ماذا يقول متدربونا؟',
            'testimonials_title_en' => 'What Our Trainees Say',
            'testimonials_sub_ar' => 'تجارب حقيقية لمتدربينا في برامج التدريب والتطوير داخل PrevenTech',
            'testimonials_sub_en' => 'Authentic experiences shared by our trainees across PrevenTech programs'
        ],
        'types' => [
            [
                'id' => 'TRTYPE-COOP',
                'name_en' => 'Cooperative Training',
                'name_ar' => 'التدريب التعاوني (COOP)',
                'active' => true,
                'sort_order' => 1
            ],
            [
                'id' => 'TRTYPE-SUMMER',
                'name_en' => 'Summer Training',
                'name_ar' => 'التدريب الصيفي',
                'active' => true,
                'sort_order' => 2
            ],
            [
                'id' => 'TRTYPE-GDP',
                'name_en' => 'Graduate Development Program (GDP)',
                'name_ar' => 'برنامج تطوير الخريجين (GDP)',
                'active' => true,
                'sort_order' => 3
            ]
        ]
    ];
}

function pt_make_id(string $prefix): string {
    return $prefix . '-' . strtoupper(bin2hex(random_bytes(4)));
}

function pt_read_json_body(): array {
    $raw = file_get_contents('php://input');
    if (!is_string($raw) || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

// =========================================================================
// Database Abstraction (PDO SQLite primary, Locked JSON automatic fallback)
// =========================================================================

class PtStore {
    private ?PDO $pdo = null;
    private string $dir;
    private string $jsonPath;

    public function __construct() {
        $this->dir = pt_storage_dir();
        $this->jsonPath = $this->dir . DIRECTORY_SEPARATOR . 'preventech_store.json';

        if (class_exists('PDO') && in_array('sqlite', PDO::getAvailableDrivers(), true)) {
            try {
                $dbPath = $this->dir . DIRECTORY_SEPARATOR . 'preventech.sqlite';
                $this->pdo = new PDO('sqlite:' . $dbPath, null, null, [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                ]);
                $this->pdo->exec('PRAGMA journal_mode = WAL;');
                $this->initSqliteSchema();
                return;
            } catch (Throwable $e) {
                $this->pdo = null;
            }
        }
        $this->ensureJsonFile();
    }

    private function initSqliteSchema(): void {
        $this->pdo->exec("
            CREATE TABLE IF NOT EXISTS training_config (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                config_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS training_applications (
                id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL,
                phone TEXT NOT NULL,
                university TEXT NOT NULL,
                major TEXT NOT NULL,
                gpa TEXT NOT NULL,
                training_type_id TEXT NOT NULL DEFAULT '',
                training_type TEXT NOT NULL,
                expected_start_date TEXT NOT NULL,
                training_duration TEXT NOT NULL,
                notes TEXT NOT NULL DEFAULT '',
                cv_filename TEXT NOT NULL,
                cv_storage_name TEXT NOT NULL,
                cv_size INTEGER NOT NULL DEFAULT 0,
                letter_filename TEXT NOT NULL,
                letter_storage_name TEXT NOT NULL,
                letter_size INTEGER NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'new',
                admin_notes TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS testimonials (
                id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL,
                training_type_id TEXT NOT NULL DEFAULT '',
                training_type TEXT NOT NULL,
                rating INTEGER NOT NULL,
                comment TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                hidden INTEGER NOT NULL DEFAULT 0,
                sort_order INTEGER NOT NULL DEFAULT 0,
                source TEXT NOT NULL DEFAULT 'website',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
        ");

        $row = $this->pdo->query("SELECT config_json FROM training_config WHERE id = 1")->fetch();
        if (!$row) {
            $defaults = pt_default_training_config();
            $stmt = $this->pdo->prepare("INSERT INTO training_config (id, config_json, updated_at) VALUES (1, ?, ?)");
            $stmt->execute([json_encode($defaults, JSON_UNESCAPED_UNICODE), gmdate('c')]);
        }

        // Safe auto-migration for survey_json and anonymous columns on existing DB
        try {
            $cols = $this->pdo->query("PRAGMA table_info(testimonials)")->fetchAll();
            $colNames = array_map(fn($c) => (string)($c['name'] ?? ''), $cols ?: []);
            if (!in_array('anonymous', $colNames, true)) {
                $this->pdo->exec("ALTER TABLE testimonials ADD COLUMN anonymous INTEGER NOT NULL DEFAULT 0");
            }
            if (!in_array('survey_json', $colNames, true)) {
                $this->pdo->exec("ALTER TABLE testimonials ADD COLUMN survey_json TEXT NOT NULL DEFAULT ''");
            }
        } catch (Throwable $e) {
            // Ignore if already migrated
        }
    }

    private function ensureJsonFile(): void {
        if (!file_exists($this->jsonPath)) {
            $seed = [
                'config' => pt_default_training_config(),
                'applications' => [],
                'testimonials' => []
            ];
            @file_put_contents($this->jsonPath, json_encode($seed, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
        }
    }

    private function withJsonStore(callable $fn, bool $write = false) {
        $this->ensureJsonFile();
        $fp = fopen($this->jsonPath, 'c+');
        if (!$fp) {
            throw new RuntimeException('Unable to open data store');
        }
        try {
            flock($fp, $write ? LOCK_EX : LOCK_SH);
            rewind($fp);
            $raw = stream_get_contents($fp);
            $data = is_string($raw) && $raw !== '' ? json_decode($raw, true) : null;
            if (!is_array($data)) {
                $data = [
                    'config' => pt_default_training_config(),
                    'applications' => [],
                    'testimonials' => []
                ];
            }
            $result = $fn($data);
            if ($write) {
                rewind($fp);
                ftruncate($fp, 0);
                fwrite($fp, json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT));
                fflush($fp);
            }
            return $result;
        } finally {
            flock($fp, LOCK_UN);
            fclose($fp);
        }
    }

    public function getConfig(): array {
        $defaults = pt_default_training_config();
        if ($this->pdo) {
            $row = $this->pdo->query("SELECT config_json FROM training_config WHERE id = 1")->fetch();
            $cfg = $row ? json_decode((string)$row['config_json'], true) : null;
        } else {
            $cfg = $this->withJsonStore(fn(array $d) => $d['config'] ?? null, false);
        }
        if (!is_array($cfg)) {
            return $defaults;
        }
        $cfg['max_pdf_mb'] = max(1, min(25, (int)($cfg['max_pdf_mb'] ?? $defaults['max_pdf_mb'])));
        $cfg['section'] = array_merge($defaults['section'], is_array($cfg['section'] ?? null) ? $cfg['section'] : []);
        $cfg['types'] = is_array($cfg['types'] ?? null) ? array_values($cfg['types']) : $defaults['types'];
        return $cfg;
    }

    public function saveConfig(array $cfg): array {
        $current = $this->getConfig();
        $next = [
            'max_pdf_mb' => max(1, min(25, (int)($cfg['max_pdf_mb'] ?? $current['max_pdf_mb']))),
            'section' => array_merge($current['section'], is_array($cfg['section'] ?? null) ? $cfg['section'] : []),
            'types' => []
        ];

        $rawTypes = is_array($cfg['types'] ?? null) ? $cfg['types'] : $current['types'];
        $idx = 1;
        foreach ($rawTypes as $t) {
            if (!is_array($t)) continue;
            $nameEn = trim((string)($t['name_en'] ?? ''));
            $nameAr = trim((string)($t['name_ar'] ?? ''));
            if ($nameEn === '' && $nameAr === '') continue;
            $id = trim((string)($t['id'] ?? ''));
            if ($id === '') $id = pt_make_id('TRTYPE');
            $next['types'][] = [
                'id' => $id,
                'name_en' => $nameEn !== '' ? $nameEn : $nameAr,
                'name_ar' => $nameAr !== '' ? $nameAr : $nameEn,
                'active' => array_key_exists('active', $t) ? (bool)$t['active'] : true,
                'sort_order' => $idx++
            ];
        }

        if ($this->pdo) {
            $stmt = $this->pdo->prepare("UPDATE training_config SET config_json = ?, updated_at = ? WHERE id = 1");
            $stmt->execute([json_encode($next, JSON_UNESCAPED_UNICODE), gmdate('c')]);
        } else {
            $this->withJsonStore(function (array &$d) use ($next) {
                $d['config'] = $next;
            }, true);
        }
        return $next;
    }

    public function insertApplication(array $app): array {
        if ($this->pdo) {
            $stmt = $this->pdo->prepare("
                INSERT INTO training_applications (
                    id, full_name, email, phone, university, major, gpa,
                    training_type_id, training_type, expected_start_date, training_duration, notes,
                    cv_filename, cv_storage_name, cv_size,
                    letter_filename, letter_storage_name, letter_size,
                    status, admin_notes, created_at, updated_at
                ) VALUES (
                    :id, :full_name, :email, :phone, :university, :major, :gpa,
                    :training_type_id, :training_type, :expected_start_date, :training_duration, :notes,
                    :cv_filename, :cv_storage_name, :cv_size,
                    :letter_filename, :letter_storage_name, :letter_size,
                    :status, :admin_notes, :created_at, :updated_at
                )
            ");
            $stmt->execute($app);
        } else {
            $this->withJsonStore(function (array &$d) use ($app) {
                array_unshift($d['applications'], $app);
            }, true);
        }
        return $app;
    }

    public function listApplications(): array {
        if ($this->pdo) {
            $rows = $this->pdo->query("
                SELECT id, full_name, email, phone, university, major, gpa,
                       training_type_id, training_type, expected_start_date, training_duration, notes,
                       cv_filename, cv_size, letter_filename, letter_size,
                       status, admin_notes, created_at, updated_at
                FROM training_applications
                ORDER BY created_at DESC
            ")->fetchAll();
            return $rows ?: [];
        }
        return $this->withJsonStore(function (array $d) {
            $apps = is_array($d['applications'] ?? null) ? $d['applications'] : [];
            usort($apps, fn($a, $b) => strcmp((string)($b['created_at'] ?? ''), (string)($a['created_at'] ?? '')));
            return array_map(function ($a) {
                unset($a['cv_storage_name'], $a['letter_storage_name']);
                return $a;
            }, $apps);
        }, false);
    }

    public function getApplicationInternal(string $id): ?array {
        if ($this->pdo) {
            $stmt = $this->pdo->prepare("SELECT * FROM training_applications WHERE id = ?");
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            return $row ?: null;
        }
        return $this->withJsonStore(function (array $d) use ($id) {
            foreach ($d['applications'] ?? [] as $app) {
                if (($app['id'] ?? '') === $id) return $app;
            }
            return null;
        }, false);
    }

    public function updateApplication(string $id, array $patch): ?array {
        $allowedStatuses = ['new', 'under_review', 'accepted', 'rejected'];
        $now = gmdate('c');

        if ($this->pdo) {
            $existing = $this->getApplicationInternal($id);
            if (!$existing) return null;
            $status = in_array($patch['status'] ?? $existing['status'], $allowedStatuses, true)
                ? (string)($patch['status'] ?? $existing['status'])
                : $existing['status'];
            $adminNotes = array_key_exists('admin_notes', $patch)
                ? trim((string)$patch['admin_notes'])
                : (string)$existing['admin_notes'];

            $stmt = $this->pdo->prepare("UPDATE training_applications SET status = ?, admin_notes = ?, updated_at = ? WHERE id = ?");
            $stmt->execute([$status, $adminNotes, $now, $id]);
            $updated = $this->getApplicationInternal($id);
            if ($updated) unset($updated['cv_storage_name'], $updated['letter_storage_name']);
            return $updated;
        }

        return $this->withJsonStore(function (array &$d) use ($id, $patch, $allowedStatuses, $now) {
            foreach ($d['applications'] as &$app) {
                if (($app['id'] ?? '') === $id) {
                    if (isset($patch['status']) && in_array($patch['status'], $allowedStatuses, true)) {
                        $app['status'] = $patch['status'];
                    }
                    if (array_key_exists('admin_notes', $patch)) {
                        $app['admin_notes'] = trim((string)$patch['admin_notes']);
                    }
                    $app['updated_at'] = $now;
                    $copy = $app;
                    unset($copy['cv_storage_name'], $copy['letter_storage_name']);
                    return $copy;
                }
            }
            return null;
        }, true);
    }

    public function deleteApplication(string $id): bool {
        $existing = $this->getApplicationInternal($id);
        if (!$existing) return false;

        if ($this->pdo) {
            $stmt = $this->pdo->prepare("DELETE FROM training_applications WHERE id = ?");
            $stmt->execute([$id]);
        } else {
            $this->withJsonStore(function (array &$d) use ($id) {
                $d['applications'] = array_values(array_filter(
                    $d['applications'] ?? [],
                    fn($a) => ($a['id'] ?? '') !== $id
                ));
            }, true);
        }

        $filesDir = $this->dir . DIRECTORY_SEPARATOR . 'files';
        foreach (['cv_storage_name', 'letter_storage_name'] as $col) {
            $fname = basename((string)($existing[$col] ?? ''));
            if ($fname !== '' && is_file($filesDir . DIRECTORY_SEPARATOR . $fname)) {
                @unlink($filesDir . DIRECTORY_SEPARATOR . $fname);
            }
        }
        return true;
    }

    public function listTestimonials(bool $publicOnly = false): array {
        if ($this->pdo) {
            $sql = $publicOnly
                ? "SELECT id, full_name, anonymous, training_type_id, training_type, rating, comment, created_at FROM testimonials WHERE status = 'approved' AND hidden = 0 ORDER BY sort_order ASC, created_at DESC"
                : "SELECT * FROM testimonials ORDER BY sort_order ASC, created_at DESC";
            $rows = $this->pdo->query($sql)->fetchAll();
            return array_map(function ($r) use ($publicOnly) {
                $r['rating'] = (int)$r['rating'];
                $isAnon = !empty($r['anonymous']);
                $r['anonymous'] = $isAnon;
                if ($publicOnly && $isAnon) {
                    $r['full_name'] = 'متدرب في PrevenTech';
                }
                if (isset($r['hidden'])) $r['hidden'] = (bool)$r['hidden'];
                if (isset($r['sort_order'])) $r['sort_order'] = (int)$r['sort_order'];
                if (isset($r['survey_json']) && is_string($r['survey_json']) && $r['survey_json'] !== '') {
                    $decoded = json_decode($r['survey_json'], true);
                    if (is_array($decoded)) $r['survey'] = $decoded;
                }
                unset($r['survey_json']);
                return $r;
            }, $rows ?: []);
        }

        return $this->withJsonStore(function (array $d) use ($publicOnly) {
            $items = is_array($d['testimonials'] ?? null) ? $d['testimonials'] : [];
            if ($publicOnly) {
                $items = array_values(array_filter($items, function ($t) {
                    return ($t['status'] ?? '') === 'approved' && empty($t['hidden']);
                }));
            }
            usort($items, function ($a, $b) {
                $cmp = ((int)($a['sort_order'] ?? 0)) <=> ((int)($b['sort_order'] ?? 0));
                if ($cmp !== 0) return $cmp;
                return strcmp((string)($b['created_at'] ?? ''), (string)($a['created_at'] ?? ''));
            });
            if ($publicOnly) {
                return array_map(fn($t) => [
                    'id' => $t['id'],
                    'full_name' => !empty($t['anonymous']) ? 'متدرب في PrevenTech' : $t['full_name'],
                    'anonymous' => !empty($t['anonymous']),
                    'training_type_id' => $t['training_type_id'] ?? '',
                    'training_type' => $t['training_type'],
                    'rating' => (int)$t['rating'],
                    'comment' => $t['comment'],
                    'created_at' => $t['created_at']
                ], $items);
            }
            return $items;
        }, false);
    }

    public function insertTestimonial(array $item): array {
        if ($this->pdo) {
            $maxOrder = (int)$this->pdo->query("SELECT COALESCE(MAX(sort_order), 0) FROM testimonials")->fetchColumn();
            if (!isset($item['sort_order']) || (int)$item['sort_order'] <= 0) {
                $item['sort_order'] = $maxOrder + 1;
            }
            $stmt = $this->pdo->prepare("
                INSERT INTO testimonials (
                    id, full_name, anonymous, training_type_id, training_type, rating, comment, survey_json,
                    status, hidden, sort_order, source, created_at, updated_at
                ) VALUES (
                    :id, :full_name, :anonymous, :training_type_id, :training_type, :rating, :comment, :survey_json,
                    :status, :hidden, :sort_order, :source, :created_at, :updated_at
                )
            ");
            $dbRow = [
                'id' => $item['id'],
                'full_name' => $item['full_name'],
                'anonymous' => !empty($item['anonymous']) ? 1 : 0,
                'training_type_id' => $item['training_type_id'] ?? '',
                'training_type' => $item['training_type'],
                'rating' => (int)$item['rating'],
                'comment' => $item['comment'],
                'survey_json' => !empty($item['survey']) ? json_encode($item['survey'], JSON_UNESCAPED_UNICODE) : '',
                'status' => $item['status'] ?? 'pending',
                'hidden' => !empty($item['hidden']) ? 1 : 0,
                'sort_order' => (int)$item['sort_order'],
                'source' => $item['source'] ?? 'website',
                'created_at' => $item['created_at'],
                'updated_at' => $item['updated_at']
            ];
            $stmt->execute($dbRow);
        } else {
            $this->withJsonStore(function (array &$d) use (&$item) {
                $maxOrder = 0;
                foreach ($d['testimonials'] ?? [] as $t) {
                    $maxOrder = max($maxOrder, (int)($t['sort_order'] ?? 0));
                }
                if (!isset($item['sort_order']) || (int)$item['sort_order'] <= 0) {
                    $item['sort_order'] = $maxOrder + 1;
                }
                $d['testimonials'][] = $item;
            }, true);
        }
        return $item;
    }

    public function updateTestimonial(string $id, array $patch): ?array {
        $allowedStatuses = ['pending', 'approved', 'rejected'];
        $now = gmdate('c');

        if ($this->pdo) {
            $stmt = $this->pdo->prepare("SELECT * FROM testimonials WHERE id = ?");
            $stmt->execute([$id]);
            $cur = $stmt->fetch();
            if (!$cur) return null;

            $fullName = array_key_exists('full_name', $patch) ? trim((string)$patch['full_name']) : $cur['full_name'];
            $typeId = array_key_exists('training_type_id', $patch) ? trim((string)$patch['training_type_id']) : $cur['training_type_id'];
            $typeName = array_key_exists('training_type', $patch) ? trim((string)$patch['training_type']) : $cur['training_type'];
            $rating = array_key_exists('rating', $patch) ? max(1, min(5, (int)$patch['rating'])) : (int)$cur['rating'];
            $comment = array_key_exists('comment', $patch) ? trim((string)$patch['comment']) : $cur['comment'];
            $status = (isset($patch['status']) && in_array($patch['status'], $allowedStatuses, true)) ? $patch['status'] : $cur['status'];
            $hidden = array_key_exists('hidden', $patch) ? (!empty($patch['hidden']) ? 1 : 0) : (int)$cur['hidden'];
            $sortOrder = array_key_exists('sort_order', $patch) ? (int)$patch['sort_order'] : (int)$cur['sort_order'];

            $up = $this->pdo->prepare("
                UPDATE testimonials
                SET full_name = ?, training_type_id = ?, training_type = ?, rating = ?, comment = ?,
                    status = ?, hidden = ?, sort_order = ?, updated_at = ?
                WHERE id = ?
            ");
            $up->execute([$fullName, $typeId, $typeName, $rating, $comment, $status, $hidden, $sortOrder, $now, $id]);

            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if ($row) {
                $row['rating'] = (int)$row['rating'];
                $row['hidden'] = (bool)$row['hidden'];
                $row['sort_order'] = (int)$row['sort_order'];
            }
            return $row ?: null;
        }

        return $this->withJsonStore(function (array &$d) use ($id, $patch, $allowedStatuses, $now) {
            foreach ($d['testimonials'] as &$t) {
                if (($t['id'] ?? '') === $id) {
                    if (array_key_exists('full_name', $patch)) $t['full_name'] = trim((string)$patch['full_name']);
                    if (array_key_exists('training_type_id', $patch)) $t['training_type_id'] = trim((string)$patch['training_type_id']);
                    if (array_key_exists('training_type', $patch)) $t['training_type'] = trim((string)$patch['training_type']);
                    if (array_key_exists('rating', $patch)) $t['rating'] = max(1, min(5, (int)$patch['rating']));
                    if (array_key_exists('comment', $patch)) $t['comment'] = trim((string)$patch['comment']);
                    if (isset($patch['status']) && in_array($patch['status'], $allowedStatuses, true)) $t['status'] = $patch['status'];
                    if (array_key_exists('hidden', $patch)) $t['hidden'] = !empty($patch['hidden']);
                    if (array_key_exists('sort_order', $patch)) $t['sort_order'] = (int)$patch['sort_order'];
                    $t['updated_at'] = $now;
                    return $t;
                }
            }
            return null;
        }, true);
    }

    public function reorderTestimonials(array $orderedIds): void {
        $now = gmdate('c');
        $map = [];
        $order = 1;
        foreach ($orderedIds as $id) {
            if (is_string($id) && $id !== '') {
                $map[$id] = $order++;
            }
        }
        if (empty($map)) return;

        if ($this->pdo) {
            $stmt = $this->pdo->prepare("UPDATE testimonials SET sort_order = ?, updated_at = ? WHERE id = ?");
            foreach ($map as $id => $pos) {
                $stmt->execute([$pos, $now, $id]);
            }
        } else {
            $this->withJsonStore(function (array &$d) use ($map, $now) {
                foreach ($d['testimonials'] as &$t) {
                    $tid = $t['id'] ?? '';
                    if (isset($map[$tid])) {
                        $t['sort_order'] = $map[$tid];
                        $t['updated_at'] = $now;
                    }
                }
            }, true);
        }
    }

    public function deleteTestimonial(string $id): bool {
        if ($this->pdo) {
            $stmt = $this->pdo->prepare("DELETE FROM testimonials WHERE id = ?");
            $stmt->execute([$id]);
            return $stmt->rowCount() > 0;
        }
        return $this->withJsonStore(function (array &$d) use ($id) {
            $before = count($d['testimonials'] ?? []);
            $d['testimonials'] = array_values(array_filter(
                $d['testimonials'] ?? [],
                fn($t) => ($t['id'] ?? '') !== $id
            ));
            return count($d['testimonials']) < $before;
        }, true);
    }
}

function pt_save_pdf_upload(string $field, int $maxMb, string $appId, string $suffix): array {
    if (!isset($_FILES[$field])) {
        throw new InvalidArgumentException("Missing PDF file: {$field}");
    }
    $file = $_FILES[$field];
    $err = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE) {
        throw new InvalidArgumentException("Uploaded PDF exceeds server size limit (Max {$maxMb} MB)");
    }
    if ($err !== UPLOAD_ERR_OK) {
        throw new InvalidArgumentException("Upload failed for {$field}");
    }

    $tmpPath = (string)($file['tmp_name'] ?? '');
    $origName = basename((string)($file['name'] ?? ($suffix . '.pdf')));
    $size = (int)($file['size'] ?? 0);
    $maxBytes = $maxMb * 1024 * 1024;

    if ($size <= 0 || $size > $maxBytes) {
        throw new InvalidArgumentException("PDF file must be between 1 byte and {$maxMb} MB");
    }

    $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
    if ($ext !== 'pdf') {
        throw new InvalidArgumentException('Only PDF files are allowed');
    }

    $fh = fopen($tmpPath, 'rb');
    $header = $fh ? fread($fh, 5) : '';
    if ($fh) fclose($fh);
    if ($header !== '%PDF-') {
        throw new InvalidArgumentException('Invalid PDF file content');
    }

    $safeOrig = preg_replace('/[^\p{L}\p{N}._-]+/u', '_', $origName);
    if (!$safeOrig || strtolower(substr($safeOrig, -4)) !== '.pdf') {
        $safeOrig = $suffix . '.pdf';
    }

    $storageName = $appId . '_' . $suffix . '_' . bin2hex(random_bytes(6)) . '.pdf';
    $destPath = pt_storage_dir() . DIRECTORY_SEPARATOR . 'files' . DIRECTORY_SEPARATOR . $storageName;

    $moved = is_uploaded_file($tmpPath) ? move_uploaded_file($tmpPath, $destPath) : rename($tmpPath, $destPath);
    if (!$moved || !is_file($destPath)) {
        throw new RuntimeException('Failed to store uploaded PDF securely');
    }
    @chmod($destPath, 0640);

    return [
        'orig_name' => $safeOrig,
        'storage_name' => $storageName,
        'size' => $size,
    ];
}

// =========================================================================
// Dispatch New Local DB Routes (Training & Testimonials)
// =========================================================================

$isTrainingOrTestimonialRoute =
    $endpoint === '/api/public/training-config' ||
    $endpoint === '/api/public/training-applications' ||
    $endpoint === '/api/public/testimonials' ||
    strpos($endpoint, '/api/admin/training-') === 0 ||
    strpos($endpoint, '/api/admin/testimonials') === 0;

if ($isTrainingOrTestimonialRoute) {
    try {
        $store = new PtStore();

        // ---- PUBLIC: Training Config (active types, max_pdf_mb, section texts) ----
        if ($endpoint === '/api/public/training-config' && $method === 'GET') {
            $cfg = $store->getConfig();
            $activeTypes = array_values(array_filter($cfg['types'], fn($t) => !empty($t['active'])));
            pt_json(200, [
                'ok' => true,
                'data' => [
                    'max_pdf_mb' => $cfg['max_pdf_mb'],
                    'section' => $cfg['section'],
                    'types' => $activeTypes
                ]
            ]);
        }

        // ---- PUBLIC: Submit Training Application + Two PDFs ----
        if ($endpoint === '/api/public/training-applications' && $method === 'POST') {
            $cfg = $store->getConfig();
            $maxMb = (int)$cfg['max_pdf_mb'];

            $post = $_POST;
            $required = [
                'full_name' => 'Full Name',
                'email' => 'Email Address',
                'phone' => 'Phone Number',
                'university' => 'University',
                'major' => 'Major',
                'gpa' => 'GPA',
                'training_type' => 'Training Type',
                'expected_start_date' => 'Expected Start Date',
                'training_duration' => 'Training Duration',
            ];
            foreach ($required as $key => $label) {
                if (trim((string)($post[$key] ?? '')) === '') {
                    pt_json(400, ['ok' => false, 'error' => "Missing required field: {$label}"]);
                }
            }

            $email = trim((string)$post['email']);
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                pt_json(400, ['ok' => false, 'error' => 'Invalid email address']);
            }

            $appId = pt_make_id('TRN');
            try {
                $cv = pt_save_pdf_upload('cv', $maxMb, $appId, 'cv');
                $letter = pt_save_pdf_upload('university_letter', $maxMb, $appId, 'letter');
            } catch (InvalidArgumentException $e) {
                // Clean up partial upload if letter failed after cv succeeded
                $filesDir = pt_storage_dir() . DIRECTORY_SEPARATOR . 'files';
                foreach (glob($filesDir . DIRECTORY_SEPARATOR . $appId . '_*.pdf') ?: [] as $f) {
                    @unlink($f);
                }
                pt_json(400, ['ok' => false, 'error' => $e->getMessage()]);
            }

            $now = gmdate('c');
            $record = [
                'id' => $appId,
                'full_name' => trim((string)$post['full_name']),
                'email' => $email,
                'phone' => trim((string)$post['phone']),
                'university' => trim((string)$post['university']),
                'major' => trim((string)$post['major']),
                'gpa' => trim((string)$post['gpa']),
                'training_type_id' => trim((string)($post['training_type_id'] ?? '')),
                'training_type' => trim((string)$post['training_type']),
                'expected_start_date' => trim((string)$post['expected_start_date']),
                'training_duration' => trim((string)$post['training_duration']),
                'notes' => trim((string)($post['notes'] ?? '')),
                'cv_filename' => $cv['orig_name'],
                'cv_storage_name' => $cv['storage_name'],
                'cv_size' => $cv['size'],
                'letter_filename' => $letter['orig_name'],
                'letter_storage_name' => $letter['storage_name'],
                'letter_size' => $letter['size'],
                'status' => 'new',
                'admin_notes' => '',
                'created_at' => $now,
                'updated_at' => $now
            ];

            $store->insertApplication($record);
            pt_json(201, ['ok' => true, 'data' => ['id' => $appId, 'created_at' => $now]]);
        }

        // ---- PUBLIC: List Approved & Visible Testimonials ----
        if ($endpoint === '/api/public/testimonials' && $method === 'GET') {
            $items = $store->listTestimonials(true);
            pt_json(200, ['ok' => true, 'data' => $items]);
        }

        // ---- PUBLIC: Submit Testimonial / Internship Feedback Survey (Always Pending) ----
        if ($endpoint === '/api/public/testimonials' && $method === 'POST') {
            $body = pt_read_json_body();
            $anonymous = !empty($body['anonymous']);
            $fullName = trim((string)($body['full_name'] ?? ''));
            if ($fullName === '') {
                $anonymous = true;
                $fullName = 'متدرب في PrevenTech';
            }
            $trainingType = trim((string)($body['training_type'] ?? ''));
            $trainingTypeId = trim((string)($body['training_type_id'] ?? ''));
            $rating = (int)($body['rating'] ?? 0);
            $comment = trim((string)($body['comment'] ?? ''));
            $survey = is_array($body['survey'] ?? null) ? $body['survey'] : null;

            if ($trainingType === '' || $comment === '' || $rating < 1 || $rating > 5) {
                pt_json(400, ['ok' => false, 'error' => 'Please complete required survey fields and select a rating from 1 to 5.']);
            }

            $now = gmdate('c');
            $item = [
                'id' => pt_make_id('REV'),
                'full_name' => $fullName,
                'anonymous' => $anonymous,
                'training_type_id' => $trainingTypeId,
                'training_type' => $trainingType,
                'rating' => $rating,
                'comment' => $comment,
                'survey' => $survey,
                'status' => 'pending',
                'hidden' => false,
                'sort_order' => 0,
                'source' => 'website',
                'created_at' => $now,
                'updated_at' => $now
            ];
            $store->insertTestimonial($item);
            pt_json(201, ['ok' => true, 'data' => ['id' => $item['id'], 'status' => 'pending']]);
        }

        // ---- ADMIN ROUTES (Authenticated) ----
        pt_verify_admin();

        if ($endpoint === '/api/admin/training-config') {
            if ($method === 'GET') {
                pt_json(200, ['ok' => true, 'data' => $store->getConfig()]);
            }
            if ($method === 'PUT' || $method === 'POST') {
                $body = pt_read_json_body();
                $saved = $store->saveConfig($body);
                pt_json(200, ['ok' => true, 'data' => $saved]);
            }
        }

        if ($endpoint === '/api/admin/training-applications' && $method === 'GET') {
            $apps = $store->listApplications();
            pt_json(200, ['ok' => true, 'data' => $apps]);
        }

        if (preg_match('#^/api/admin/training-applications/([^/]+)/file$#', $endpoint, $m) && $method === 'GET') {
            $appId = rawurldecode($m[1]);
            $doc = (string)($_GET['doc'] ?? 'cv');
            $download = !empty($_GET['download']);
            $app = $store->getApplicationInternal($appId);
            if (!$app) {
                pt_json(404, ['ok' => false, 'error' => 'Application not found']);
            }
            $storageCol = $doc === 'letter' ? 'letter_storage_name' : 'cv_storage_name';
            $nameCol = $doc === 'letter' ? 'letter_filename' : 'cv_filename';
            $filePath = pt_storage_dir() . DIRECTORY_SEPARATOR . 'files' . DIRECTORY_SEPARATOR . basename((string)($app[$storageCol] ?? ''));
            if (!is_file($filePath)) {
                pt_json(404, ['ok' => false, 'error' => 'Attachment file not found']);
            }

            $dispName = preg_replace('/[^\p{L}\p{N}._-]+/u', '_', (string)($app[$nameCol] ?? 'document.pdf'));
            header('Content-Type: application/pdf');
            header('Content-Length: ' . filesize($filePath));
            header('Content-Disposition: ' . ($download ? 'attachment' : 'inline') . '; filename="' . $dispName . '"');
            readfile($filePath);
            exit;
        }

        if (preg_match('#^/api/admin/training-applications/([^/]+)$#', $endpoint, $m)) {
            $appId = rawurldecode($m[1]);
            if ($method === 'PATCH' || $method === 'PUT' || $method === 'POST') {
                $body = pt_read_json_body();
                $updated = $store->updateApplication($appId, $body);
                if (!$updated) {
                    pt_json(404, ['ok' => false, 'error' => 'Application not found']);
                }
                pt_json(200, ['ok' => true, 'data' => $updated]);
            }
            if ($method === 'DELETE') {
                if (!$store->deleteApplication($appId)) {
                    pt_json(404, ['ok' => false, 'error' => 'Application not found']);
                }
                pt_json(200, ['ok' => true]);
            }
        }

        if ($endpoint === '/api/admin/testimonials') {
            if ($method === 'GET') {
                pt_json(200, ['ok' => true, 'data' => $store->listTestimonials(false)]);
            }
            if ($method === 'POST') {
                $body = pt_read_json_body();
                $fullName = trim((string)($body['full_name'] ?? ''));
                $trainingType = trim((string)($body['training_type'] ?? ''));
                $rating = max(1, min(5, (int)($body['rating'] ?? 5)));
                $comment = trim((string)($body['comment'] ?? ''));
                if ($fullName === '' || $trainingType === '' || $comment === '') {
                    pt_json(400, ['ok' => false, 'error' => 'Full name, training type, and comment are required.']);
                }
                $status = in_array($body['status'] ?? 'approved', ['pending', 'approved', 'rejected'], true)
                    ? (string)$body['status']
                    : 'approved';
                $now = gmdate('c');
                $item = $store->insertTestimonial([
                    'id' => pt_make_id('REV'),
                    'full_name' => $fullName,
                    'training_type_id' => trim((string)($body['training_type_id'] ?? '')),
                    'training_type' => $trainingType,
                    'rating' => $rating,
                    'comment' => $comment,
                    'status' => $status,
                    'hidden' => !empty($body['hidden']),
                    'sort_order' => (int)($body['sort_order'] ?? 0),
                    'source' => 'admin',
                    'created_at' => $now,
                    'updated_at' => $now
                ]);
                pt_json(201, ['ok' => true, 'data' => $item]);
            }
        }

        if ($endpoint === '/api/admin/testimonials/reorder' && ($method === 'PUT' || $method === 'POST')) {
            $body = pt_read_json_body();
            $orderedIds = is_array($body['ids'] ?? null) ? $body['ids'] : [];
            $store->reorderTestimonials($orderedIds);
            pt_json(200, ['ok' => true, 'data' => $store->listTestimonials(false)]);
        }

        if (preg_match('#^/api/admin/testimonials/([^/]+)$#', $endpoint, $m)) {
            $revId = rawurldecode($m[1]);
            if ($method === 'PUT' || $method === 'PATCH' || $method === 'POST') {
                $body = pt_read_json_body();
                $updated = $store->updateTestimonial($revId, $body);
                if (!$updated) {
                    pt_json(404, ['ok' => false, 'error' => 'Testimonial not found']);
                }
                pt_json(200, ['ok' => true, 'data' => $updated]);
            }
            if ($method === 'DELETE') {
                if (!$store->deleteTestimonial($revId)) {
                    pt_json(404, ['ok' => false, 'error' => 'Testimonial not found']);
                }
                pt_json(200, ['ok' => true]);
            }
        }

        pt_json(404, ['ok' => false, 'error' => 'Endpoint or method not supported']);
    } catch (Throwable $e) {
        pt_json(500, ['ok' => false, 'error' => 'Server error: ' . $e->getMessage()]);
    }
}

// =========================================================================
// Existing Upstream Proxy -> Cloudflare Worker (CMS, Availability, Bookings, Leads)
// =========================================================================

header('Content-Type: application/json; charset=utf-8');

$queryParams = $_GET;
unset($queryParams['endpoint']);
$qs = http_build_query($queryParams);
$upstreamUrl = 'https://preventech-api.negm.workers.dev' . $endpoint . ($qs !== '' ? '?' . $qs : '');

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
