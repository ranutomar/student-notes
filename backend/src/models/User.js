const crypto = require('crypto');
const { readDb, updateDb } = require('../config/db');

async function findUserById(id) {
  const db = await readDb();
  return db.users.find((u) => u._id === id) || null;
}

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

async function updateUserById(id, updates) {
  return updateDb((db) => {
    const user = db.users.find((u) => u._id === id);
    if (!user) return null;
    if (updates.name !== undefined) user.name = updates.name.trim();
    if (updates.passwordHash !== undefined) user.passwordHash = updates.passwordHash;
    user.updatedAt = new Date().toISOString();
    return user;
  });
}

module.exports = { findUserById, findUserByEmail, createUser, updateUserById };
