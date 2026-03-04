import { eq, and, or, ilike, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { contacts } from '../db/schema/index.js';
import { AppError } from '../middleware/error-handler.js';

export async function listContacts(
  organizationId: string,
  pagination: { page: number; pageSize: number },
  search?: string,
) {
  const conditions = [eq(contacts.organizationId, organizationId)];

  if (search) {
    const pattern = `%${search}%`;
    conditions.push(
      or(
        ilike(contacts.name, pattern),
        ilike(contacts.email, pattern),
        ilike(contacts.company, pattern),
      )!,
    );
  }

  const where = and(...conditions);
  const offset = (pagination.page - 1) * pagination.pageSize;

  const [items, [{ count }]] = await Promise.all([
    db
      .select()
      .from(contacts)
      .where(where)
      .orderBy(contacts.name)
      .limit(pagination.pageSize)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(contacts)
      .where(where),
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

export async function getContactById(organizationId: string, id: string) {
  const [contact] = await db
    .select()
    .from(contacts)
    .where(and(eq(contacts.id, id), eq(contacts.organizationId, organizationId)));
  if (!contact) throw new AppError(404, 'Contact not found', 'NOT_FOUND');
  return contact;
}

export async function createContact(
  organizationId: string,
  data: { name: string; email?: string; phone?: string; company?: string; notes?: string },
) {
  const [contact] = await db
    .insert(contacts)
    .values({ ...data, organizationId })
    .returning();
  return contact;
}

export async function updateContact(
  organizationId: string,
  id: string,
  data: { name?: string; email?: string; phone?: string; company?: string; notes?: string },
) {
  const existing = await getContactById(organizationId, id);
  const [updated] = await db
    .update(contacts)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(contacts.id, existing.id), eq(contacts.organizationId, organizationId)))
    .returning();
  return updated;
}

export async function deleteContact(organizationId: string, id: string) {
  const existing = await getContactById(organizationId, id);
  await db
    .delete(contacts)
    .where(and(eq(contacts.id, existing.id), eq(contacts.organizationId, organizationId)));
}
