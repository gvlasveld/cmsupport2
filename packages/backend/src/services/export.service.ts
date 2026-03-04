import { eq, sql, desc } from 'drizzle-orm';
import { db } from '../db/index.js';
import { contracts, contractVersions, contacts, contractTypes } from '../db/schema/index.js';

interface ContractRow {
  title: string;
  referenceNumber: string | null;
  status: string;
  contractType: string | null;
  contact: string | null;
  startDate: string | null;
  endDate: string | null;
  totalValue: string | null;
  currency: string | null;
  createdAt: Date;
}

async function getContractExportData(organizationId: string): Promise<ContractRow[]> {
  const rows = await db
    .select({
      title: contractVersions.title,
      referenceNumber: contractVersions.referenceNumber,
      status: contractVersions.status,
      contractType: contractTypes.name,
      contact: contacts.name,
      startDate: contractVersions.startDate,
      endDate: contractVersions.endDate,
      totalValue: contractVersions.totalValue,
      currency: contractVersions.currency,
      createdAt: contracts.createdAt,
    })
    .from(contracts)
    .innerJoin(contractVersions, eq(contracts.currentVersionId, contractVersions.id))
    .leftJoin(contractTypes, eq(contractVersions.contractTypeId, contractTypes.id))
    .leftJoin(contacts, eq(contractVersions.contactId, contacts.id))
    .where(eq(contracts.organizationId, organizationId))
    .orderBy(desc(contracts.updatedAt));

  return rows;
}

export async function exportToCsv(organizationId: string): Promise<string> {
  const rows = await getContractExportData(organizationId);

  const headers = ['Title', 'Reference', 'Status', 'Type', 'Contact', 'Start Date', 'End Date', 'Value', 'Currency', 'Created'];
  const csvRows = rows.map((r) =>
    [
      escapeCsv(r.title),
      escapeCsv(r.referenceNumber ?? ''),
      r.status,
      escapeCsv(r.contractType ?? ''),
      escapeCsv(r.contact ?? ''),
      r.startDate ?? '',
      r.endDate ?? '',
      r.totalValue ?? '',
      r.currency ?? '',
      r.createdAt.toISOString().split('T')[0],
    ].join(','),
  );

  return [headers.join(','), ...csvRows].join('\n');
}

function escapeCsv(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function exportToJson(organizationId: string): Promise<ContractRow[]> {
  return getContractExportData(organizationId);
}
