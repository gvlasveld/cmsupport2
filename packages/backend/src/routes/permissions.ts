import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { listPermissions } from '../services/permission.service.js';

const router = Router();

// GET /api/permissions — list all system permissions (requires auth only)
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const permissions = await listPermissions();
    res.json({ success: true, data: permissions });
  } catch (err) {
    next(err);
  }
});

export default router;
