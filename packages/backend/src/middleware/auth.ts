import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users, roles, rolePermissions, userPermissions, permissions, organizations } from '../db/schema/index.js';
import type { AuthUser } from '@cmsupport2/shared';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const userId = req.session?.userId;
  const organizationId = req.session?.organizationId;

  if (!userId || !organizationId) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
    return;
  }

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      organizationId: users.organizationId,
      organizationName: organizations.name,
      roleId: users.roleId,
      roleName: roles.name,
      isActive: users.isActive,
    })
    .from(users)
    .innerJoin(organizations, eq(users.organizationId, organizations.id))
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.id, userId));

  if (!user || !user.isActive) {
    req.session.destroy(() => {});
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
    return;
  }

  // Get role permissions
  const rolePerms = await db
    .select({ code: permissions.code })
    .from(rolePermissions)
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(rolePermissions.roleId, user.roleId));

  // Get individual user permissions
  const userPerms = await db
    .select({ code: permissions.code })
    .from(userPermissions)
    .innerJoin(permissions, eq(userPermissions.permissionId, permissions.id))
    .where(eq(userPermissions.userId, user.id));

  // Union of role + individual permissions
  const allPerms = new Set([
    ...rolePerms.map((p) => p.code),
    ...userPerms.map((p) => p.code),
  ]);

  req.user = {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    organizationId: user.organizationId,
    organizationName: user.organizationName,
    roleId: user.roleId,
    roleName: user.roleName,
    permissions: Array.from(allPerms),
  };

  next();
}
