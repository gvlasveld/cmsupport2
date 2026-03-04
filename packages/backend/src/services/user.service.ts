import { eq, and, count } from 'drizzle-orm';
import { db } from '../db/index.js';
import {
  users,
  roles,
  permissions,
  rolePermissions,
  userPermissions,
  organizations,
} from '../db/schema/index.js';
import { hashPassword } from '../lib/password.js';
import { AppError } from '../middleware/error-handler.js';

export async function listUsers(
  organizationId: string,
  pagination: { page: number; pageSize: number },
) {
  const { page, pageSize } = pagination;
  const offset = (page - 1) * pageSize;

  const result = await db
    .select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      roleId: users.roleId,
      roleName: roles.name,
      isActive: users.isActive,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.organizationId, organizationId))
    .orderBy(users.createdAt)
    .limit(pageSize)
    .offset(offset);

  const [{ total }] = await db
    .select({ total: count() })
    .from(users)
    .where(eq(users.organizationId, organizationId));

  return {
    data: result,
    pagination: {
      page,
      pageSize,
      total: Number(total),
      totalPages: Math.ceil(Number(total) / pageSize),
    },
  };
}

export async function getUserById(organizationId: string, userId: string) {
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      organizationId: users.organizationId,
      roleId: users.roleId,
      roleName: roles.name,
      isActive: users.isActive,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(and(eq(users.id, userId), eq(users.organizationId, organizationId)));

  if (!user) {
    throw new AppError(404, 'User not found', 'NOT_FOUND');
  }

  // Get role permissions
  const rolePerms = await db
    .select({
      id: permissions.id,
      code: permissions.code,
      description: permissions.description,
      category: permissions.category,
    })
    .from(rolePermissions)
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(rolePermissions.roleId, user.roleId));

  // Get individual user permissions
  const userPerms = await db
    .select({
      id: permissions.id,
      code: permissions.code,
      description: permissions.description,
      category: permissions.category,
    })
    .from(userPermissions)
    .innerJoin(permissions, eq(userPermissions.permissionId, permissions.id))
    .where(eq(userPermissions.userId, userId));

  return {
    ...user,
    rolePermissions: rolePerms,
    userPermissions: userPerms,
  };
}

export async function createUser(
  organizationId: string,
  data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    roleId: string;
  },
) {
  // Check if email already exists
  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, data.email));

  if (existingUser) {
    throw new AppError(409, 'Email already registered', 'EMAIL_EXISTS');
  }

  // Verify role belongs to org
  const [role] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.id, data.roleId), eq(roles.organizationId, organizationId)));

  if (!role) {
    throw new AppError(400, 'Invalid role', 'INVALID_ROLE');
  }

  const passwordHash = await hashPassword(data.password);

  const [user] = await db
    .insert(users)
    .values({
      organizationId,
      email: data.email,
      passwordHash,
      firstName: data.firstName,
      lastName: data.lastName,
      roleId: data.roleId,
    })
    .returning();

  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    roleId: user.roleId,
    roleName: role.name,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function updateUser(
  organizationId: string,
  userId: string,
  data: { email?: string; firstName?: string; lastName?: string; roleId?: string },
) {
  const [existing] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, userId), eq(users.organizationId, organizationId)));

  if (!existing) {
    throw new AppError(404, 'User not found', 'NOT_FOUND');
  }

  // If changing role, verify it belongs to org
  if (data.roleId) {
    const [role] = await db
      .select()
      .from(roles)
      .where(and(eq(roles.id, data.roleId), eq(roles.organizationId, organizationId)));

    if (!role) {
      throw new AppError(400, 'Invalid role', 'INVALID_ROLE');
    }
  }

  // If changing email, check uniqueness
  if (data.email && data.email !== existing.email) {
    const [emailTaken] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, data.email));

    if (emailTaken) {
      throw new AppError(409, 'Email already registered', 'EMAIL_EXISTS');
    }
  }

  const [updated] = await db
    .update(users)
    .set({
      ...(data.email !== undefined && { email: data.email }),
      ...(data.firstName !== undefined && { firstName: data.firstName }),
      ...(data.lastName !== undefined && { lastName: data.lastName }),
      ...(data.roleId !== undefined && { roleId: data.roleId }),
      updatedAt: new Date(),
    })
    .where(and(eq(users.id, userId), eq(users.organizationId, organizationId)))
    .returning();

  // Fetch role name for response
  const [role] = await db
    .select({ name: roles.name })
    .from(roles)
    .where(eq(roles.id, updated.roleId));

  return {
    id: updated.id,
    email: updated.email,
    firstName: updated.firstName,
    lastName: updated.lastName,
    roleId: updated.roleId,
    roleName: role.name,
    isActive: updated.isActive,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
  };
}

export async function deleteUser(organizationId: string, userId: string) {
  const [existing] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, userId), eq(users.organizationId, organizationId)));

  if (!existing) {
    throw new AppError(404, 'User not found', 'NOT_FOUND');
  }

  // Soft delete - set isActive to false
  await db
    .update(users)
    .set({ isActive: false, updatedAt: new Date() })
    .where(and(eq(users.id, userId), eq(users.organizationId, organizationId)));

  return { success: true };
}

export async function setUserPermissions(
  organizationId: string,
  userId: string,
  permissionIds: string[],
) {
  // Verify user belongs to org
  const [existing] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, userId), eq(users.organizationId, organizationId)));

  if (!existing) {
    throw new AppError(404, 'User not found', 'NOT_FOUND');
  }

  // Delete existing user permissions
  await db.delete(userPermissions).where(eq(userPermissions.userId, userId));

  // Insert new permissions
  if (permissionIds.length > 0) {
    await db.insert(userPermissions).values(
      permissionIds.map((permissionId) => ({
        userId,
        permissionId,
      })),
    );
  }

  // Return updated user with permissions
  return getUserById(organizationId, userId);
}
