import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { PERMISSIONS, createContractTypeSchema, updateContractTypeSchema } from '@cmsupport2/shared';
import * as contractTypeService from '../services/contract-type.service.js';
import { AppError } from '../middleware/error-handler.js';

const router = Router();

router.use(requireAuth);

router.get('/', authorize(PERMISSIONS.CONTRACT_TYPES_VIEW), async (req, res, next) => {
  try {
    const activeOnly = req.query.activeOnly === 'true';
    const items = await contractTypeService.listContractTypes(req.user!.organizationId, activeOnly);
    res.json({ success: true, data: items });
  } catch (err) { next(err); }
});

router.get('/:id', authorize(PERMISSIONS.CONTRACT_TYPES_VIEW), async (req, res, next) => {
  try {
    const item = await contractTypeService.getContractTypeById(req.user!.organizationId, req.params.id as string);
    res.json({ success: true, data: item });
  } catch (err) { next(err); }
});

router.post('/', authorize(PERMISSIONS.CONTRACT_TYPES_CREATE), async (req, res, next) => {
  try {
    const parsed = createContractTypeSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Validation failed', 'VALIDATION_ERROR');
    const item = await contractTypeService.createContractType(req.user!.organizationId, parsed.data);
    res.status(201).json({ success: true, data: item });
  } catch (err) { next(err); }
});

router.put('/:id', authorize(PERMISSIONS.CONTRACT_TYPES_UPDATE), async (req, res, next) => {
  try {
    const parsed = updateContractTypeSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Validation failed', 'VALIDATION_ERROR');
    const item = await contractTypeService.updateContractType(req.user!.organizationId, req.params.id as string, parsed.data);
    res.json({ success: true, data: item });
  } catch (err) { next(err); }
});

router.delete('/:id', authorize(PERMISSIONS.CONTRACT_TYPES_DELETE), async (req, res, next) => {
  try {
    await contractTypeService.deleteContractType(req.user!.organizationId, req.params.id as string);
    res.json({ success: true, data: { message: 'Deleted' } });
  } catch (err) { next(err); }
});

export default router;
