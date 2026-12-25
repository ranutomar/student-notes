const crypto = require('crypto');
const { readDb, updateDb } = require('../config/db');

async function findUserByEmail(email) {
  const normalized = email.trim().toLowerCase();
  const db = await readDb();
  return db.users.find((u) => u.email === normalized) || null;
}

async function createUser({ name, email, passwordHash }) {
  const normalizedEmail = email.trim().toLowerCase();
  const now = new Date().toISOString();

  return updateDb((db) => {
    if (db.users.some((u) => u.email === normalizedEmail)) {
      const err = new Error('An account with this email already exists.');
      err.code = 'DUPLICATE_EMAIL';
      throw err;
    }

    const user = {
      _id: crypto.randomUUID(),
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(user);
    return user;
  });
}

module.exports = { findUserByEmail, createUser };
