<?php
header('Content-Type: application/json');

require_once dirname(__DIR__) . '/config/database.php';

$rawInput = file_get_contents('php://input');
$input = json_decode($rawInput, true) ?? [];
$action = $input['action'] ?? $_GET['action'] ?? '';

switch ($action) {
    case 'generate':         handleGenerate($input);          break;
    case 'get_conversations': getConversations();             break;
    case 'get_messages':     getMessages($input);             break;
    case 'new_conversation': newConversation();               break;
    case 'delete_conversation': deleteConversation($input);  break;
    case 'edit_message':     editMessage($input);             break;
    case 'rename_conversation': renameConversation($input);  break;
    default:
        echo json_encode(['error' => 'Unknown action: ' . htmlspecialchars($action)]);
}

// ------------------------------------------------
function handleGenerate($input) {
    $message = trim($input['message'] ?? '');
    $conversationId = $input['conversation_id'] ?? null;

    if (empty($message)) {
        echo json_encode(['error' => 'Message is required']);
        return;
    }

    $db = getDB();

    // Parse formula type from message prefix
    $formulaType  = 'excel';
    $cleanMessage = $message;

    if (preg_match('/^\/(gsheet|sheet|googlesheet)\b/i', $message, $m)) {
        $formulaType  = 'google_sheets';
        $cleanMessage = trim(preg_replace('/^\/(gsheet|sheet|googlesheet)\b/i', '', $message));
    } elseif (preg_match('/^\/excel\b/i', $message)) {
        $formulaType  = 'excel';
        $cleanMessage = trim(preg_replace('/^\/excel\b/i', '', $message));
    }

    if (empty($cleanMessage)) {
        $cleanMessage = $message;
    }

    // Create conversation if needed
    if (!$conversationId) {
        $title = mb_substr($cleanMessage, 0, 50) . (mb_strlen($cleanMessage) > 50 ? '...' : '');
        $stmt  = $db->prepare("INSERT INTO conversations (title) VALUES (?)");
        $stmt->execute([$title ?: 'New Chat']);
        $conversationId = $db->lastInsertId();
    }

    // Save user message
    $stmt = $db->prepare("INSERT INTO messages (conversation_id, role, content, formula_type) VALUES (?, 'user', ?, ?)");
    $stmt->execute([$conversationId, $message, $formulaType]);
    $userMsgId = $db->lastInsertId();

    // Generate AI response
    $apiKey  = getSetting('openrouter_api_key');
    $model   = getSetting('default_model') ?: 'mistralai/mistral-7b-instruct:free';
    $aiResponse = callOpenRouter($cleanMessage, $formulaType, $apiKey, $model);

    // Save assistant message
    $stmt = $db->prepare("INSERT INTO messages (conversation_id, role, content, formula_type) VALUES (?, 'assistant', ?, ?)");
    $stmt->execute([$conversationId, $aiResponse, $formulaType]);
    $asMsgId = $db->lastInsertId();

    // Update conversation timestamp
    $db->prepare("UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?")->execute([$conversationId]);

    echo json_encode([
        'success'              => true,
        'conversation_id'      => (int)$conversationId,
        'user_message_id'      => (int)$userMsgId,
        'assistant_message_id' => (int)$asMsgId,
        'response'             => $aiResponse,
        'formula_type'         => $formulaType,
    ]);
}

// ------------------------------------------------
function callOpenRouter($message, $formulaType, $apiKey, $model) {
    $platform   = ($formulaType === 'google_sheets') ? 'Google Sheets' : 'Microsoft Excel';
    $systemPrompt = "You are SheetGenius AI, an expert spreadsheet formula assistant specializing in {$platform} formulas.\n\nYour ONLY job is to help users create accurate spreadsheet formulas. When a user describes a spreadsheet problem:\n\n1. Provide the exact formula they need for {$platform}\n2. Format your response clearly with:\n   - The formula in a code block (using triple backticks)\n   - A brief explanation of how it works\n   - Any important notes about cell references or assumptions\n\nKeep responses concise and focused. Always start with the formula, then explain it.\nNever discuss topics unrelated to spreadsheet formulas.\nIf the request is unclear, ask a clarifying question about the spreadsheet structure.\n\nPlatform: {$platform}";

    if (empty(trim($apiKey))) {
        return generateDemoResponse($message, $formulaType);
    }

    $payload = [
        'model'    => $model,
        'messages' => [
            ['role' => 'system', 'content' => $systemPrompt],
            ['role' => 'user',   'content' => $message],
        ],
        'max_tokens'  => 800,
        'temperature' => 0.3,
    ];

    $ch = curl_init('https://openrouter.ai/api/v1/chat/completions');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => json_encode($payload),
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $apiKey,
            'HTTP-Referer: https://sheetgenius.ai',
            'X-Title: SheetGenius AI',
        ],
        CURLOPT_TIMEOUT        => 30,
        CURLOPT_SSL_VERIFYPEER => true,
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr  = curl_error($ch);
    curl_close($ch);

    if ($response === false) {
        return "**Connection Error**\n\nUnable to reach the AI service: {$curlErr}\n\nPlease check your internet connection and try again.";
    }

    $data = json_decode($response, true);

    if ($httpCode !== 200 || isset($data['error'])) {
        $errMsg = $data['error']['message'] ?? "HTTP {$httpCode}";
        return "**API Error**\n\n{$errMsg}\n\nPlease verify your OpenRouter API key in Settings.";
    }

    return $data['choices'][0]['message']['content'] ?? 'No response generated.';
}

