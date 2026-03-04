import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { PERMISSIONS } from '@cmsupport2/shared';
import { AppError } from '../middleware/error-handler.js';
import {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  setUserPermissions,
} from '../services/user.service.js';

const router = Router();

// GET /api/users — paginated list of users
router.get('/', requireAuth, authorize(PERMISSIONS.USERS_VIEW), async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Math.min(Number(req.query.pageSize) || 20, 100);

    const result = await listUsers(req.user!.organizationId, { page, pageSize });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

// GET /api/users/:id — get single user with role and permissions
router.get('/:id', requireAuth, authorize(PERMISSIONS.USERS_VIEW), async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await getUserById(req.user!.organizationId, id as string);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

// POST /api/users — create a new user
router.post('/', requireAuth, authorize(PERMISSIONS.USERS_CREATE), async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, roleId } = req.body;

    if (!email || typeof email !== 'string') {
      throw new AppError(400, 'Email is required', 'VALIDATION_ERROR');
    }
    if (!password || typeof password !== 'string') {
      throw new AppError(400, 'Password is required', 'VALIDATION_ERROR');
    }
    if (!firstName || typeof firstName !== 'string') {
      throw new AppError(400, 'First name is required', 'VALIDATION_ERROR');
    }
    if (!lastName || typeof lastName !== 'string') {
      throw new AppError(400, 'Last name is required', 'VALIDATION_ERROR');
    }
    if (!roleId || typeof roleId !== 'string') {
      throw new AppError(400, 'Role ID is required', 'VALIDATION_ERROR');
    }

    const user = await createUser(req.user!.organizationId, {
      email,
      password,
      firstName,
      lastName,
      roleId,
    });
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

// PUT /api/users/:id — update user fields
router.put('/:id', requireAuth, authorize(PERMISSIONS.USERS_UPDATE), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { email, firstName, lastName, roleId } = req.body;
    const user = await updateUser(req.user!.organizationId, id as string, {
      email,
      firstName,
      lastName,
      roleId,
    });
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/users/:id — soft delete (set isActive=false)
router.delete('/:id', requireAuth, authorize(PERMISSIONS.USERS_DELETE), async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await deleteUser(req.user!.organizationId, id as string);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// PUT /api/users/:id/permissions — replace individual permission grants
router.put(
  '/:id/permissions',
  requireAuth,
  authorize(PERMISSIONS.USERS_MANAGE_PERMISSIONS),
  async (req, res, next) => {
    try {
      const { permissionIds } = req.body;
      if (!Array.isArray(permissionIds)) {
        throw new AppError(400, 'permissionIds must be an array', 'VALIDATION_ERROR');
      }

      const { id } = req.params;
      const user = await setUserPermissions(
        req.user!.organizationId,
        id as string,
        permissionIds,
      );
      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
