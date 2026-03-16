<?php
header('Content-Type: application/json');

require_once dirname(__DIR__) . '/config/database.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// ── GET: return all settings ──────────────────────────────────────────────
if ($method === 'GET') {
    $keys     = ['site_name','logo_path','primary_color','openrouter_api_key','default_model','company_name'];
    $settings = [];
    foreach ($keys as $key) {
        $settings[$key] = getSetting($key) ?? '';
    }
    echo json_encode(['success' => true, 'settings' => $settings]);
    exit;
}

// ── POST: update settings or upload logo ─────────────────────────────────
if ($method === 'POST') {

    // Logo upload
    if (!empty($_FILES['logo']) && $_FILES['logo']['error'] === UPLOAD_ERR_OK) {
        $file = $_FILES['logo'];
        $ext  = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));

        if (!in_array($ext, ['jpg','jpeg','png','gif','svg','webp'], true)) {
            echo json_encode(['error' => 'Invalid file type. Allowed: JPG, PNG, GIF, SVG, WebP']);
            exit;
        }

        $uploadDir = dirname(__DIR__) . '/uploads/logos/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $filename   = 'logo_' . time() . '.' . $ext;
        $uploadPath = $uploadDir . $filename;

        if (move_uploaded_file($file['tmp_name'], $uploadPath)) {
            $logoPath = 'uploads/logos/' . $filename;
            setSetting('logo_path', $logoPath);
            echo json_encode(['success' => true, 'logo_path' => $logoPath]);
        } else {
            echo json_encode(['error' => 'Upload failed. Check that uploads/logos/ is writable.']);
        }
        exit;
    }

    // JSON settings update
    $raw   = file_get_contents('php://input');
    $input = json_decode($raw, true);

    // Fallback to form-encoded POST
    if (!is_array($input)) {
        $input = $_POST;
    }

    $allowed = ['site_name','primary_color','openrouter_api_key','default_model','company_name'];
    $updated = [];

    foreach ($allowed as $key) {
        if (array_key_exists($key, $input)) {
            setSetting($key, $input[$key]);
            $updated[] = $key;
        }
    }

    echo json_encode(['success' => true, 'updated' => $updated]);
    exit;
}

echo json_encode(['error' => 'Method not allowed']);
