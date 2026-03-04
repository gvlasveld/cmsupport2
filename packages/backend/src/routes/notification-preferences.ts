import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { PERMISSIONS } from '@cmsupport2/shared';
import * as notificationService from '../services/notification.service.js';

const router = Router();

router.use(requireAuth);

router.get('/', authorize(PERMISSIONS.NOTIFICATIONS_MANAGE_PREFERENCES), async (req, res, next) => {
  try {
    const prefs = await notificationService.getPreferences(req.user!.organizationId, req.user!.id);
    res.json({ success: true, data: prefs });
  } catch (err) { next(err); }
});

router.put('/:eventType', authorize(PERMISSIONS.NOTIFICATIONS_MANAGE_PREFERENCES), async (req, res, next) => {
  try {
    const { inApp, email } = req.body;
    const pref = await notificationService.upsertPreference(
      req.user!.organizationId, req.user!.id, req.params.eventType as string,
      { inApp: inApp ?? true, email: email ?? true },
    );
    res.json({ success: true, data: pref });
  } catch (err) { next(err); }
});

export default router;
