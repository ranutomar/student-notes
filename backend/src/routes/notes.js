const express = require('express');
const {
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
} = require('../models/Note');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

const ALLOWED_COLORS = new Set(['default', 'blue', 'green', 'amber', 'rose', 'purple']);

function normalizeColor(rawColor) {
  if (typeof rawColor !== 'string') return 'default';
  const cleaned = rawColor.trim().toLowerCase();
  return ALLOWED_COLORS.has(cleaned) ? cleaned : 'default';
}

function normalizeTags(rawTags) {
  if (!Array.isArray(rawTags)) {
    if (typeof rawTags === 'string') {
      rawTags = rawTags.split(',');
    } else {
      return [];
    }
  }
  const seen = new Set();
  const normalized = [];
  for (const tag of rawTags) {
    if (typeof tag !== 'string') continue;
    const cleaned = tag.trim().toLowerCase().replace(/^#+/, '');
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      normalized.push(cleaned.slice(0, 32));
    }
  }
  return normalized.slice(0, 12);
}

router.get('/', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const tag = typeof req.query.tag === 'string' ? req.query.tag : '';
    const pinned = req.query.pinned === 'true';
    const archived = req.query.archived === 'true';
    const untagged = req.query.untagged === 'true';

    const result = await findNotesByUser(req.user.id, {
      search,
      tag,
      pinned,
      archived,
      untagged,
    });
    return res.json(result);
  } catch (err) {
    console.error('Get notes error:', err);
    return res.status(500).json({ error: 'Failed to load notes.' });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const stats = await getNoteStats(req.user.id);
    return res.json({ stats });
  } catch (err) {
    console.error('Get stats error:', err);
    return res.status(500).json({ error: 'Failed to load note stats.' });
  }
});

