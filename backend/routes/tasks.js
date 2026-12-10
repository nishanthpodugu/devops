const express = require('express');
const Task = require('../models/Task');
const { isValidId, normalizeTitle } = require('../utils/validation');
const router = express.Router();

router.get('/', async (req, res, next) => {
  try { res.json(await Task.findAll()); } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const title = normalizeTitle(req.body?.title);
    if (!title) return res.status(400).json({ error: 'title is required and must be 1-255 characters' });
    res.status(201).json(await Task.create(title));
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ error: 'Invalid task ID' });
    const updates = {};
    if (Object.hasOwn(req.body || {}, 'title')) {
      const title = normalizeTitle(req.body.title);
      if (!title) return res.status(400).json({ error: 'title must be 1-255 characters' });
      updates.title = title;
    }
    if (Object.hasOwn(req.body || {}, 'completed')) {
      if (typeof req.body.completed !== 'boolean') {
        return res.status(400).json({ error: 'completed must be true or false' });
      }
      updates.completed = req.body.completed;
    }
    if (!Object.keys(updates).length) {
      return res.status(400).json({ error: 'Provide title and/or completed to update' });
    }
    const task = await Task.update(Number(id), updates);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ error: 'Invalid task ID' });
    const deleted = await Task.delete(Number(id));
    if (!deleted) return res.status(404).json({ error: 'Task not found' });
    res.json({ message: 'Task deleted' });
  } catch (err) { next(err); }
});
module.exports = router;
