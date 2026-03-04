import { eq, and } from 'drizzle-orm';
import { db } from '../db/index.js';
import { contractTypes } from '../db/schema/index.js';
import { AppError } from '../middleware/error-handler.js';

export async function listContractTypes(organizationId: string, activeOnly = false) {
  const conditions = [eq(contractTypes.organizationId, organizationId)];
  if (activeOnly) {
    conditions.push(eq(contractTypes.isActive, true));
  }
  return db.select().from(contractTypes).where(and(...conditions)).orderBy(contractTypes.name);
}

export async function getContractTypeById(organizationId: string, id: string) {
  const [ct] = await db
    .select()
    .from(contractTypes)
    .where(and(eq(contractTypes.id, id), eq(contractTypes.organizationId, organizationId)));
  if (!ct) throw new AppError(404, 'Contract type not found', 'NOT_FOUND');
  return ct;
}

export async function createContractType(
  organizationId: string,
  data: { name: string; description?: string },
) {
  const [ct] = await db
    .insert(contractTypes)
    .values({ ...data, organizationId })
    .returning();
  return ct;
}

export async function updateContractType(
  organizationId: string,
  id: string,
  data: { name?: string; description?: string; isActive?: boolean },
) {
  const existing = await getContractTypeById(organizationId, id);
  const [updated] = await db
    .update(contractTypes)
    .set(data)
    .where(and(eq(contractTypes.id, existing.id), eq(contractTypes.organizationId, organizationId)))
    .returning();
  return updated;
}

export async function deleteContractType(organizationId: string, id: string) {
  const existing = await getContractTypeById(organizationId, id);
  await db
    .delete(contractTypes)
    .where(and(eq(contractTypes.id, existing.id), eq(contractTypes.organizationId, organizationId)));
}
