import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { PERMISSIONS } from '@cmsupport2/shared';
import { AppError } from '../middleware/error-handler.js';
import {
  listRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
  setRolePermissions,
} from '../services/role.service.js';

const router = Router();

// GET /api/roles — list all roles for the org
router.get('/', requireAuth, authorize(PERMISSIONS.ROLES_VIEW), async (req, res, next) => {
  try {
    const roles = await listRoles(req.user!.organizationId);
    res.json({ success: true, data: roles });
  } catch (err) {
    next(err);
  }
});

// GET /api/roles/:id — get single role with permissions
router.get('/:id', requireAuth, authorize(PERMISSIONS.ROLES_VIEW), async (req, res, next) => {
  try {
    const { id } = req.params;
    const role = await getRoleById(req.user!.organizationId, id as string);
    res.json({ success: true, data: role });
  } catch (err) {
    next(err);
  }
});

// POST /api/roles — create a new role
router.post('/', requireAuth, authorize(PERMISSIONS.ROLES_CREATE), async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name || typeof name !== 'string') {
      throw new AppError(400, 'Name is required', 'VALIDATION_ERROR');
    }

    const role = await createRole(req.user!.organizationId, { name, description });
    res.status(201).json({ success: true, data: role });
  } catch (err) {
    next(err);
  }
});

// PUT /api/roles/:id — update role name/description
router.put('/:id', requireAuth, authorize(PERMISSIONS.ROLES_UPDATE), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const role = await updateRole(req.user!.organizationId, id as string, { name, description });
    res.json({ success: true, data: role });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/roles/:id — delete a role
router.delete('/:id', requireAuth, authorize(PERMISSIONS.ROLES_DELETE), async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await deleteRole(req.user!.organizationId, id as string);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// PUT /api/roles/:id/permissions — replace all permissions for a role
router.put(
  '/:id/permissions',
  requireAuth,
  authorize(PERMISSIONS.ROLES_UPDATE),
  async (req, res, next) => {
    try {
      const { permissionIds } = req.body;
      if (!Array.isArray(permissionIds)) {
        throw new AppError(400, 'permissionIds must be an array', 'VALIDATION_ERROR');
      }

      const { id } = req.params;
      const role = await setRolePermissions(
        req.user!.organizationId,
        id as string,
        permissionIds,
      );
      res.json({ success: true, data: role });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
