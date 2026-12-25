# Student Notes

A full-stack student notes application built with vanilla HTML, CSS, and JavaScript in `frontend/`, Node.js + Express in `backend/`, and MongoDB Atlas for persistence.

## Features

- **Authentication**: Sign up, log in, and log out using `bcryptjs`-hashed passwords and JWT sessions stored in `httpOnly` cookies.
- **Notes Management**: Create, edit, and delete notes with instant confirmation dialogs.
- **Search & Tags**: Search across titles, content, and tags, or filter by `#tag` chips.
- **Pin Notes**: Pin important notes to keep them at the top.
- **Dark Mode**: Respects system color scheme by default with a persistent light/dark override toggle.
- **Mobile Layout**: Responsive single-column layout and floating action button on smaller screens.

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

Copy `backend/.env.example` to `backend/.env` and fill in your values:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/student-notes?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_ORIGIN=http://localhost:5000
```

> **Note:** `backend/.env` is listed in `.gitignore` and should never be committed.

### 3. Run the App

```bash
cd backend
npm start
```

Open `http://localhost:5000` in your browser.
