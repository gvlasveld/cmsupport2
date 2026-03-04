import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { PERMISSIONS } from '@cmsupport2/shared';
import * as documentService from '../services/document.service.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

const router = Router();

router.use(requireAuth);

// Upload document to a contract version
router.post(
  '/contracts/:contractId/versions/:versionId/documents',
  authorize(PERMISSIONS.DOCUMENTS_UPLOAD),
  upload.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        res.status(400).json({ success: false, error: { code: 'NO_FILE', message: 'No file uploaded' } });
        return;
      }
      const doc = await documentService.uploadDocument(
        req.user!.organizationId,
        req.params.contractId as string,
        req.params.versionId as string,
        req.user!.id,
        req.file,
      );
      res.status(201).json({ success: true, data: doc });
    } catch (err) { next(err); }
  },
);

// List documents for a contract version
router.get(
  '/contracts/:contractId/versions/:versionId/documents',
  authorize(PERMISSIONS.DOCUMENTS_VIEW),
  async (req, res, next) => {
    try {
      const docs = await documentService.listDocuments(
        req.user!.organizationId,
        req.params.contractId as string,
        req.params.versionId as string,
      );
      res.json({ success: true, data: docs });
    } catch (err) { next(err); }
  },
);

// Download a document
router.get(
  '/documents/:id/download',
  authorize(PERMISSIONS.DOCUMENTS_DOWNLOAD),
  async (req, res, next) => {
    try {
      const { buffer, fileName, mimeType } = await documentService.downloadDocument(
        req.user!.organizationId,
        req.params.id as string,
      );
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Type', mimeType);
      res.send(buffer);
    } catch (err) { next(err); }
  },
);

// Delete a document
router.delete(
  '/documents/:id',
  authorize(PERMISSIONS.DOCUMENTS_DELETE),
  async (req, res, next) => {
    try {
      await documentService.deleteDocument(req.user!.organizationId, req.params.id as string);
      res.json({ success: true, data: { message: 'Deleted' } });
    } catch (err) { next(err); }
  },
);

export default router;
