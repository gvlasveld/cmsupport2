import { eq, and } from 'drizzle-orm';
import { db } from '../db/index.js';
import { roles, rolePermissions, permissions } from '../db/schema/index.js';
import { AppError } from '../middleware/error-handler.js';

export async function listRoles(organizationId: string) {
  const result = await db
    .select()
    .from(roles)
    .where(eq(roles.organizationId, organizationId))
    .orderBy(roles.name);

  return result;
}

export async function getRoleById(organizationId: string, roleId: string) {
  const [role] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.id, roleId), eq(roles.organizationId, organizationId)));

  if (!role) {
    throw new AppError(404, 'Role not found', 'NOT_FOUND');
  }

  // Get role permissions
  const perms = await db
    .select({
      id: permissions.id,
      code: permissions.code,
      description: permissions.description,
      category: permissions.category,
    })
    .from(rolePermissions)
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(rolePermissions.roleId, roleId));

  return { ...role, permissions: perms };
}

export async function createRole(
  organizationId: string,
  data: { name: string; description?: string },
) {
  const [role] = await db
    .insert(roles)
    .values({
      organizationId,
      name: data.name,
      description: data.description ?? null,
    })
    .returning();

  return role;
}

export async function updateRole(
  organizationId: string,
  roleId: string,
  data: { name?: string; description?: string },
) {
  const [existing] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.id, roleId), eq(roles.organizationId, organizationId)));

  if (!existing) {
    throw new AppError(404, 'Role not found', 'NOT_FOUND');
  }

  const [updated] = await db
    .update(roles)
    .set({
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && { description: data.description }),
      updatedAt: new Date(),
    })
    .where(and(eq(roles.id, roleId), eq(roles.organizationId, organizationId)))
    .returning();

  return updated;
}

export async function deleteRole(organizationId: string, roleId: string) {
  const [existing] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.id, roleId), eq(roles.organizationId, organizationId)));

  if (!existing) {
    throw new AppError(404, 'Role not found', 'NOT_FOUND');
  }

  if (existing.isDefault) {
    throw new AppError(400, 'Cannot delete the default role', 'DEFAULT_ROLE');
  }

  await db
    .delete(roles)
    .where(and(eq(roles.id, roleId), eq(roles.organizationId, organizationId)));

  return { success: true };
}

export async function setRolePermissions(
  organizationId: string,
  roleId: string,
  permissionIds: string[],
) {
  // Verify role belongs to org
  const [existing] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.id, roleId), eq(roles.organizationId, organizationId)));

  if (!existing) {
    throw new AppError(404, 'Role not found', 'NOT_FOUND');
  }

  // Delete existing role permissions
  await db.delete(rolePermissions).where(eq(rolePermissions.roleId, roleId));

  // Insert new permissions
  if (permissionIds.length > 0) {
    await db.insert(rolePermissions).values(
      permissionIds.map((permissionId) => ({
        roleId,
        permissionId,
      })),
    );
  }

  // Return updated role with permissions
  return getRoleById(organizationId, roleId);
}
