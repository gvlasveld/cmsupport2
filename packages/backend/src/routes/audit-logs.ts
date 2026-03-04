import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { PERMISSIONS } from '@cmsupport2/shared';
import * as auditService from '../services/audit.service.js';

const router = Router();

router.use(requireAuth);

router.get('/', authorize(PERMISSIONS.AUDIT_LOGS_VIEW), async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Math.min(Number(req.query.pageSize) || 20, 100);
    const filters = {
      entityType: req.query.entityType as string | undefined,
      entityId: req.query.entityId as string | undefined,
      userId: req.query.userId as string | undefined,
      action: req.query.action as string | undefined,
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
    };
    const result = await auditService.listAuditLogs(req.user!.organizationId, filters, { page, pageSize });
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
});

export default router;
