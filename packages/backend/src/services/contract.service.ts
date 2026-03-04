import { eq, and, sql, desc } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { db } from '../db/index.js';
import { contracts, contractVersions } from '../db/schema/index.js';
import { AppError } from '../middleware/error-handler.js';

type ContractData = {
  title: string;
  referenceNumber?: string;
  contractTypeId?: string;
  contactId?: string;
  status?: 'draft' | 'active' | 'expired' | 'terminated';
  startDate?: string;
  endDate?: string;
  renewalDate?: string;
  signedDate?: string;
  autoRenew?: boolean;
  renewalPeriodDays?: number;
  noticePeriodDays?: number;
  totalValue?: string;
  currency?: string;
  paymentTerms?: string;
  description?: string;
  customFields?: Record<string, unknown>;
};

export async function listContracts(
  organizationId: string,
  filters: {
    status?: string;
    contractTypeId?: string;
    contactId?: string;
    startDateFrom?: string;
    startDateTo?: string;
    endDateFrom?: string;
    endDateTo?: string;
  },
  pagination: { page: number; pageSize: number },
) {
  const conditions: SQL[] = [eq(contracts.organizationId, organizationId)];

  // Build a subquery-free approach: join contracts with their current version
  const offset = (pagination.page - 1) * pagination.pageSize;

  // We need to dynamically add filters on the version fields
  const versionConditions: SQL[] = [];
  if (filters.status) versionConditions.push(eq(contractVersions.status, filters.status as 'draft' | 'active' | 'expired' | 'terminated'));
  if (filters.contractTypeId) versionConditions.push(eq(contractVersions.contractTypeId, filters.contractTypeId));
  if (filters.contactId) versionConditions.push(eq(contractVersions.contactId, filters.contactId));

  const allConditions = [...conditions, ...versionConditions];
  const where = and(...allConditions);

  const baseQuery = db
    .select({
      id: contracts.id,
      organizationId: contracts.organizationId,
      currentVersionId: contracts.currentVersionId,
      createdById: contracts.createdById,
      createdAt: contracts.createdAt,
      updatedAt: contracts.updatedAt,
      versionId: contractVersions.id,
      versionNumber: contractVersions.versionNumber,
      title: contractVersions.title,
      referenceNumber: contractVersions.referenceNumber,
      contractTypeId: contractVersions.contractTypeId,
      contactId: contractVersions.contactId,
      status: contractVersions.status,
      startDate: contractVersions.startDate,
      endDate: contractVersions.endDate,
      renewalDate: contractVersions.renewalDate,
      totalValue: contractVersions.totalValue,
      currency: contractVersions.currency,
    })
    .from(contracts)
    .innerJoin(contractVersions, eq(contracts.currentVersionId, contractVersions.id))
    .where(where);

  const [items, [{ count }]] = await Promise.all([
    baseQuery.orderBy(desc(contracts.updatedAt)).limit(pagination.pageSize).offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(contracts)
      .innerJoin(contractVersions, eq(contracts.currentVersionId, contractVersions.id))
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

export async function getContractById(organizationId: string, contractId: string) {
  const [result] = await db
    .select({
      id: contracts.id,
      organizationId: contracts.organizationId,
      currentVersionId: contracts.currentVersionId,
      createdById: contracts.createdById,
      createdAt: contracts.createdAt,
      updatedAt: contracts.updatedAt,
      version: {
        id: contractVersions.id,
        versionNumber: contractVersions.versionNumber,
        title: contractVersions.title,
        referenceNumber: contractVersions.referenceNumber,
        contractTypeId: contractVersions.contractTypeId,
        contactId: contractVersions.contactId,
        status: contractVersions.status,
        startDate: contractVersions.startDate,
        endDate: contractVersions.endDate,
        renewalDate: contractVersions.renewalDate,
        signedDate: contractVersions.signedDate,
        autoRenew: contractVersions.autoRenew,
        renewalPeriodDays: contractVersions.renewalPeriodDays,
        noticePeriodDays: contractVersions.noticePeriodDays,
        totalValue: contractVersions.totalValue,
        currency: contractVersions.currency,
        paymentTerms: contractVersions.paymentTerms,
        description: contractVersions.description,
        customFields: contractVersions.customFields,
        createdById: contractVersions.createdById,
        createdAt: contractVersions.createdAt,
      },
    })
    .from(contracts)
    .innerJoin(contractVersions, eq(contracts.currentVersionId, contractVersions.id))
    .where(and(eq(contracts.id, contractId), eq(contracts.organizationId, organizationId)));

  if (!result) throw new AppError(404, 'Contract not found', 'NOT_FOUND');
  return result;
}

export async function createContract(
  organizationId: string,
  userId: string,
  data: ContractData,
) {
  // Create the contract row
  const [contract] = await db
    .insert(contracts)
    .values({ organizationId, createdById: userId })
    .returning();

  // Create version 1
  const [version] = await db
    .insert(contractVersions)
    .values({
      contractId: contract.id,
      versionNumber: 1,
      title: data.title,
      referenceNumber: data.referenceNumber,
      contractTypeId: data.contractTypeId,
      contactId: data.contactId,
      status: data.status ?? 'draft',
      startDate: data.startDate,
      endDate: data.endDate,
      renewalDate: data.renewalDate,
      signedDate: data.signedDate,
      autoRenew: data.autoRenew ?? false,
      renewalPeriodDays: data.renewalPeriodDays,
      noticePeriodDays: data.noticePeriodDays,
      totalValue: data.totalValue,
      currency: data.currency ?? 'EUR',
      paymentTerms: data.paymentTerms,
      description: data.description,
      customFields: data.customFields ?? {},
      createdById: userId,
    })
    .returning();

  // Update currentVersionId pointer
  await db
    .update(contracts)
    .set({ currentVersionId: version.id })
    .where(eq(contracts.id, contract.id));

  return { ...contract, currentVersionId: version.id, version };
}

export async function updateContract(
  organizationId: string,
  contractId: string,
  userId: string,
  data: ContractData,
) {
  // Verify contract exists and belongs to org
  const existing = await getContractById(organizationId, contractId);

  // Determine next version number
  const nextVersionNumber = existing.version.versionNumber + 1;

  // Create new version
  const [version] = await db
    .insert(contractVersions)
    .values({
      contractId,
      versionNumber: nextVersionNumber,
      title: data.title,
      referenceNumber: data.referenceNumber,
      contractTypeId: data.contractTypeId,
      contactId: data.contactId,
      status: data.status ?? existing.version.status,
      startDate: data.startDate,
      endDate: data.endDate,
      renewalDate: data.renewalDate,
      signedDate: data.signedDate,
      autoRenew: data.autoRenew ?? existing.version.autoRenew,
      renewalPeriodDays: data.renewalPeriodDays,
      noticePeriodDays: data.noticePeriodDays,
      totalValue: data.totalValue,
      currency: data.currency ?? existing.version.currency,
      paymentTerms: data.paymentTerms,
      description: data.description,
      customFields: data.customFields ?? existing.version.customFields,
      createdById: userId,
    })
    .returning();

  // Update pointer
  await db
    .update(contracts)
    .set({ currentVersionId: version.id, updatedAt: new Date() })
    .where(eq(contracts.id, contractId));

  return { contractId, version };
}

export async function changeStatus(
  organizationId: string,
  contractId: string,
  userId: string,
  newStatus: 'draft' | 'active' | 'expired' | 'terminated',
) {
  const existing = await getContractById(organizationId, contractId);
  const nextVersionNumber = existing.version.versionNumber + 1;

  // Clone current version with new status
  const [version] = await db
    .insert(contractVersions)
    .values({
      contractId,
      versionNumber: nextVersionNumber,
      title: existing.version.title,
      referenceNumber: existing.version.referenceNumber,
      contractTypeId: existing.version.contractTypeId,
      contactId: existing.version.contactId,
      status: newStatus,
      startDate: existing.version.startDate,
      endDate: existing.version.endDate,
      renewalDate: existing.version.renewalDate,
      signedDate: existing.version.signedDate,
      autoRenew: existing.version.autoRenew,
      renewalPeriodDays: existing.version.renewalPeriodDays,
      noticePeriodDays: existing.version.noticePeriodDays,
      totalValue: existing.version.totalValue,
      currency: existing.version.currency,
      paymentTerms: existing.version.paymentTerms,
      description: existing.version.description,
      customFields: existing.version.customFields,
      createdById: userId,
    })
    .returning();

  await db
    .update(contracts)
    .set({ currentVersionId: version.id, updatedAt: new Date() })
    .where(eq(contracts.id, contractId));

  return { contractId, version };
}

export async function getVersionHistory(organizationId: string, contractId: string) {
  // Verify contract belongs to org
  const [contract] = await db
    .select({ id: contracts.id })
    .from(contracts)
    .where(and(eq(contracts.id, contractId), eq(contracts.organizationId, organizationId)));

  if (!contract) throw new AppError(404, 'Contract not found', 'NOT_FOUND');

  return db
    .select()
    .from(contractVersions)
    .where(eq(contractVersions.contractId, contractId))
    .orderBy(desc(contractVersions.versionNumber));
}

export async function getVersion(
  organizationId: string,
  contractId: string,
  versionId: string,
) {
  // Verify contract belongs to org
  const [contract] = await db
    .select({ id: contracts.id })
    .from(contracts)
    .where(and(eq(contracts.id, contractId), eq(contracts.organizationId, organizationId)));

  if (!contract) throw new AppError(404, 'Contract not found', 'NOT_FOUND');

  const [version] = await db
    .select()
    .from(contractVersions)
    .where(
      and(eq(contractVersions.id, versionId), eq(contractVersions.contractId, contractId)),
    );

  if (!version) throw new AppError(404, 'Version not found', 'NOT_FOUND');
  return version;
}
