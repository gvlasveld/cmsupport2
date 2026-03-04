import { eq, and, sql, gte, lte } from 'drizzle-orm';
import { db } from '../db/index.js';
import { contracts, contractVersions } from '../db/schema/index.js';

export async function getDashboardData(organizationId: string) {
  // Contracts by status
  const byStatus = await db
    .select({
      status: contractVersions.status,
      count: sql<number>`count(*)::int`,
    })
    .from(contracts)
    .innerJoin(contractVersions, eq(contracts.currentVersionId, contractVersions.id))
    .where(eq(contracts.organizationId, organizationId))
    .groupBy(contractVersions.status);

  // Total contract value by currency
  const totalValue = await db
    .select({
      currency: contractVersions.currency,
      total: sql<string>`COALESCE(SUM(${contractVersions.totalValue}::numeric), 0)::text`,
    })
    .from(contracts)
    .innerJoin(contractVersions, eq(contracts.currentVersionId, contractVersions.id))
    .where(eq(contracts.organizationId, organizationId))
    .groupBy(contractVersions.currency);

  // Contracts expiring in 30/60/90 days
  const now = new Date();
  const in30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const in60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
  const in90 = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

  const [expiring30] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(contracts)
    .innerJoin(contractVersions, eq(contracts.currentVersionId, contractVersions.id))
    .where(
      and(
        eq(contracts.organizationId, organizationId),
        eq(contractVersions.status, 'active'),
        gte(contractVersions.endDate, now.toISOString().split('T')[0]),
        lte(contractVersions.endDate, in30.toISOString().split('T')[0]),
      ),
    );

  const [expiring60] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(contracts)
    .innerJoin(contractVersions, eq(contracts.currentVersionId, contractVersions.id))
    .where(
      and(
        eq(contracts.organizationId, organizationId),
        eq(contractVersions.status, 'active'),
        gte(contractVersions.endDate, now.toISOString().split('T')[0]),
        lte(contractVersions.endDate, in60.toISOString().split('T')[0]),
      ),
    );

  const [expiring90] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(contracts)
    .innerJoin(contractVersions, eq(contracts.currentVersionId, contractVersions.id))
    .where(
      and(
        eq(contracts.organizationId, organizationId),
        eq(contractVersions.status, 'active'),
        gte(contractVersions.endDate, now.toISOString().split('T')[0]),
        lte(contractVersions.endDate, in90.toISOString().split('T')[0]),
      ),
    );

  // Recently updated contracts (top 5)
  const recentlyUpdated = await db
    .select({
      id: contracts.id,
      title: contractVersions.title,
      status: contractVersions.status,
      updatedAt: contracts.updatedAt,
    })
    .from(contracts)
    .innerJoin(contractVersions, eq(contracts.currentVersionId, contractVersions.id))
    .where(eq(contracts.organizationId, organizationId))
    .orderBy(sql`${contracts.updatedAt} DESC`)
    .limit(5);

  // Contracts by type
  const byType = await db
    .select({
      contractTypeId: contractVersions.contractTypeId,
      count: sql<number>`count(*)::int`,
    })
    .from(contracts)
    .innerJoin(contractVersions, eq(contracts.currentVersionId, contractVersions.id))
    .where(eq(contracts.organizationId, organizationId))
    .groupBy(contractVersions.contractTypeId);

  return {
    byStatus,
    totalValue,
    expiring: {
      in30Days: expiring30?.count ?? 0,
      in60Days: expiring60?.count ?? 0,
      in90Days: expiring90?.count ?? 0,
    },
    recentlyUpdated,
    byType,
  };
}
