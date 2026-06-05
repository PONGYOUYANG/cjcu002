import express from 'express';
import { firebaseAdmin, db } from '../config/firebaseAdmin.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();
const { FieldValue } = firebaseAdmin.firestore;

function recordsCollection(uid) {
  return db.collection('users').doc(uid).collection('learningRecords');
}

function normalizeRecordInput(body, { partial = false } = {}) {
  const data = {};
  const errors = [];

  if (!partial || body.title !== undefined) {
    const title = String(body.title || '').trim();
    if (!title) errors.push('title is required');
    data.title = title;
  }

  if (!partial || body.content !== undefined) {
    data.content = String(body.content || '').trim();
  }

  if (!partial || body.category !== undefined) {
    data.category = String(body.category || 'general').trim() || 'general';
  }

  if (!partial || body.date !== undefined) {
    const date = String(body.date || '').trim();
    data.date = date || new Date().toISOString().slice(0, 10);
  }

  if (!partial || body.durationMinutes !== undefined) {
    const duration = Number(body.durationMinutes || 0);
    if (!Number.isFinite(duration) || duration < 0) {
      errors.push('durationMinutes must be a number >= 0');
    }
    data.durationMinutes = duration;
  }

  if (!partial || body.tags !== undefined) {
    if (Array.isArray(body.tags)) {
      data.tags = body.tags.map((tag) => String(tag).trim()).filter(Boolean);
    } else {
      data.tags = String(body.tags || '')
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);
    }
  }

  return { data, errors };
}

router.use(requireAuth);

router.get('/me', (req, res) => {
  res.json({ user: req.user });
});

router.get('/records', async (req, res, next) => {
  try {
    const snapshot = await recordsCollection(req.user.uid)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();

    const records = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({ records });
  } catch (error) {
    next(error);
  }
});

router.post('/records', async (req, res, next) => {
  try {
    const { data, errors } = normalizeRecordInput(req.body);
    if (errors.length) {
      return res.status(400).json({ message: 'Invalid input', errors });
    }

    const now = FieldValue.serverTimestamp();
    const docRef = await recordsCollection(req.user.uid).add({
      ...data,
      ownerUid: req.user.uid,
      createdAt: now,
      updatedAt: now
    });

    const created = await docRef.get();
    return res.status(201).json({ record: { id: docRef.id, ...created.data() } });
  } catch (error) {
    return next(error);
  }
});

router.put('/records/:id', async (req, res, next) => {
  try {
    const { data, errors } = normalizeRecordInput(req.body, { partial: true });
    if (errors.length) {
      return res.status(400).json({ message: 'Invalid input', errors });
    }

    const docRef = recordsCollection(req.user.uid).doc(req.params.id);
    const existing = await docRef.get();

    if (!existing.exists) {
      return res.status(404).json({ message: 'Record not found' });
    }

    await docRef.update({
      ...data,
      updatedAt: FieldValue.serverTimestamp()
    });

    const updated = await docRef.get();
    return res.json({ record: { id: updated.id, ...updated.data() } });
  } catch (error) {
    return next(error);
  }
});

router.delete('/records/:id', async (req, res, next) => {
  try {
    const docRef = recordsCollection(req.user.uid).doc(req.params.id);
    const existing = await docRef.get();

    if (!existing.exists) {
      return res.status(404).json({ message: 'Record not found' });
    }

    await docRef.delete();
    return res.json({ message: 'Record deleted' });
  } catch (error) {
    return next(error);
  }
});

export default router;
