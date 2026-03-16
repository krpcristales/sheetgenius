<?php
require_once dirname(__FILE__) . '/config/database.php';

// Pre-load settings for initial render
$siteName = getSetting('site_name') ?: 'SheetGenius AI';
$logoPath = getSetting('logo_path') ?: '';
$primaryColor = getSetting('primary_color') ?: '#2563eb';
$companyName = getSetting('company_name') ?: 'Vexis Solutions';
$apiKey = getSetting('openrouter_api_key') ?: '';
$defaultModel = getSetting('default_model') ?: 'mistralai/mistral-7b-instruct:free';
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= htmlspecialchars($siteName) ?></title>
  <meta name="description" content="AI-powered spreadsheet formula generator. Convert plain language problems into accurate Excel and Google Sheets formulas instantly.">

  <!-- Bootstrap CSS (from local bootstrap folder) -->
  <link rel="stylesheet" href="bootstrap/css/bootstrap.min.css">

  <!-- App CSS -->
  <link rel="stylesheet" href="assets/css/app.css">

  <!-- Inline initial primary color to prevent FOUC -->
  <style>
    :root {
      --primary: <?= htmlspecialchars($primaryColor) ?>;
      --primary-dark: #1d4ed8;
      --primary-light: #3b82f6;
      --primary-glow: rgba(37, 99, 235, 0.15);
      --primary-ultra-light: rgba(37, 99, 235, 0.06);
    }
  </style>
</head>
<body>

<!-- Mobile Sidebar Overlay -->
<div class="sidebar-overlay" onclick="App.switchTab && document.querySelector('.sidebar').classList.remove('open')"></div>

