const express = require('express');
const mongoose = require('mongoose');
const Note = require('../models/Note');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
    const filter = { user: req.user.id };

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ title: regex }, { content: regex }, { tags: regex }];
    }

    const tag = typeof req.query.tag === 'string' ? req.query.tag.trim().toLowerCase() : '';
    if (tag) {
      filter.tags = tag;
    }

    if (req.query.pinned === 'true') {
      filter.pinned = true;
    }

    const [notes, allTags] = await Promise.all([
      Note.find(filter).sort({ pinned: -1, updatedAt: -1 }).lean(),
      Note.distinct('tags', { user: req.user.id }),
    ]);

    return res.json({
      notes,
      tags: allTags.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    });
  } catch (err) {
    console.error('Get notes error:', err);
    return res.status(500).json({ error: 'Failed to load notes.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
    const tags = normalizeTags(req.body.tags);
    const pinned = Boolean(req.body.pinned);

    if (!title) {
      return res.status(400).json({ error: 'Note title is required.' });
    }

    const note = await Note.create({
      user: req.user.id,
      title,
      content,
      tags,
      pinned,
    });

    return res.status(201).json({ note });
  } catch (err) {
    console.error('Create note error:', err);
    return res.status(500).json({ error: 'Failed to create note.' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid note ID.' });
    }

    const updates = {};
    if (typeof req.body.title === 'string') {
      const title = req.body.title.trim();
      if (!title) {
        return res.status(400).json({ error: 'Note title cannot be empty.' });
      }
      updates.title = title;
    }
    if (typeof req.body.content === 'string') {
      updates.content = req.body.content.trim();
    }
    if (req.body.tags !== undefined) {
      updates.tags = normalizeTags(req.body.tags);
    }
    if (typeof req.body.pinned === 'boolean') {
      updates.pinned = req.body.pinned;
    }

    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );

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
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid note ID.' });
    }

    const note = await Note.findOne({ _id: req.params.id, user: req.user.id });
    if (!note) {
      return res.status(404).json({ error: 'Note not found.' });
    }

    note.pinned =
      typeof req.body.pinned === 'boolean' ? req.body.pinned : !note.pinned;
    await note.save();

    return res.json({ note });
  } catch (err) {
    console.error('Pin note error:', err);
    return res.status(500).json({ error: 'Failed to update pin status.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid note ID.' });
    }

    const deleted = await Note.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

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
