import { Router } from 'express';
import mongoose from 'mongoose';
import Lead from '../models/Lead.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

const VALID_SOURCES = new Set([
  'Portfolio Form',
  'Website',
  'LinkedIn',
  'Referral',
  'Other',
]);
const VALID_STATUSES = new Set(['new', 'contacted', 'converted']);

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// Public intake (used by LeadForm.jsx or Task 1 portfolio webhook)
router.post('/', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const rawSource = String(req.body?.source || 'Website').trim();
    const source = VALID_SOURCES.has(rawSource) ? rawSource : 'Other';
    const message = String(req.body?.message || '').trim();

    if (!name || !email) {
      return res.status(400).json({ message: 'Name and email are required.' });
    }

    const lead = await Lead.create({
      name,
      email,
      source,
      status: 'new',
      message,
    });

    return res.status(201).json({ lead });
  } catch (err) {
    return next(err);
  }
});

// Admin-protected listing (supports AdminGate ?limit=1 check, status filter, and search)
router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const { status, search, limit } = req.query;
    const filter = {};

    if (status && status !== 'all' && VALID_STATUSES.has(String(status))) {
      filter.status = String(status);
    }

    if (search && String(search).trim()) {
      const q = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(q, 'i');
      filter.$or = [{ name: regex }, { email: regex }, { source: regex }, { message: regex }];
    }

    let query = Lead.find(filter).sort({ createdAt: -1 });
    const parsedLimit = Number.parseInt(limit, 10);
    if (Number.isFinite(parsedLimit) && parsedLimit > 0) {
      query = query.limit(Math.min(parsedLimit, 200));
    }

    const leads = await query.exec();
    return res.json({ leads });
  } catch (err) {
    return next(err);
  }
});

// Update lead status
router.patch('/:id/status', requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid lead ID.' });
    }

    const nextStatus = String(req.body?.status || '').trim();
    if (!VALID_STATUSES.has(nextStatus)) {
      return res.status(400).json({ message: 'Invalid status value.' });
    }

    const lead = await Lead.findByIdAndUpdate(
      id,
      { status: nextStatus },
      { new: true, runValidators: true }
    );

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found.' });
    }

    return res.json({ lead });
  } catch (err) {
    return next(err);
  }
});

// Append a note + optional follow-up date
router.post('/:id/notes', requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid lead ID.' });
    }

    const text = String(req.body?.text || '').trim();
    if (!text) {
      return res.status(400).json({ message: 'Note text is required.' });
    }

    let followUpDate = null;
    if (req.body?.followUpDate) {
      const parsed = new Date(req.body.followUpDate);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ message: 'Invalid follow-up date.' });
      }
      followUpDate = parsed;
    }

    const lead = await Lead.findByIdAndUpdate(
      id,
      { $push: { notes: { text, followUpDate } } },
      { new: true, runValidators: true }
    );

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found.' });
    }

    return res.status(201).json({ lead });
  } catch (err) {
    return next(err);
  }
});

// Delete a lead
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid lead ID.' });
    }

    const deleted = await Lead.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Lead not found.' });
    }

    return res.json({ deleted: true, id });
  } catch (err) {
    return next(err);
  }
});

export default router;