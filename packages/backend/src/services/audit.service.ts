import { eq, and, gte, lte, sql, desc } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { db } from '../db/index.js';
import { auditLogs, users } from '../db/schema/index.js';

export async function log(params: {
  organizationId: string;
  userId: string | null;
  action: 'create' | 'update' | 'delete';
  entityType: string;
  entityId: string;
  previousState?: Record<string, unknown> | null;
  newState?: Record<string, unknown> | null;
  ipAddress?: string;
}) {
  await db.insert(auditLogs).values({
    organizationId: params.organizationId,
    userId: params.userId,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    previousState: params.previousState ?? null,
    newState: params.newState ?? null,
    ipAddress: params.ipAddress ?? null,
  });
}

export async function listAuditLogs(
  organizationId: string,
  filters: {
    entityType?: string;
    entityId?: string;
    userId?: string;
    action?: string;
    dateFrom?: string;
    dateTo?: string;
  },
  pagination: { page: number; pageSize: number },
) {
  const conditions: SQL[] = [eq(auditLogs.organizationId, organizationId)];

  if (filters.entityType) conditions.push(eq(auditLogs.entityType, filters.entityType));
  if (filters.entityId) conditions.push(eq(auditLogs.entityId, filters.entityId));
  if (filters.userId) conditions.push(eq(auditLogs.userId, filters.userId));
  if (filters.action) conditions.push(eq(auditLogs.action, filters.action as 'create' | 'update' | 'delete'));
  if (filters.dateFrom) conditions.push(gte(auditLogs.createdAt, new Date(filters.dateFrom)));
  if (filters.dateTo) conditions.push(lte(auditLogs.createdAt, new Date(filters.dateTo)));

  const where = and(...conditions);
  const offset = (pagination.page - 1) * pagination.pageSize;

  const [items, [{ count }]] = await Promise.all([
    db
      .select({
        id: auditLogs.id,
        organizationId: auditLogs.organizationId,
        userId: auditLogs.userId,
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userEmail: users.email,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        previousState: auditLogs.previousState,
        newState: auditLogs.newState,
        ipAddress: auditLogs.ipAddress,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .where(where)
      .orderBy(desc(auditLogs.createdAt))
      .limit(pagination.pageSize)
      .offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(auditLogs).where(where),
  ]);

  return {
    data: items,
    pagination: {
      page: pagination.page,
      pageSize: pagination.pageSize,
      total: count,
      totalPages: Math.ceil(count / pagination.pageSize),
    },
  };
}
