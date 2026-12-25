# Student Notes

A full-stack student notes application built with vanilla HTML, CSS, and JavaScript in `frontend/`, Node.js + Express in `backend/`, and a local JSON file database (`backend/data/db.json`, ignored by Git).

## Features

- **Authentication & Account**: Sign up, log in, log out, update display name, and change password using `bcryptjs`-hashed passwords and JWT sessions in `httpOnly` cookies.
- **Notes Management**: Create, read, edit, duplicate, archive/restore, and delete notes with unsaved-changes and delete confirmations.
- **Organization**: Search across titles/content/tags, filter by `#tag`, `Pinned`, `Untagged`, or `Archived`, sort by updated/created/title, and color-code cards.
- **Study Tools**: Safe Markdown preview, interactive checklists in the Note Reader, live word/character counters, bulk multi-select actions, and JSON/Markdown export & JSON import.
- **Theme & Layout**: System-aware dark mode with persistent toggle, compact/comfortable grid density, keyboard shortcuts (`n`, `/`, `Ctrl+Enter`, `?`), and a mobile-friendly layout.

## Project Structure

```text
student-notes/
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── middleware/auth.js
│   │   ├── models/Note.js
│   │   ├── models/User.js
│   │   ├── routes/auth.js
│   │   ├── routes/notes.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── .gitignore
└── README.md
```

## Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Copy `backend/.env.example` to `backend/.env` and customize if needed:

```env
PORT=5000
DB_FILE=./data/db.json
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_ORIGIN=http://localhost:5000
```

> **Note:** `backend/.env` and `backend/data/` are listed in `.gitignore` and should never be committed.

### 3. Run the App

```bash
cd backend
npm start
```

Open `http://localhost:5000` in your browser.
