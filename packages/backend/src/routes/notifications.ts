import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { PERMISSIONS } from '@cmsupport2/shared';
import * as notificationService from '../services/notification.service.js';

const router = Router();

router.use(requireAuth);

router.get('/', authorize(PERMISSIONS.NOTIFICATIONS_VIEW), async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Math.min(Number(req.query.pageSize) || 20, 100);
    const unreadOnly = req.query.unreadOnly === 'true';
    const result = await notificationService.listNotifications(
      req.user!.organizationId, req.user!.id, { page, pageSize }, unreadOnly,
    );
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
});

router.patch('/:id/read', authorize(PERMISSIONS.NOTIFICATIONS_VIEW), async (req, res, next) => {
  try {
    await notificationService.markAsRead(req.user!.organizationId, req.user!.id, req.params.id as string);
    res.json({ success: true, data: { message: 'Marked as read' } });
  } catch (err) { next(err); }
});

router.post('/read-all', authorize(PERMISSIONS.NOTIFICATIONS_VIEW), async (req, res, next) => {
  try {
    await notificationService.markAllAsRead(req.user!.organizationId, req.user!.id);
    res.json({ success: true, data: { message: 'All marked as read' } });
  } catch (err) { next(err); }
});

export default router;
