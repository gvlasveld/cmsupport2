import { eq, and, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { notifications, notificationPreferences } from '../db/schema/index.js';

export async function createNotification(params: {
  organizationId: string;
  userId: string;
  type: 'contract_expiring_30d' | 'contract_expiring_60d' | 'contract_expiring_90d' | 'contract_renewal_approaching' | 'contract_status_changed';
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
}) {
  const [notification] = await db.insert(notifications).values(params).returning();
  return notification;
}

export async function listNotifications(
  organizationId: string,
  userId: string,
  pagination: { page: number; pageSize: number },
  unreadOnly = false,
) {
  const conditions = [
    eq(notifications.organizationId, organizationId),
    eq(notifications.userId, userId),
  ];
  if (unreadOnly) conditions.push(eq(notifications.isRead, false));

  const where = and(...conditions);
  const offset = (pagination.page - 1) * pagination.pageSize;

  const [items, [{ count }]] = await Promise.all([
    db
      .select()
      .from(notifications)
      .where(where)
      .orderBy(sql`${notifications.createdAt} DESC`)
      .limit(pagination.pageSize)
      .offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(notifications).where(where),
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

export async function markAsRead(organizationId: string, userId: string, notificationId: string) {
  await db
    .update(notifications)
    .set({ isRead: true, readAt: new Date() })
    .where(
      and(
        eq(notifications.id, notificationId),
        eq(notifications.organizationId, organizationId),
        eq(notifications.userId, userId),
      ),
    );
}

export async function markAllAsRead(organizationId: string, userId: string) {
  await db
    .update(notifications)
    .set({ isRead: true, readAt: new Date() })
    .where(
      and(
        eq(notifications.organizationId, organizationId),
        eq(notifications.userId, userId),
        eq(notifications.isRead, false),
      ),
    );
}

export async function getPreferences(organizationId: string, userId: string) {
  return db
    .select()
    .from(notificationPreferences)
    .where(
      and(
        eq(notificationPreferences.organizationId, organizationId),
        eq(notificationPreferences.userId, userId),
      ),
    );
}

export async function upsertPreference(
  organizationId: string,
  userId: string,
  eventType: string,
  data: { inApp: boolean; email: boolean },
) {
  const [existing] = await db
    .select()
    .from(notificationPreferences)
    .where(
      and(
        eq(notificationPreferences.organizationId, organizationId),
        eq(notificationPreferences.userId, userId),
        eq(notificationPreferences.eventType, eventType),
      ),
    );

  if (existing) {
    const [updated] = await db
      .update(notificationPreferences)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(notificationPreferences.id, existing.id))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(notificationPreferences)
    .values({ organizationId, userId, eventType, ...data })
    .returning();
  return created;
}
