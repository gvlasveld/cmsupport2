import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { PERMISSIONS, createContactSchema, updateContactSchema } from '@cmsupport2/shared';
import * as contactService from '../services/contact.service.js';
import { AppError } from '../middleware/error-handler.js';

const router = Router();

router.use(requireAuth);

router.get('/', authorize(PERMISSIONS.CONTACTS_VIEW), async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Math.min(Number(req.query.pageSize) || 20, 100);
    const search = req.query.search as string | undefined;
    const result = await contactService.listContacts(req.user!.organizationId, { page, pageSize }, search);
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
});

router.get('/:id', authorize(PERMISSIONS.CONTACTS_VIEW), async (req, res, next) => {
  try {
    const item = await contactService.getContactById(req.user!.organizationId, req.params.id as string);
    res.json({ success: true, data: item });
  } catch (err) { next(err); }
});

router.post('/', authorize(PERMISSIONS.CONTACTS_CREATE), async (req, res, next) => {
  try {
    const parsed = createContactSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Validation failed', 'VALIDATION_ERROR');
    const item = await contactService.createContact(req.user!.organizationId, parsed.data);
    res.status(201).json({ success: true, data: item });
  } catch (err) { next(err); }
});

router.put('/:id', authorize(PERMISSIONS.CONTACTS_UPDATE), async (req, res, next) => {
  try {
    const parsed = updateContactSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Validation failed', 'VALIDATION_ERROR');
    const item = await contactService.updateContact(req.user!.organizationId, req.params.id as string, parsed.data);
    res.json({ success: true, data: item });
  } catch (err) { next(err); }
});

router.delete('/:id', authorize(PERMISSIONS.CONTACTS_DELETE), async (req, res, next) => {
  try {
    await contactService.deleteContact(req.user!.organizationId, req.params.id as string);
    res.json({ success: true, data: { message: 'Deleted' } });
  } catch (err) { next(err); }
});

export default router;
