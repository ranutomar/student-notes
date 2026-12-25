const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { connectDB } = require('./config/db');
const authRoutes = require('./routes/auth');
const notesRoutes = require('./routes/notes');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const FRONTEND_DIR = path.resolve(__dirname, '../../frontend');

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({
    ok: true,
    dbConnected,
    message: dbConnected
      ? 'Server and MongoDB Atlas are connected.'
      : 'Server is running, waiting for MongoDB Atlas connection.',
  });
});

function requireDatabase(req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error:
        'Database is not connected yet. Please configure MONGODB_URI in backend/.env.',
    });
  }
  return next();
}

app.use('/api/auth', requireDatabase, authRoutes);
app.use('/api/notes', requireDatabase, notesRoutes);

app.use(express.static(FRONTEND_DIR));

app.get('*', (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

async function startServer() {
  try {
    await connectDB();
  } catch (err) {
    console.error('MongoDB Atlas connection failed:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`Student Notes server listening on http://localhost:${PORT}`);
  });
}

startServer();
