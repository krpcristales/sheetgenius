/**
 * SheetGenius AI - Main Application Script
 */

const App = {
  currentConversationId: null,
  isGenerating: false,
  editingMessageId: null,
  settings: {},

  init() {
    this.loadSettings();
    this.loadConversations();
    this.bindEvents();
    this.autoResizeTextarea();
  },

  // ================================================
  // SETTINGS
  // ================================================
  async loadSettings() {
    try {
      const res = await fetch('api/settings.php');
      const data = await res.json();
      if (data.success) {
        this.settings = data.settings;
        this.applySettings(data.settings);
        this.populateSettingsForm(data.settings);
      }
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  },

  applySettings(settings) {
    // Site name
    if (settings.site_name) {
      document.querySelectorAll('.js-site-name').forEach(el => el.textContent = settings.site_name);
      document.title = settings.site_name;
    }

    // Logo
    if (settings.logo_path) {
      const logoContainers = document.querySelectorAll('.js-brand-logo-container');
      logoContainers.forEach(container => {
        container.innerHTML = `<img src="${settings.logo_path}" class="brand-logo-img" alt="Logo">`;
      });

      const previewEl = document.getElementById('logoPreview');
      if (previewEl) {
        previewEl.querySelector('img').src = settings.logo_path;
        previewEl.querySelector('.logo-preview-name').textContent = settings.logo_path.split('/').pop();
        previewEl.classList.add('visible');
      }
    }

    // Primary color
    if (settings.primary_color) {
      this.applyPrimaryColor(settings.primary_color);
    }

    // Footer
    if (settings.company_name) {
      const footerEl = document.querySelector('.js-company-name');
      if (footerEl) footerEl.textContent = settings.company_name;
    }

    // API key status
    this.updateApiStatus(settings.openrouter_api_key);
  },

  applyPrimaryColor(color) {
    const root = document.documentElement;
    root.style.setProperty('--primary', color);
    root.style.setProperty('--primary-dark', this.darkenColor(color, 15));
    root.style.setProperty('--primary-light', this.lightenColor(color, 10));
    root.style.setProperty('--primary-glow', this.hexToRgba(color, 0.15));
    root.style.setProperty('--primary-ultra-light', this.hexToRgba(color, 0.06));
  },

  hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  },

  darkenColor(hex, pct) {
    const num = parseInt(hex.slice(1), 16);
    const amt = Math.round(2.55 * pct);
    const R = Math.max(0, (num >> 16) - amt);
    const G = Math.max(0, (num >> 8 & 0x00FF) - amt);
    const B = Math.max(0, (num & 0x0000FF) - amt);
    return `#${(0x1000000 + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
  },

  lightenColor(hex, pct) {
    const num = parseInt(hex.slice(1), 16);
    const amt = Math.round(2.55 * pct);
    const R = Math.min(255, (num >> 16) + amt);
    const G = Math.min(255, (num >> 8 & 0x00FF) + amt);
    const B = Math.min(255, (num & 0x0000FF) + amt);
    return `#${(0x1000000 + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
  },

  populateSettingsForm(settings) {
    const fields = {
      'settingSiteName': settings.site_name,
      'settingCompanyName': settings.company_name,
      'settingApiKey': settings.openrouter_api_key,
      'settingPrimaryColorText': settings.primary_color,
      'settingModel': settings.default_model,
    };

    Object.entries(fields).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el && val) el.value = val;
    });

    const colorPreview = document.getElementById('colorPreview');
    const colorPicker = document.getElementById('settingPrimaryColor');
    if (colorPreview && settings.primary_color) {
      colorPreview.style.background = settings.primary_color;
    }
    if (colorPicker && settings.primary_color) {
      colorPicker.value = settings.primary_color;
    }
  },

  updateApiStatus(apiKey) {
    const statusEl = document.getElementById('apiKeyStatus');
    if (!statusEl) return;
    if (apiKey && apiKey.trim().length > 10) {
      statusEl.className = 'api-status api-status-active';
      statusEl.innerHTML = '<span class="api-status-dot"></span>Configured';
    } else {
      statusEl.className = 'api-status api-status-inactive';
      statusEl.innerHTML = '<span class="api-status-dot"></span>Not set';
    }
  },

  async saveSettings(e) {
    e.preventDefault();
    const btn = document.getElementById('saveSettingsBtn');
    btn.disabled = true;
    btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" /></svg> Saving...';

    const payload = {
      site_name: document.getElementById('settingSiteName')?.value,
      company_name: document.getElementById('settingCompanyName')?.value,
      openrouter_api_key: document.getElementById('settingApiKey')?.value,
      primary_color: document.getElementById('settingPrimaryColorText')?.value,
      default_model: document.getElementById('settingModel')?.value,
    };

    try {
      const res = await fetch('api/settings.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        this.applySettings(payload);
        this.showAlert('settingsAlert', 'success', 'Settings saved successfully!');
        this.showToast('Settings saved!', 'success');
      } else {
        this.showAlert('settingsAlert', 'danger', 'Failed to save settings.');
      }
    } catch (e) {
      this.showAlert('settingsAlert', 'danger', 'Network error. Please try again.');
    }

    btn.disabled = false;
    btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg> Save Changes';
  },

  async uploadLogo() {
    const input = document.getElementById('logoFileInput');
    if (!input.files[0]) return;

    const formData = new FormData();
    formData.append('logo', input.files[0]);

    try {
      const res = await fetch('api/settings.php', { method: 'POST', body: formData });
      const data = await res.json();

      if (data.success && data.logo_path) {
        const previewEl = document.getElementById('logoPreview');
        previewEl.querySelector('img').src = data.logo_path;
        previewEl.querySelector('.logo-preview-name').textContent = input.files[0].name;
        previewEl.classList.add('visible');

        document.querySelectorAll('.js-brand-logo-container').forEach(container => {
          container.innerHTML = `<img src="${data.logo_path}" class="brand-logo-img" alt="Logo">`;
        });

        this.showToast('Logo uploaded!', 'success');
      }
    } catch (e) {
      this.showToast('Upload failed', 'error');
    }
  },

  // ================================================
  // CONVERSATIONS
  // ================================================
  async loadConversations() {
    try {
      const res = await fetch('api/chat.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'get_conversations' }),
      });
      const data = await res.json();

      if (data.success) {
        this.renderConversationList(data.conversations);
      }
    } catch (e) {
      console.error('Failed to load conversations:', e);
    }
  },

  renderConversationList(conversations) {
    const container = document.getElementById('conversationList');
    if (!container) return;

    if (!conversations.length) {
      container.innerHTML = '<div class="empty-sidebar">No conversations yet</div>';
      return;
    }

    container.innerHTML = conversations.map(conv => `
      <div class="nav-item ${conv.id == this.currentConversationId ? 'active' : ''}" 
           data-conv-id="${conv.id}" onclick="App.loadConversation(${conv.id})">
        <svg class="nav-item-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" />
        </svg>
        <span class="nav-item-text">${this.escHtml(conv.title)}</span>
        <div class="nav-item-actions">
          <button class="nav-action-btn" title="Rename" onclick="event.stopPropagation(); App.startRenameConversation(${conv.id}, this)">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125" /></svg>
          </button>
          <button class="nav-action-btn" title="Delete" onclick="event.stopPropagation(); App.deleteConversation(${conv.id})">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>
          </button>
        </div>
      </div>
    `).join('');
  },

  async loadConversation(id) {
    this.currentConversationId = id;

    try {
      const res = await fetch('api/chat.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'get_messages', conversation_id: id }),
      });
      const data = await res.json();

      if (data.success) {
        const welcomeScreen = document.getElementById('welcomeScreen');
        const chatContainer = document.getElementById('chatContainer');
        if (welcomeScreen) welcomeScreen.style.display = 'none';
        if (chatContainer) chatContainer.style.display = 'flex';

        document.getElementById('chatTitle').textContent = data.title || 'Chat';

        const messagesEl = document.getElementById('chatMessages');
        messagesEl.innerHTML = '';

        data.messages.forEach(msg => {
          this.appendMessage(msg.role, msg.content, msg.id, msg.formula_type, false);
        });

        this.scrollToBottom();
        this.updateActiveConversation(id);
        this.loadConversations();

        // Mobile: close sidebar
        document.querySelector('.sidebar')?.classList.remove('open');
        document.querySelector('.sidebar-overlay')?.classList.remove('show');
      }
    } catch (e) {
      console.error('Failed to load conversation:', e);
    }
  },

  async newConversation() {
    this.currentConversationId = null;

    const welcomeScreen = document.getElementById('welcomeScreen');
    const chatContainer = document.getElementById('chatContainer');
    if (welcomeScreen) welcomeScreen.style.display = 'flex';
    if (chatContainer) chatContainer.style.display = 'none';

    document.getElementById('chatTitle').textContent = 'New Chat';
    this.updateActiveConversation(null);
  },

  async deleteConversation(id) {
    if (!confirm('Delete this conversation?')) return;

    try {
      await fetch('api/chat.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_conversation', conversation_id: id }),
      });

      if (this.currentConversationId == id) {
        this.newConversation();
      }
      this.loadConversations();
      this.showToast('Conversation deleted', 'info');
    } catch (e) {
      this.showToast('Failed to delete', 'error');
    }
  },

  startRenameConversation(id, btn) {
    const navItem = btn.closest('.nav-item');
    const textEl = navItem.querySelector('.nav-item-text');
    const currentTitle = textEl.textContent;

    textEl.innerHTML = `<input class="rename-input" type="text" value="${this.escHtml(currentTitle)}" maxlength="60">`;
    const input = textEl.querySelector('input');
    input.focus();
    input.select();

    const save = async () => {
      const newTitle = input.value.trim();
      if (newTitle && newTitle !== currentTitle) {
        await fetch('api/chat.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'rename_conversation', conversation_id: id, title: newTitle }),
        });
        this.loadConversations();
        if (this.currentConversationId == id) {
          document.getElementById('chatTitle').textContent = newTitle;
        }
      } else {
        textEl.textContent = currentTitle;
      }
    };

    input.addEventListener('blur', save);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); save(); }
      if (e.key === 'Escape') { textEl.textContent = currentTitle; }
    });
  },

  updateActiveConversation(id) {
    document.querySelectorAll('.nav-item[data-conv-id]').forEach(el => {
      el.classList.toggle('active', el.dataset.convId == id);
    });
  },

  // ================================================
  // CHAT / MESSAGING
  // ================================================
  async sendMessage() {
    if (this.isGenerating) return;

    const textarea = document.getElementById('chatInput');
    const message = textarea.value.trim();
    if (!message) return;

    this.isGenerating = true;
    textarea.value = '';
    this.resetTextareaHeight(textarea);
    this.setSendBtnState(false);

    // Show welcome → chat
    const welcomeScreen = document.getElementById('welcomeScreen');
    const chatContainer = document.getElementById('chatContainer');
    if (welcomeScreen) welcomeScreen.style.display = 'none';
    if (chatContainer) chatContainer.style.display = 'flex';

    // Append user message (temp)
    this.appendMessage('user', message, null, null, true);
    this.showTypingIndicator();
    this.scrollToBottom();

    try {
      const res = await fetch('api/chat.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          message,
          conversation_id: this.currentConversationId,
        }),
      });

      const data = await res.json();
      this.hideTypingIndicator();

      if (data.success) {
        this.currentConversationId = data.conversation_id;

        // Update last user message with real ID
        const lastUserMsg = document.querySelector('.message-wrapper.user-wrapper:last-of-type');
        if (lastUserMsg) lastUserMsg.dataset.msgId = data.user_message_id;

        // Append AI response
        this.appendMessage('assistant', data.response, data.assistant_message_id, data.formula_type, true);
        this.scrollToBottom();
        this.loadConversations();
        this.updateActiveConversation(data.conversation_id);

        // Update title
        document.getElementById('chatTitle').textContent = message.length > 40 ? message.substring(0, 40) + '...' : message;
      } else {
        this.appendMessage('assistant', `❌ **Error:** ${data.error || 'Something went wrong. Please try again.'}`, null, null, true);
        this.scrollToBottom();
      }
    } catch (e) {
      this.hideTypingIndicator();
      this.appendMessage('assistant', '❌ **Network Error:** Could not connect to the server. Please check your connection.', null, null, true);
      this.scrollToBottom();
    }

    this.isGenerating = false;
    this.setSendBtnState(true);
    textarea.focus();
  },

  appendMessage(role, content, msgId, formulaType, animate) {
    const messagesEl = document.getElementById('chatMessages');
    const isUser = role === 'user';
    const wrapperClass = isUser ? 'user-wrapper' : 'ai-wrapper';

    const platformLabel = formulaType ? this.getPlatformLabel(formulaType) : '';

    let bubbleContent = '';
    if (isUser) {
      bubbleContent = this.escHtml(content);
    } else {
      bubbleContent = platformLabel + this.formatAIResponse(content);
    }

    const actionsHTML = isUser ? `
      <div class="message-actions">
        <button class="msg-action-btn" onclick="App.copyMessage(this)" title="Copy">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" /></svg>
        </button>
        <button class="msg-action-btn" onclick="App.editMessage(this)" title="Edit">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125" /></svg>
        </button>
      </div>
    ` : `
      <div class="message-actions">
        <button class="msg-action-btn" onclick="App.copyMessage(this)" title="Copy response">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" /></svg>
        </button>
      </div>
    `;

    const avatarHTML = isUser ? `
      <div class="message-avatar avatar-user">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" /></svg>
      </div>
    ` : `
      <div class="message-avatar avatar-ai">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" /></svg>
      </div>
    `;

    const html = `
      <div class="message-group">
        <div class="message-wrapper ${wrapperClass} ${animate ? 'message-enter' : ''}" 
             data-msg-id="${msgId || ''}" 
             data-content="${isUser ? this.escAttr(content) : ''}">
          <div class="message-meta">
            ${isUser ? '' : avatarHTML}
            <span class="message-sender">${isUser ? 'You' : 'SheetGenius AI'}</span>
            ${isUser ? avatarHTML : ''}
          </div>
          <div class="message-bubble ${isUser ? 'user-bubble' : 'ai-bubble'}">
            ${bubbleContent}
          </div>
          ${actionsHTML}
        </div>
      </div>
    `;

    messagesEl.insertAdjacentHTML('beforeend', html);
  },

  getPlatformLabel(formulaType) {
    if (formulaType === 'google_sheets') {
      return `<span class="formula-type-tag ft-gsheets">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" style="width:10px;height:10px"><path stroke-linecap="round" stroke-linejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 0 1-1.125-1.125M3.375 19.5h1.5C5.496 19.5 6 18.996 6 18.375m-3.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-1.5A1.125 1.125 0 0 1 18 18.375M20.625 4.5H3.375m17.25 0c.621 0 1.125.504 1.125 1.125M20.625 4.5h-1.5C18.504 4.5 18 5.004 18 5.625m3.75 0v1.5c0 .621-.504 1.125-1.125 1.125M3.375 4.5c-.621 0-1.125.504-1.125 1.125M3.375 4.5h1.5C5.496 4.5 6 5.004 6 5.625m-3.75 0v1.5c0 .621.504 1.125 1.125 1.125m0 0h1.5m-1.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m1.5-3.75C5.496 8.25 6 7.746 6 7.125v-1.5M4.875 8.25C5.496 8.25 6 8.754 6 9.375v1.5m0-5.25v5.25m0-5.25C6 5.004 6.504 4.5 7.125 4.5h9.75c.621 0 1.125.504 1.125 1.125m1.125 2.625h1.5m-1.5 0A1.125 1.125 0 0 1 18 7.125v-1.5m1.125 2.625c-.621 0-1.125.504-1.125 1.125v1.5m2.625-2.625c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125M18 5.625v5.25M7.125 12h9.75m-9.75 0A1.125 1.125 0 0 1 6 10.875M7.125 12C6.504 12 6 12.504 6 13.125m0-2.25C6 11.496 5.496 12 4.875 12M18 10.875c0 .621-.504 1.125-1.125 1.125M18 10.875c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-12 5.25v-5.25m0 5.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125m-12 0v-1.5c0-.621-.504-1.125-1.125-1.125M18 18.375v-5.25m0 5.25v-1.5c0-.621.504-1.125 1.125-1.125M18 13.125v1.5c0 .621.504 1.125 1.125 1.125M18 13.125c0-.621.504-1.125 1.125-1.125M6 13.125v1.5c0 .621-.504 1.125-1.125 1.125M6 13.125C6 12.504 5.496 12 4.875 12m9.75-1.125c0-.621.504-1.125 1.125-1.125" /></svg>
        Google Sheets
      </span>`;
    } else if (formulaType === 'excel') {
      return `<span class="formula-type-tag ft-excel">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" style="width:10px;height:10px"><path stroke-linecap="round" stroke-linejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 0 1-1.125-1.125M3.375 19.5h1.5C5.496 19.5 6 18.996 6 18.375m-3.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-1.5A1.125 1.125 0 0 1 18 18.375M20.625 4.5H3.375m17.25 0c.621 0 1.125.504 1.125 1.125M20.625 4.5h-1.5C18.504 4.5 18 5.004 18 5.625m3.75 0v1.5c0 .621-.504 1.125-1.125 1.125M3.375 4.5c-.621 0-1.125.504-1.125 1.125M3.375 4.5h1.5C5.496 4.5 6 5.004 6 5.625m-3.75 0v1.5c0 .621.504 1.125 1.125 1.125m0 0h1.5m-1.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m1.5-3.75C5.496 8.25 6 7.746 6 7.125v-1.5M4.875 8.25C5.496 8.25 6 8.754 6 9.375v1.5m0-5.25v5.25m0-5.25C6 5.004 6.504 4.5 7.125 4.5h9.75c.621 0 1.125.504 1.125 1.125m1.125 2.625h1.5m-1.5 0A1.125 1.125 0 0 1 18 7.125v-1.5m1.125 2.625c-.621 0-1.125.504-1.125 1.125v1.5m2.625-2.625c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125M18 5.625v5.25M7.125 12h9.75m-9.75 0A1.125 1.125 0 0 1 6 10.875M7.125 12C6.504 12 6 12.504 6 13.125m0-2.25C6 11.496 5.496 12 4.875 12M18 10.875c0 .621-.504 1.125-1.125 1.125M18 10.875c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-12 5.25v-5.25m0 5.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125m-12 0v-1.5c0-.621-.504-1.125-1.125-1.125M18 18.375v-5.25m0 5.25v-1.5c0-.621.504-1.125 1.125-1.125M18 13.125v1.5c0 .621.504 1.125 1.125 1.125M18 13.125c0-.621.504-1.125 1.125-1.125M6 13.125v1.5c0 .621-.504 1.125-1.125 1.125M6 13.125C6 12.504 5.496 12 4.875 12m9.75-1.125c0-.621.504-1.125 1.125-1.125" /></svg>
        Excel
      </span>`;
    }
    return '';
  },

  formatAIResponse(content) {
    // Convert markdown-like to HTML
    let html = this.escHtml(content);

    // Code blocks with copy button
    html = html.replace(/```([^\n]*)\n([\s\S]*?)```/g, (match, lang, code) => {
      const cleanCode = code.trim();
      return `<pre><button class="copy-formula-btn" onclick="App.copyCode(this)">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" /></svg> Copy
      </button><code>${cleanCode}</code></pre>`;
    });

    // Inline code
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Bold
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // Italic
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    // Blockquote
    html = html.replace(/^&gt;\s(.+)$/gm, '<blockquote>$1</blockquote>');

    // Line breaks → paragraphs
    const lines = html.split('\n');
    let result = '';
    let inPre = false;

    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes('<pre>')) inPre = true;
      if (lines[i].includes('</pre>')) inPre = false;

      if (!inPre) {
        if (lines[i].trim() === '') {
          result += '</p><p>';
        } else {
          result += lines[i] + ' ';
        }
      } else {
        result += lines[i] + '\n';
      }
    }

    return `<p>${result}</p>`.replace(/<p><\/p>/g, '').replace(/<p>\s*(<pre>)/g, '$1').replace(/(<\/pre>)\s*<\/p>/g, '$1');
  },

  showTypingIndicator() {
    const messagesEl = document.getElementById('chatMessages');
    const html = `
      <div class="message-group" id="typingIndicator">
        <div class="message-wrapper ai-wrapper">
          <div class="message-meta">
            <div class="message-avatar avatar-ai">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" /></svg>
            </div>
            <span class="message-sender">SheetGenius AI</span>
          </div>
          <div class="typing-indicator">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </div>
        </div>
      </div>
    `;
    messagesEl.insertAdjacentHTML('beforeend', html);
    this.scrollToBottom();
  },

  hideTypingIndicator() {
    document.getElementById('typingIndicator')?.remove();
  },

  editMessage(btn) {
    const wrapper = btn.closest('.message-wrapper');
    const content = wrapper.dataset.content;
    const msgId = wrapper.dataset.msgId;

    document.getElementById('editModalContent').value = content;
    this.editingMessageId = msgId;
    this.editingWrapper = wrapper;

    document.getElementById('editModal').classList.add('show');
    document.getElementById('editModalContent').focus();
  },

  async saveEditedMessage() {
    const newContent = document.getElementById('editModalContent').value.trim();
    if (!newContent) return;

    if (this.editingMessageId) {
      try {
        await fetch('api/chat.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'edit_message', message_id: this.editingMessageId, content: newContent }),
        });
      } catch (e) {}
    }

    // Update in DOM
    if (this.editingWrapper) {
      const bubble = this.editingWrapper.querySelector('.message-bubble');
      bubble.textContent = newContent;
      this.editingWrapper.dataset.content = newContent;
    }

    document.getElementById('editModal').classList.remove('show');
    this.showToast('Message updated', 'success');
  },

  copyMessage(btn) {
    const wrapper = btn.closest('.message-wrapper');
    const isUser = wrapper.classList.contains('user-wrapper');

    let text;
    if (isUser) {
      text = wrapper.dataset.content;
    } else {
      text = wrapper.querySelector('.message-bubble').innerText;
    }

    this.copyToClipboard(text);
    this.showToast('Copied to clipboard!', 'success');
  },

  copyCode(btn) {
    const code = btn.nextElementSibling?.textContent;
    if (code) {
      this.copyToClipboard(code.trim());
      btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" style="width:11px;height:11px"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg> Copied!`;
      setTimeout(() => {
        btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" style="width:11px;height:11px"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" /></svg> Copy`;
      }, 2000);
    }
  },

  async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  },

  insertPrompt(text) {
    const textarea = document.getElementById('chatInput');
    textarea.value = text;
    textarea.focus();
    this.autoResizeTextarea(textarea);
  },

  scrollToBottom() {
    const el = document.getElementById('chatMessages');
    if (el) el.scrollTop = el.scrollHeight;
  },

  setSendBtnState(enabled) {
    const btn = document.getElementById('sendBtn');
    if (btn) btn.disabled = !enabled;
  },

  // ================================================
  // TAB SWITCHING
  // ================================================
  switchTab(tab) {
    document.querySelectorAll('.tab-view').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.sidebar-nav-main-item').forEach(el => el.classList.remove('active'));

    document.getElementById(`tab-${tab}`)?.classList.add('active');
    document.querySelector(`[data-tab="${tab}"]`)?.classList.add('active');

    // Mobile: close sidebar
    document.querySelector('.sidebar')?.classList.remove('open');
    document.querySelector('.sidebar-overlay')?.classList.remove('show');
  },

  // ================================================
  // UI HELPERS
  // ================================================
  bindEvents() {
    // Send on Enter (Shift+Enter for newline)
    const textarea = document.getElementById('chatInput');
    textarea?.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    textarea?.addEventListener('input', () => this.autoResizeTextarea(textarea));

    // Color picker sync
    const colorPicker = document.getElementById('settingPrimaryColor');
    const colorText = document.getElementById('settingPrimaryColorText');
    const colorPreview = document.getElementById('colorPreview');

    colorPicker?.addEventListener('input', e => {
      if (colorText) colorText.value = e.target.value;
      if (colorPreview) colorPreview.style.background = e.target.value;
      this.applyPrimaryColor(e.target.value);
    });

    colorText?.addEventListener('input', e => {
      const val = e.target.value;
      if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
        if (colorPicker) colorPicker.value = val;
        if (colorPreview) colorPreview.style.background = val;
        this.applyPrimaryColor(val);
      }
    });

    // Logo upload
    document.getElementById('logoFileInput')?.addEventListener('change', () => this.uploadLogo());

    // Mobile menu toggle
    document.getElementById('menuToggle')?.addEventListener('click', () => {
      document.querySelector('.sidebar')?.classList.toggle('open');
      document.querySelector('.sidebar-overlay')?.classList.toggle('show');
    });

    document.querySelector('.sidebar-overlay')?.addEventListener('click', () => {
      document.querySelector('.sidebar')?.classList.remove('open');
      document.querySelector('.sidebar-overlay')?.classList.remove('show');
    });

    // Close edit modal on overlay click
    document.getElementById('editModal')?.addEventListener('click', e => {
      if (e.target === e.currentTarget) {
        e.currentTarget.classList.remove('show');
      }
    });

    // API key visibility toggle
    document.getElementById('toggleApiKey')?.addEventListener('click', () => {
      const input = document.getElementById('settingApiKey');
      const icon = document.getElementById('toggleApiKeyIcon');
      if (input.type === 'password') {
        input.type = 'text';
        icon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>`;
      } else {
        input.type = 'password';
        icon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>`;
      }
    });
  },

  autoResizeTextarea(el) {
    const textarea = el || document.getElementById('chatInput');
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 140) + 'px';
  },

  resetTextareaHeight(textarea) {
    textarea.style.height = '24px';
  },

  showAlert(id, type, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = `alert alert-${type} show`;
    el.querySelector('.alert-msg').textContent = msg;
    setTimeout(() => el.classList.remove('show'), 4000);
  },

  showToast(msg, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const icons = {
      success: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>`,
      error: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>`,
      info: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" /></svg>`,
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `${icons[type] || icons.info} ${this.escHtml(msg)}`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(20px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  },

  escHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  },

  escAttr(str) {
    if (!str) return '';
    return str.replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  },
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => App.init());
