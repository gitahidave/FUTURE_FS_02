import crypto from 'crypto';

function safeEqual(a = '', b = '') {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function requireAdmin(req, res, next) {
  const expectedSecret = process.env.ADMIN_SECRET;
  const providedSecret = req.header('x-admin-secret');

  if (!expectedSecret) {
    return res.status(500).json({ message: 'Server ADMIN_SECRET is not configured.' });
  }

  if (!providedSecret || !safeEqual(providedSecret, expectedSecret)) {
    return res.status(401).json({ message: 'Invalid or missing admin secret.' });
  }

  return next();
}