<!-- Main App Layout -->
<div class="app-wrapper">

  <!-- ============================================
       SIDEBAR
  ============================================= -->
  <aside class="sidebar">
    <div class="sidebar-header">
      <!-- Brand -->
      <a href="#" class="brand" onclick="App.newConversation(); return false;">
        <div class="js-brand-logo-container brand-icon">
          <?php if ($logoPath): ?>
            <img src="<?= htmlspecialchars($logoPath) ?>" class="brand-logo-img" alt="Logo">
          <?php else: ?>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" />
            </svg>
          <?php endif; ?>
        </div>
        <span class="brand-name js-site-name"><?= htmlspecialchars($siteName) ?></span>
      </a>

      <!-- New Chat Button -->
      <button class="btn-new-chat" onclick="App.newConversation()">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
        New Chat
      </button>
    </div>

    <!-- Conversation List -->
    <nav class="sidebar-nav">
      <div class="nav-section-label">Recent Chats</div>
      <div id="conversationList">
        <!-- Loaded via AJAX -->
      </div>
    </nav>

    <!-- Bottom Nav -->
    <div class="sidebar-bottom">
      <div class="sidebar-nav-main-item active" data-tab="chat" onclick="App.switchTab('chat')">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" />
        </svg>
        Chat
      </div>
      <div class="sidebar-nav-main-item" data-tab="settings" onclick="App.switchTab('settings')">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
        </svg>
        Settings
      </div>
    </div>
  </aside>

  <!-- ============================================
       MAIN CONTENT
  ============================================= -->
  <div class="main-content">

    <!-- ==========================================
         CHAT TAB
    ========================================== -->
    <div id="tab-chat" class="tab-view active">

      <!-- Topbar -->
      <div class="chat-topbar">
        <!-- Mobile menu toggle -->
        <button id="menuToggle" class="menu-toggle" style="background:none;border:none;cursor:pointer;padding:4px;display:none;align-items:center;">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" style="width:22px;height:22px;color:#64748b">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>
        <span id="chatTitle" class="chat-topbar-title">New Chat</span>
      </div>

      <!-- Messages -->
      <div id="chatMessages" class="chat-messages">

        <!-- Welcome Screen -->
        <div id="welcomeScreen" class="welcome-screen" style="display:flex;">
          <div class="welcome-icon">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" />
            </svg>
          </div>
          <h1 class="welcome-title">Welcome to <span class="js-site-name"><?= htmlspecialchars($siteName) ?></span></h1>
          <p class="welcome-subtitle">Describe your spreadsheet problem in plain language and I'll generate the exact formula you need — no syntax memorization required.</p>

          <!-- Command Chips -->
          <div class="welcome-commands">
            <div class="cmd-chip" onclick="App.insertPrompt('/excel ')">
              <span class="chip-cmd">/excel</span> Microsoft Excel
            </div>
            <div class="cmd-chip" onclick="App.insertPrompt('/gsheet ')">
              <span class="chip-cmd">/gsheet</span> Google Sheets
            </div>
            <div class="cmd-chip" onclick="App.insertPrompt('/sheet ')">
              <span class="chip-cmd">/sheet</span> Short alias
            </div>
          </div>

          <!-- Example Prompts -->
          <div class="example-prompts">
            <div class="example-card" onclick="App.insertPrompt('Sum all values in column B if column A says \'Approved\'')">
              <span class="example-card-icon">📊</span>
              <p class="example-card-text">Sum values in column B where column A says "Approved"</p>
            </div>
            <div class="example-card" onclick="App.insertPrompt('/excel Find the highest sales number from a list in column C and return the rep name from column B')">
              <span class="example-card-icon">🔍</span>
              <p class="example-card-text">Find the highest sales and return the rep name</p>
            </div>
            <div class="example-card" onclick="App.insertPrompt('/gsheet Count how many cells in a range contain a specific text value')">
              <span class="example-card-icon">🔢</span>
              <p class="example-card-text">Count cells containing a specific text value</p>
            </div>
            <div class="example-card" onclick="App.insertPrompt('Calculate the number of working days between two dates, excluding weekends and holidays')">
              <span class="example-card-icon">📅</span>
              <p class="example-card-text">Count working days between two dates</p>
            </div>
          </div>
        </div>

        <!-- Chat Container (hidden until first message) -->
        <div id="chatContainer" style="display:none; flex-direction:column; width:100%;">
        </div>

      </div>

      <!-- Input Area -->
      <div class="chat-input-area">
        <div class="chat-input-container">
          <div class="chat-input-wrapper">
            <textarea
              id="chatInput"
              class="chat-textarea"
              placeholder="Describe your spreadsheet problem... (use /excel or /gsheet to specify platform)"
              rows="1"
              maxlength="2000"
            ></textarea>
            <button id="sendBtn" class="send-btn" onclick="App.sendMessage()" title="Send (Enter)">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
              </svg>
            </button>
          </div>
          <div class="input-hint">
            Press <kbd style="font-family:inherit;font-size:11px;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:4px;padding:1px 5px;">Enter</kbd> to send &nbsp;·&nbsp;
            <span class="hint-cmd">/excel</span> for Excel &nbsp;·&nbsp;
            <span class="hint-cmd">/gsheet</span> for Google Sheets
          </div>
        </div>
      </div>
    </div>

    <!-- ==========================================
         SETTINGS TAB
    ========================================== -->
    <div id="tab-settings" class="tab-view">
      <div class="settings-topbar">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" style="width:20px;height:20px;color:var(--text-secondary);margin-right:10px;">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
        </svg>
        <span class="settings-topbar-title">System Settings</span>
      </div>

      <div class="settings-content">
        <form class="settings-grid" onsubmit="App.saveSettings(event)">

          <!-- AI Configuration -->
          <div class="settings-card">
            <div class="settings-card-header">
              <div class="settings-card-icon">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" />
                </svg>
              </div>
              <div>
                <div class="settings-card-title">AI Configuration</div>
                <div class="settings-card-desc">Configure the AI model and API access</div>
              </div>
            </div>
            <div class="settings-card-body">
              <div class="mb-3">
                <label class="form-label">
                  OpenRouter API Key
                  <span id="apiKeyStatus" class="api-status api-status-<?= $apiKey ? 'active' : 'inactive' ?>">
                    <span class="api-status-dot"></span>
                    <?= $apiKey ? 'Configured' : 'Not set' ?>
                  </span>
                </label>
                <div class="input-group-custom">
                  <input type="password" id="settingApiKey" class="form-control form-control-mono" placeholder="sk-or-v1-..." value="<?= htmlspecialchars($apiKey) ?>">
                  <button type="button" class="toggle-visibility" id="toggleApiKey" title="Toggle visibility">
                    <span id="toggleApiKeyIcon">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
                    </span>
                  </button>
                </div>
                <p class="form-hint">Get your free API key from <a href="https://openrouter.ai/keys" target="_blank" style="color:var(--primary);">openrouter.ai/keys</a></p>
              </div>

              <div class="mb-3">
                <label class="form-label">AI Model</label>
                <select id="settingModel" class="model-select">
                  <option value="mistralai/mistral-7b-instruct:free" <?= $defaultModel === 'mistralai/mistral-7b-instruct:free' ? 'selected' : '' ?>>Mistral 7B Instruct (Free)</option>
                  <option value="meta-llama/llama-3.1-8b-instruct:free" <?= $defaultModel === 'meta-llama/llama-3.1-8b-instruct:free' ? 'selected' : '' ?>>Llama 3.1 8B Instruct (Free)</option>
                  <option value="google/gemma-2-9b-it:free" <?= $defaultModel === 'google/gemma-2-9b-it:free' ? 'selected' : '' ?>>Gemma 2 9B (Free)</option>
                  <option value="qwen/qwen-2-7b-instruct:free" <?= $defaultModel === 'qwen/qwen-2-7b-instruct:free' ? 'selected' : '' ?>>Qwen 2 7B (Free)</option>
                  <option value="microsoft/phi-3-mini-128k-instruct:free" <?= $defaultModel === 'microsoft/phi-3-mini-128k-instruct:free' ? 'selected' : '' ?>>Phi-3 Mini 128K (Free)</option>
                  <option value="openai/gpt-4o-mini" <?= $defaultModel === 'openai/gpt-4o-mini' ? 'selected' : '' ?>>GPT-4o Mini (Paid)</option>
                  <option value="anthropic/claude-3-haiku" <?= $defaultModel === 'anthropic/claude-3-haiku' ? 'selected' : '' ?>>Claude 3 Haiku (Paid)</option>
                </select>
                <p class="form-hint">Free models work great for formula generation. Paid models offer higher accuracy.</p>
              </div>
            </div>
          </div>

          <!-- Branding -->
          <div class="settings-card">
            <div class="settings-card-header">
              <div class="settings-card-icon">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9.53 16.122a3 3 0 0 0-5.78 1.128 2.25 2.25 0 0 1-2.4 2.245 4.5 4.5 0 0 0 8.4-2.245c0-.399-.078-.78-.22-1.128Zm0 0a15.998 15.998 0 0 0 3.388-1.62m-5.043-.025a15.994 15.994 0 0 1 1.622-3.395m3.42 3.42a15.995 15.995 0 0 0 4.764-4.648l3.876-5.814a1.151 1.151 0 0 0-1.597-1.597L14.146 6.32a15.996 15.996 0 0 0-4.649 4.763m3.42 3.42a6.776 6.776 0 0 0-3.42-3.42" />
                </svg>
              </div>
              <div>
                <div class="settings-card-title">Branding</div>
                <div class="settings-card-desc">Customize the look and feel of your platform</div>
              </div>
            </div>
            <div class="settings-card-body">
              <div class="mb-3">
                <label class="form-label">Site Name</label>
                <input type="text" id="settingSiteName" class="form-control" placeholder="SheetGenius AI" maxlength="60" value="<?= htmlspecialchars($siteName) ?>">
              </div>

              <div class="mb-3">
                <label class="form-label">Company Name</label>
                <input type="text" id="settingCompanyName" class="form-control" placeholder="Vexis Solutions" maxlength="80" value="<?= htmlspecialchars($companyName) ?>">
                <p class="form-hint">Displayed in the footer</p>
              </div>

              <div class="mb-3">
                <label class="form-label">Primary Color</label>
                <div class="color-picker-wrapper">
                  <div style="position:relative;">
                    <div id="colorPreview" class="color-preview" style="background:<?= htmlspecialchars($primaryColor) ?>;">
                      <input type="color" id="settingPrimaryColor" value="<?= htmlspecialchars($primaryColor) ?>">
                    </div>
                  </div>
                  <input type="text" id="settingPrimaryColorText" class="form-control form-control-mono" placeholder="#2563eb" maxlength="7" value="<?= htmlspecialchars($primaryColor) ?>">
                </div>
                <p class="form-hint">Changes apply instantly as a preview</p>
              </div>

              <div class="mb-3">
                <label class="form-label">Logo</label>
                <div class="logo-upload-area">
                  <input type="file" id="logoFileInput" accept="image/*">
                  <div class="logo-upload-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
                    </svg>
                  </div>
                  <p class="logo-upload-text">Click to upload logo</p>
                  <p class="logo-upload-hint">PNG, JPG, SVG, WebP up to 2MB</p>
                </div>
                <div id="logoPreview" class="logo-preview <?= $logoPath ? 'visible' : '' ?>">
                  <img src="<?= htmlspecialchars($logoPath) ?>" alt="Logo">
                  <span class="logo-preview-name"><?= $logoPath ? basename($logoPath) : '' ?></span>
                  <button type="button" class="btn-remove-logo" onclick="document.getElementById('logoFileInput').value=''">Remove</button>
                </div>
              </div>
            </div>
          </div>

          <!-- Save -->
          <div style="display:flex;align-items:center;gap:12px;">
            <button type="submit" id="saveSettingsBtn" class="btn-primary">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
              Save Changes
            </button>
          </div>

          <div id="settingsAlert" class="alert">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" />
            </svg>
            <span class="alert-msg"></span>
          </div>

        </form>
      </div>
    </div>

  </div><!-- /main-content -->
</div><!-- /app-wrapper -->

<!-- Footer -->
<footer class="app-footer">
  <span class="footer-text">
    &copy; <?= date('Y') ?> <span class="js-company-name"><?= htmlspecialchars($companyName) ?></span>
    &nbsp;·&nbsp; Powered by SheetGenius AI
  </span>
</footer>

<!-- Edit Message Modal -->
<div class="modal-overlay" id="editModal">
  <div class="modal-box">
    <div class="modal-title">Edit Message</div>
    <textarea class="modal-textarea" id="editModalContent" rows="4" maxlength="2000"></textarea>
    <div class="modal-footer">
      <button class="btn-cancel" onclick="document.getElementById('editModal').classList.remove('show')">Cancel</button>
      <button class="btn-primary" onclick="App.saveEditedMessage()">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" style="width:14px;height:14px;"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
        Save
      </button>
    </div>
  </div>
</div>

<!-- Toast Container -->
<div class="toast-container" id="toastContainer"></div>

<!-- Bootstrap JS -->
<script src="bootstrap/js/bootstrap.bundle.min.js"></script>

<!-- App JS -->
<script src="assets/js/app.js"></script>

</body>
</html>
