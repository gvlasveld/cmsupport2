import { eq, and } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/index.js';
import { contractDocuments, contractVersions, contracts } from '../db/schema/index.js';
import { storage } from '../lib/storage/index.js';
import { AppError } from '../middleware/error-handler.js';

export async function uploadDocument(
  organizationId: string,
  contractId: string,
  versionId: string,
  userId: string,
  file: { originalname: string; size: number; mimetype: string; buffer: Buffer },
) {
  // Verify the contract version belongs to this org's contract
  const [contract] = await db
    .select({ id: contracts.id })
    .from(contracts)
    .where(and(eq(contracts.id, contractId), eq(contracts.organizationId, organizationId)));
  if (!contract) throw new AppError(404, 'Contract not found', 'NOT_FOUND');

  const [version] = await db
    .select({ id: contractVersions.id })
    .from(contractVersions)
    .where(and(eq(contractVersions.id, versionId), eq(contractVersions.contractId, contractId)));
  if (!version) throw new AppError(404, 'Version not found', 'NOT_FOUND');

  const storageKey = `${organizationId}/${contractId}/${versionId}/${uuidv4()}-${file.originalname}`;

  await storage.upload(storageKey, file.buffer, file.mimetype);

  const [doc] = await db
    .insert(contractDocuments)
    .values({
      contractVersionId: versionId,
      fileName: file.originalname,
      fileSize: file.size,
      mimeType: file.mimetype,
      storagePath: storageKey,
      uploadedById: userId,
    })
    .returning();

  return doc;
}

export async function downloadDocument(organizationId: string, documentId: string) {
  // Find document and verify org access through the contract chain
  const [doc] = await db
    .select({
      id: contractDocuments.id,
      fileName: contractDocuments.fileName,
      mimeType: contractDocuments.mimeType,
      storagePath: contractDocuments.storagePath,
      contractId: contracts.id,
    })
    .from(contractDocuments)
    .innerJoin(contractVersions, eq(contractDocuments.contractVersionId, contractVersions.id))
    .innerJoin(contracts, eq(contractVersions.contractId, contracts.id))
    .where(
      and(eq(contractDocuments.id, documentId), eq(contracts.organizationId, organizationId)),
    );

  if (!doc) throw new AppError(404, 'Document not found', 'NOT_FOUND');

  const buffer = await storage.download(doc.storagePath);
  return { buffer, fileName: doc.fileName, mimeType: doc.mimeType };
}

export async function listDocuments(
  organizationId: string,
  contractId: string,
  versionId: string,
) {
  // Verify access
  const [contract] = await db
    .select({ id: contracts.id })
    .from(contracts)
    .where(and(eq(contracts.id, contractId), eq(contracts.organizationId, organizationId)));
  if (!contract) throw new AppError(404, 'Contract not found', 'NOT_FOUND');

  return db
    .select()
    .from(contractDocuments)
    .where(eq(contractDocuments.contractVersionId, versionId));
}

export async function deleteDocument(organizationId: string, documentId: string) {
  const [doc] = await db
    .select({
      id: contractDocuments.id,
      storagePath: contractDocuments.storagePath,
    })
    .from(contractDocuments)
    .innerJoin(contractVersions, eq(contractDocuments.contractVersionId, contractVersions.id))
    .innerJoin(contracts, eq(contractVersions.contractId, contracts.id))
    .where(
      and(eq(contractDocuments.id, documentId), eq(contracts.organizationId, organizationId)),
    );

  if (!doc) throw new AppError(404, 'Document not found', 'NOT_FOUND');

  await storage.delete(doc.storagePath);
  await db.delete(contractDocuments).where(eq(contractDocuments.id, documentId));
}
