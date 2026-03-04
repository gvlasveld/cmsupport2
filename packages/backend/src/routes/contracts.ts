import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import {
  PERMISSIONS,
  createContractSchema,
  updateContractSchema,
  changeStatusSchema,
} from '@cmsupport2/shared';
import * as contractService from '../services/contract.service.js';
import { AppError } from '../middleware/error-handler.js';

const router = Router();

router.use(requireAuth);

router.get('/', authorize(PERMISSIONS.CONTRACTS_VIEW), async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Math.min(Number(req.query.pageSize) || 20, 100);
    const filters = {
      status: req.query.status as string | undefined,
      contractTypeId: req.query.contractTypeId as string | undefined,
      contactId: req.query.contactId as string | undefined,
      startDateFrom: req.query.startDateFrom as string | undefined,
      startDateTo: req.query.startDateTo as string | undefined,
      endDateFrom: req.query.endDateFrom as string | undefined,
      endDateTo: req.query.endDateTo as string | undefined,
    };
    const result = await contractService.listContracts(req.user!.organizationId, filters, { page, pageSize });
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
});

router.post('/', authorize(PERMISSIONS.CONTRACTS_CREATE), async (req, res, next) => {
  try {
    const parsed = createContractSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Validation failed', 'VALIDATION_ERROR');
    const result = await contractService.createContract(req.user!.organizationId, req.user!.id, parsed.data);
    res.status(201).json({ success: true, data: result });
  } catch (err) { next(err); }
});

router.get('/:id', authorize(PERMISSIONS.CONTRACTS_VIEW), async (req, res, next) => {
  try {
    const result = await contractService.getContractById(req.user!.organizationId, req.params.id as string);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

router.put('/:id', authorize(PERMISSIONS.CONTRACTS_UPDATE), async (req, res, next) => {
  try {
    const parsed = updateContractSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Validation failed', 'VALIDATION_ERROR');
    const result = await contractService.updateContract(req.user!.organizationId, req.params.id as string, req.user!.id, parsed.data);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

router.patch('/:id/status', authorize(PERMISSIONS.CONTRACTS_CHANGE_STATUS), async (req, res, next) => {
  try {
    const parsed = changeStatusSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Validation failed', 'VALIDATION_ERROR');
    const result = await contractService.changeStatus(req.user!.organizationId, req.params.id as string, req.user!.id, parsed.data.status);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

router.get('/:id/versions', authorize(PERMISSIONS.CONTRACTS_VIEW_VERSIONS), async (req, res, next) => {
  try {
    const versions = await contractService.getVersionHistory(req.user!.organizationId, req.params.id as string);
    res.json({ success: true, data: versions });
  } catch (err) { next(err); }
});

router.get('/:id/versions/:versionId', authorize(PERMISSIONS.CONTRACTS_VIEW_VERSIONS), async (req, res, next) => {
  try {
    const version = await contractService.getVersion(req.user!.organizationId, req.params.id as string, req.params.versionId as string);
    res.json({ success: true, data: version });
  } catch (err) { next(err); }
});

export default router;
