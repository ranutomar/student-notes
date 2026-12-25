const crypto = require('crypto');
const { readDb, updateDb } = require('../config/db');

async function findNotesByUser(
  userId,
  { search = '', tag = '', pinned = false, archived = false, untagged = false } = {}
) {
  const db = await readDb();
  const userNotes = db.notes.filter((n) => n.user === userId);

  const tagSet = new Set();
  for (const note of userNotes) {
    if (Boolean(note.archived) !== Boolean(archived)) continue;
    if (Array.isArray(note.tags)) {
      for (const t of note.tags) {
        if (t) tagSet.add(t);
      }
    }
  }

  const normalizedSearch = search.trim().toLowerCase();
  const normalizedTag = tag.trim().toLowerCase();

  const filtered = userNotes.filter((note) => {
    if (Boolean(note.archived) !== Boolean(archived)) return false;
    if (pinned && !note.pinned) return false;
    if (untagged && Array.isArray(note.tags) && note.tags.length > 0) return false;
    if (normalizedTag && (!Array.isArray(note.tags) || !note.tags.includes(normalizedTag))) {
      return false;
    }
    if (normalizedSearch) {
      const inTitle = (note.title || '').toLowerCase().includes(normalizedSearch);
      const inContent = (note.content || '').toLowerCase().includes(normalizedSearch);
      const inTags =
        Array.isArray(note.tags) &&
        note.tags.some((t) => t.toLowerCase().includes(normalizedSearch));
      if (!inTitle && !inContent && !inTags) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  return {
    notes: filtered,
    tags: Array.from(tagSet).sort((a, b) => a.localeCompare(b)),
  };
}

async function findNoteById(id, userId) {
  const db = await readDb();
  return db.notes.find((n) => n._id === id && n.user === userId) || null;
}

async function createNote({
  user,
  title,
  content = '',
  tags = [],
  pinned = false,
  color = 'default',
}) {
  const now = new Date().toISOString();
  return updateDb((db) => {
    const note = {
      _id: crypto.randomUUID(),
      user,
      title: title.trim(),
      content: content.trim(),
      tags,
      pinned: Boolean(pinned),
      archived: false,
      color,
      createdAt: now,
      updatedAt: now,
    };
    db.notes.push(note);
    return note;
  });
}

async function updateNoteById(id, userId, updates) {
  return updateDb((db) => {
    const note = db.notes.find((n) => n._id === id && n.user === userId);
    if (!note) return null;

    if (updates.title !== undefined) note.title = updates.title;
    if (updates.content !== undefined) note.content = updates.content;
    if (updates.tags !== undefined) note.tags = updates.tags;
    if (updates.pinned !== undefined) note.pinned = updates.pinned;
    if (updates.color !== undefined) note.color = updates.color;
    note.updatedAt = new Date().toISOString();
    return note;
  });
}

async function toggleNotePin(id, userId, pinned) {
  return updateDb((db) => {
    const note = db.notes.find((n) => n._id === id && n.user === userId);
    if (!note) return null;

    note.pinned = typeof pinned === 'boolean' ? pinned : !note.pinned;
    note.updatedAt = new Date().toISOString();
    return note;
  });
}

async function toggleNoteArchive(id, userId, archived) {
  return updateDb((db) => {
    const note = db.notes.find((n) => n._id === id && n.user === userId);
    if (!note) return null;

    note.archived = typeof archived === 'boolean' ? archived : !Boolean(note.archived);
    if (note.archived) {
      note.pinned = false;
    }
    note.updatedAt = new Date().toISOString();
    return note;
  });
}

async function deleteNoteById(id, userId) {
  return updateDb((db) => {
    const idx = db.notes.findIndex((n) => n._id === id && n.user === userId);
    if (idx === -1) return false;
    db.notes.splice(idx, 1);
    return true;
  });
}

async function getNoteStats(userId) {
  const db = await readDb();
  const userNotes = db.notes.filter((n) => n.user === userId);
  const tagSet = new Set();
  let pinned = 0;
  let archived = 0;

  for (const n of userNotes) {
    if (n.archived) {
      archived += 1;
    } else if (n.pinned) {
      pinned += 1;
    }
    if (Array.isArray(n.tags)) {
      for (const t of n.tags) {
        if (t) tagSet.add(t);
      }
    }
  }

  return {
    total: userNotes.length,
    active: userNotes.length - archived,
    pinned,
    archived,
    tagsCount: tagSet.size,
  };
}

async function exportUserNotes(userId) {
  const db = await readDb();
  return db.notes
    .filter((n) => n.user === userId)
    .map(({ title, content, tags, pinned, archived, color, createdAt, updatedAt }) => ({
      title,
      content: content || '',
      tags: Array.isArray(tags) ? tags : [],
      pinned: Boolean(pinned),
      archived: Boolean(archived),
      color: color || 'default',
      createdAt,
      updatedAt,
    }));
}

async function deleteArchivedNotesByUser(userId) {
  return updateDb((db) => {
    const before = db.notes.length;
    db.notes = db.notes.filter((n) => !(n.user === userId && n.archived));
    return before - db.notes.length;
  });
}

module.exports = {
  findNotesByUser,
  findNoteById,
  getNoteStats,
  exportUserNotes,
  createNote,
  updateNoteById,
  toggleNotePin,
  toggleNoteArchive,
  deleteNoteById,
  deleteArchivedNotesByUser,
};
