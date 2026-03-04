import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { PERMISSIONS } from '@cmsupport2/shared';
import * as exportService from '../services/export.service.js';

const router = Router();

router.use(requireAuth);

router.get('/contracts', authorize(PERMISSIONS.CONTRACTS_EXPORT), async (req, res, next) => {
  try {
    const format = (req.query.format as string) || 'csv';

    if (format === 'csv') {
      const csv = await exportService.exportToCsv(req.user!.organizationId);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="contracts.csv"');
      res.send(csv);
    } else if (format === 'json') {
      const data = await exportService.exportToJson(req.user!.organizationId);
      res.json({ success: true, data });
    } else {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_FORMAT', message: 'Supported formats: csv, json' },
      });
    }
  } catch (err) { next(err); }
});

export default router;
