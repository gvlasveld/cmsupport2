import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { PERMISSIONS } from '@cmsupport2/shared';
import * as dashboardService from '../services/dashboard.service.js';

const router = Router();

router.use(requireAuth);

router.get('/', authorize(PERMISSIONS.DASHBOARD_VIEW), async (req, res, next) => {
  try {
    const data = await dashboardService.getDashboardData(req.user!.organizationId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

export default router;
