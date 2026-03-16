<?php
// Determine database path robustly
define('DB_PATH', dirname(__DIR__) . '/database/sheetgenius.db');

function getDB() {
    static $db = null;
    if ($db === null) {
        try {
            // Ensure the database directory exists
            $dbDir = dirname(DB_PATH);
            if (!is_dir($dbDir)) {
                mkdir($dbDir, 0755, true);
            }
            $db = new PDO('sqlite:' . DB_PATH);
            $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            $db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
            $db->exec('PRAGMA journal_mode=WAL');
            $db->exec('PRAGMA foreign_keys=ON');
            initializeDB($db);
        } catch (PDOException $e) {
            // Return error as JSON for API calls, or show message for page requests
            $error = 'Database error: ' . $e->getMessage();
            if (isset($_SERVER['HTTP_X_REQUESTED_WITH']) || 
                strpos($_SERVER['REQUEST_URI'] ?? '', '/api/') !== false) {
                header('Content-Type: application/json');
                echo json_encode(['error' => $error]);
            } else {
                echo '<h3 style="font-family:sans-serif;color:#dc2626;padding:20px;">Database Error</h3>';
                echo '<p style="font-family:sans-serif;padding:0 20px;">' . htmlspecialchars($error) . '</p>';
                echo '<p style="font-family:sans-serif;padding:0 20px;">Check that the <code>database/</code> directory is writable by the web server.</p>';
            }
            exit;
        }
    }
    return $db;
}

function initializeDB($db) {
    $db->exec("
        CREATE TABLE IF NOT EXISTS conversations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL DEFAULT 'New Chat',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id INTEGER NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('user','assistant')),
            content TEXT NOT NULL,
            formula_type TEXT DEFAULT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS settings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            setting_key TEXT UNIQUE NOT NULL,
            setting_value TEXT,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    ");

    // Insert default settings if not exist
    $defaults = [
        ['site_name',          'SheetGenius AI'],
        ['logo_path',          ''],
        ['primary_color',      '#2563eb'],
        ['openrouter_api_key', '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'],
        ['default_model',      'openrouter/free'],
        ['company_name',       'Vexis Solutions'],
    ];

    $stmt = $db->prepare("INSERT OR IGNORE INTO settings (setting_key, setting_value) VALUES (?, ?)");
    foreach ($defaults as $default) {
        $stmt->execute($default);
    }
}

function getSetting($key) {
    $db = getDB();
    $stmt = $db->prepare("SELECT setting_value FROM settings WHERE setting_key = ?");
    $stmt->execute([$key]);
    $row = $stmt->fetch();
    return $row ? $row['setting_value'] : null;
}

function setSetting($key, $value) {
    $db = getDB();
    $stmt = $db->prepare("
        INSERT INTO settings (setting_key, setting_value, updated_at) 
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(setting_key) DO UPDATE SET 
            setting_value = excluded.setting_value,
            updated_at = CURRENT_TIMESTAMP
    ");
    return $stmt->execute([$key, $value]);
}