router.get('/export', async (req, res) => {
  try {
    const notes = await exportUserNotes(req.user.id);
    if (req.query.format === 'markdown') {
      const md = notes
        .map((n) => {
          const tagsLine = n.tags.length ? `\nTags: ${n.tags.map((t) => `#${t}`).join(' ')}` : '';
          return `# ${n.title}${tagsLine}\n\n${n.content || ''}\n\n---`;
        })
        .join('\n\n');
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="student-notes-export.md"'
      );
      return res.send(md);
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="student-notes-export.json"'
    );
    return res.send(JSON.stringify({ exportedAt: new Date().toISOString(), notes }, null, 2));
  } catch (err) {
    console.error('Export notes error:', err);
    return res.status(500).json({ error: 'Failed to export notes.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const note = await findNoteById(req.params.id, req.user.id);
    if (!note) {
      return res.status(404).json({ error: 'Note not found.' });
    }
    return res.json({ note });
  } catch (err) {
    console.error('Get single note error:', err);
    return res.status(500).json({ error: 'Failed to load note.' });
  }
});

router.post('/import', async (req, res) => {
  try {
    const rawNotes = Array.isArray(req.body.notes) ? req.body.notes : null;
    if (!rawNotes) {
      return res.status(400).json({ error: 'Invalid import payload: expected notes array.' });
    }

    let importedCount = 0;
    for (const item of rawNotes.slice(0, 200)) {
      if (!item || typeof item.title !== 'string') continue;
      const title = item.title.trim().slice(0, 150);
      if (!title) continue;
      const content =
        typeof item.content === 'string' ? item.content.trim().slice(0, 20000) : '';
      const tags = normalizeTags(item.tags);
      const pinned = Boolean(item.pinned);
      const color = normalizeColor(item.color);

      await createNote({
        user: req.user.id,
        title,
        content,
        tags,
        pinned,
        color,
      });
      importedCount += 1;
    }

    return res.status(201).json({
      importedCount,
      message: `Imported ${importedCount} note(s).`,
    });
  } catch (err) {
    console.error('Import notes error:', err);
    return res.status(500).json({ error: 'Failed to import notes.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
    const tags = normalizeTags(req.body.tags);
    const pinned = Boolean(req.body.pinned);
    const color = normalizeColor(req.body.color);

    if (!title) {
      return res.status(400).json({ error: 'Note title is required.' });
    }
    if (title.length > 150) {
      return res.status(400).json({ error: 'Note title must be 150 characters or fewer.' });
    }

    const note = await createNote({
      user: req.user.id,
      title,
      content: content.slice(0, 20000),
      tags,
      pinned,
      color,
    });

    return res.status(201).json({ note });
  } catch (err) {
    console.error('Create note error:', err);
    return res.status(500).json({ error: 'Failed to create note.' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const updates = {};
    if (typeof req.body.title === 'string') {
      const title = req.body.title.trim();
      if (!title) {
        return res.status(400).json({ error: 'Note title cannot be empty.' });
      }
      if (title.length > 150) {
        return res.status(400).json({ error: 'Note title must be 150 characters or fewer.' });
      }
      updates.title = title;
    }
    if (typeof req.body.content === 'string') {
      updates.content = req.body.content.trim().slice(0, 20000);
    }
    if (req.body.tags !== undefined) {
      updates.tags = normalizeTags(req.body.tags);
    }
    if (typeof req.body.pinned === 'boolean') {
      updates.pinned = req.body.pinned;
    }
    if (req.body.color !== undefined) {
      updates.color = normalizeColor(req.body.color);
    }

    const note = await updateNoteById(req.params.id, req.user.id, updates);
    if (!note) {
      return res.status(404).json({ error: 'Note not found.' });
    }

    return res.json({ note });
  } catch (err) {
    console.error('Update note error:', err);
    return res.status(500).json({ error: 'Failed to update note.' });
  }
});

router.patch('/:id/pin', async (req, res) => {
  try {
    const desiredPin =
      typeof req.body.pinned === 'boolean' ? req.body.pinned : undefined;
    const note = await toggleNotePin(req.params.id, req.user.id, desiredPin);
    if (!note) {
      return res.status(404).json({ error: 'Note not found.' });
    }

    return res.json({ note });
  } catch (err) {
    console.error('Pin note error:', err);
    return res.status(500).json({ error: 'Failed to update pin status.' });
  }
});

router.patch('/:id/archive', async (req, res) => {
  try {
    const desiredArchive =
      typeof req.body.archived === 'boolean' ? req.body.archived : undefined;
    const note = await toggleNoteArchive(req.params.id, req.user.id, desiredArchive);
    if (!note) {
      return res.status(404).json({ error: 'Note not found.' });
    }

    return res.json({ note });
  } catch (err) {
    console.error('Archive note error:', err);
    return res.status(500).json({ error: 'Failed to update archive status.' });
  }
});

router.post('/:id/duplicate', async (req, res) => {
  try {
    const existing = await findNoteById(req.params.id, req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Note not found.' });
    }

    const baseTitle = `${existing.title} (Copy)`.slice(0, 150);
    const note = await createNote({
      user: req.user.id,
      title: baseTitle,
      content: existing.content || '',
      tags: Array.isArray(existing.tags) ? [...existing.tags] : [],
      pinned: false,
      color: existing.color || 'default',
    });

    return res.status(201).json({ note });
  } catch (err) {
    console.error('Duplicate note error:', err);
    return res.status(500).json({ error: 'Failed to duplicate note.' });
  }
});

router.delete('/archived', async (req, res) => {
  try {
    const deletedCount = await deleteArchivedNotesByUser(req.user.id);
    return res.json({ deletedCount, message: `Cleared ${deletedCount} archived note(s).` });
  } catch (err) {
    console.error('Clear archived notes error:', err);
    return res.status(500).json({ error: 'Failed to clear archived notes.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deleted = await deleteNoteById(req.params.id, req.user.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Note not found.' });
    }

    return res.json({ message: 'Note deleted.' });
  } catch (err) {
    console.error('Delete note error:', err);
    return res.status(500).json({ error: 'Failed to delete note.' });
  }
});

module.exports = router;
