const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const AdminSetting = require('../models/AdminSetting');
const auth = require('../middleware/auth');
const router = express.Router();

async function ensureDefaultPassword() {
  let doc = await AdminSetting.findById('admin');
  if (!doc) {
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10);
    doc = await AdminSetting.create({ _id: 'admin', passwordHash: hash });
  }
  return doc;
}

// POST /api/auth/login  (password only)
router.post('/login', async (req, res) => {
  const { password } = req.body || {};
  if (!password) return res.status(400).json({ message: 'Password required' });

  const doc = await ensureDefaultPassword();
  const ok = await bcrypt.compare(password, doc.passwordHash);
  if (!ok) return res.status(401).json({ message: 'Password salah' });

  const token = jwt.sign({}, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token });
});

// POST /api/auth/change-password  (protected)
router.post('/change-password', auth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'currentPassword & newPassword wajib' });
  }
  const doc = await ensureDefaultPassword();
  const ok = await bcrypt.compare(currentPassword, doc.passwordHash);
  if (!ok) return res.status(401).json({ message: 'Password sekarang salah' });

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await AdminSetting.findByIdAndUpdate(
    'admin',
    { passwordHash, updatedAt: new Date() },
    { upsert: true }
  );
  res.json({ ok: true });
});

module.exports = router;