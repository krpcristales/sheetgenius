# SheetGenius AI

An AI-powered spreadsheet formula assistant that converts plain language problems into accurate Excel and Google Sheets formulas.

## Features

- **ChatGPT-style interface** — Natural conversation flow with AI responses
- **Platform commands** — Use `/excel`, `/gsheet`, `/sheet`, or `/googlesheet` to target specific platforms
- **Hover actions** — Hover over messages to edit (user) or copy (AI) them
- **Conversation history** — All chats stored in SQLite with sidebar navigation
- **Settings module** — Customize site name, logo, primary color, and API key
- **AJAX-powered** — All interactions update dynamically without page refresh
- **SQLite database** — Stored locally, accessible via DB Browser for SQLite

## Requirements

- PHP 7.4+ with SQLite3 and cURL extensions
- A web server (Apache, Nginx, or PHP built-in server)
- Bootstrap 5 (place in `/bootstrap` folder — see below)

## Setup

### 1. Bootstrap Installation

Download Bootstrap 5 from [getbootstrap.com](https://getbootstrap.com/docs/5.3/getting-started/download/)

Extract and place in the root directory so the structure looks like:
```
sheetgenius/
  bootstrap/
    css/
      bootstrap.min.css
    js/
      bootstrap.bundle.min.js
```

### 2. Web Server

**Option A: PHP Built-in Server**
```bash
cd sheetgenius
php -S localhost:8080
```
Then visit: http://localhost:8080

**Option B: Apache/Nginx**
Point your virtual host document root to the `sheetgenius/` folder.

### 3. OpenRouter API Key

1. Visit [openrouter.ai](https://openrouter.ai) and create a free account
2. Generate an API key at [openrouter.ai/keys](https://openrouter.ai/keys)
3. Go to **Settings** tab in SheetGenius AI
4. Paste your API key and click **Save Changes**

The free tier supports models like:
- Mistral 7B Instruct
- Llama 3.1 8B
- Gemma 2 9B
- Qwen 2 7B

## Usage

### Chat Commands
| Command | Platform |
|---------|----------|
| `/excel [problem]` | Microsoft Excel |
| `/gsheet [problem]` | Google Sheets |
| `/sheet [problem]` | Google Sheets |
| `/googlesheet [problem]` | Google Sheets |
| `[no command]` | Excel (default) |

### Examples
```
/excel Sum sales in column B where region in column A is "North"
/gsheet Find the average of the top 5 values in a range
Calculate compound interest given principal, rate, and years
```

## Database

The SQLite database is automatically created at `database/sheetgenius.db` on first run.

**Tables:**
- `conversations` — Chat sessions
- `messages` — Individual messages with roles and content
- `settings` — System configuration key-value pairs

Open `database/sheetgenius.db` in [DB Browser for SQLite](https://sqlitebrowser.org/) to inspect or manage data.

## Project Structure

```
sheetgenius/
├── index.php               # Main entry point
├── api/
│   ├── chat.php            # Chat & conversation API
│   └── settings.php        # Settings CRUD API
├── assets/
│   ├── css/app.css         # Main stylesheet
│   └── js/app.js           # Frontend application logic
├── bootstrap/              # Bootstrap 5 (add manually)
│   ├── css/bootstrap.min.css
│   └── js/bootstrap.bundle.min.js
├── config/
│   └── database.php        # DB connection & initialization
├── database/
│   └── sheetgenius.db      # SQLite DB (auto-created)
└── uploads/
    └── logos/              # Uploaded logo files
```

## Customization

All settings are available in the **Settings** tab:
- **Site Name** — Shown in sidebar and browser title
- **Company Name** — Displayed in footer
- **Logo** — Upload PNG/JPG/SVG logo for sidebar branding
- **Primary Color** — Hex color with live preview

---

© Vexis Solutions