// ------------------------------------------------
function generateDemoResponse($message, $formulaType) {
    $platform = ($formulaType === 'google_sheets') ? 'Google Sheets' : 'Excel';
    $lower    = strtolower($message);

    if (strpos($lower, 'sum') !== false || strpos($lower, 'total') !== false || strpos($lower, 'add') !== false) {
        return "Here's the formula for your request:\n\n```\n=SUM(A1:A10)\n```\n\n**How it works:** The `SUM` function adds all values in the range A1:A10. Adjust the range to match your data.\n\n> **Note:** This is a demo response. Add your OpenRouter API key in **Settings** to get AI-powered formulas tailored to your exact problem.";
    } elseif (strpos($lower, 'average') !== false || strpos($lower, 'mean') !== false) {
        return "Here's the formula for your request:\n\n```\n=AVERAGE(B1:B20)\n```\n\n**How it works:** Calculates the arithmetic mean of all values in the range B1:B20. Adjust the range as needed.\n\n> **Note:** This is a demo response. Add your OpenRouter API key in **Settings** to get AI-powered formulas.";
    } elseif (strpos($lower, 'count') !== false) {
        return "Here's the formula for your request:\n\n```\n=COUNTIF(A1:A100,\"criteria\")\n```\n\n**How it works:** Counts cells in A1:A100 that match the specified criteria. Replace `\"criteria\"` with your value or condition.\n\n> **Note:** This is a demo response. Add your OpenRouter API key in **Settings**.";
    } elseif (strpos($lower, 'if') !== false || strpos($lower, 'condition') !== false) {
        return "Here's the formula for your request:\n\n```\n=IF(A1>100,\"High\",\"Low\")\n```\n\n**How it works:** Returns \"High\" if A1 is greater than 100, otherwise returns \"Low\". Customize the condition and return values to match your needs.\n\n> **Note:** This is a demo response. Add your OpenRouter API key in **Settings**.";
    } elseif (strpos($lower, 'lookup') !== false || strpos($lower, 'vlookup') !== false) {
        $f = ($formulaType === 'google_sheets') ? '=VLOOKUP(E1,A:C,3,FALSE)' : '=VLOOKUP(E1,$A:$C,3,FALSE)';
        return "Here's the formula for your request:\n\n```\n{$f}\n```\n\n**How it works:** Looks up the value in E1 within column A, and returns the corresponding value from column C (3rd column). The `FALSE` argument ensures an exact match.\n\n> **Note:** This is a demo response. Add your OpenRouter API key in **Settings**.";
    } else {
        return "I'm ready to help with your {$platform} formula!\n\n```\n=FORMULA(range)\n```\n\n**To get accurate AI-powered formulas:** Please add your OpenRouter API key in the **Settings** tab. Once configured, I'll analyze your exact problem and generate the perfect formula.\n\n> **Tip:** Use `/excel` or `/gsheet` at the start of your message to specify your spreadsheet platform!";
    }
}

// ------------------------------------------------
function getConversations() {
    $db   = getDB();
    $stmt = $db->query("SELECT id, title, created_at, updated_at FROM conversations ORDER BY updated_at DESC LIMIT 50");
    echo json_encode(['success' => true, 'conversations' => $stmt->fetchAll()]);
}

function getMessages($input) {
    $id = (int)($input['conversation_id'] ?? 0);
    if (!$id) { echo json_encode(['error' => 'Conversation ID required']); return; }

    $db   = getDB();
    $stmt = $db->prepare("SELECT id, role, content, formula_type, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC");
    $stmt->execute([$id]);

    $conv = $db->prepare("SELECT title FROM conversations WHERE id = ?");
    $conv->execute([$id]);
    $row  = $conv->fetch();

    echo json_encode(['success' => true, 'messages' => $stmt->fetchAll(), 'title' => $row['title'] ?? '']);
}

function newConversation() {
    $db   = getDB();
    $stmt = $db->prepare("INSERT INTO conversations (title) VALUES ('New Chat')");
    $stmt->execute();
    echo json_encode(['success' => true, 'conversation_id' => (int)$db->lastInsertId()]);
}

function deleteConversation($input) {
    $id = (int)($input['conversation_id'] ?? 0);
    if (!$id) { echo json_encode(['error' => 'ID required']); return; }
    getDB()->prepare("DELETE FROM conversations WHERE id = ?")->execute([$id]);
    echo json_encode(['success' => true]);
}

function editMessage($input) {
    $id      = (int)($input['message_id'] ?? 0);
    $content = trim($input['content'] ?? '');
    if (!$id || !$content) { echo json_encode(['error' => 'ID and content required']); return; }
    getDB()->prepare("UPDATE messages SET content = ? WHERE id = ? AND role = 'user'")->execute([$content, $id]);
    echo json_encode(['success' => true]);
}

function renameConversation($input) {
    $id    = (int)($input['conversation_id'] ?? 0);
    $title = trim($input['title'] ?? '');
    if (!$id || !$title) { echo json_encode(['error' => 'ID and title required']); return; }
    getDB()->prepare("UPDATE conversations SET title = ? WHERE id = ?")->execute([$title, $id]);
    echo json_encode(['success' => true]);
}
