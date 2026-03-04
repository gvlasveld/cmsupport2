import { pgTable, uuid, varchar, integer, timestamp } from 'drizzle-orm/pg-core';
import { contractVersions } from './contract-versions';
import { users } from './users';

export const contractDocuments = pgTable('contract_documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  contractVersionId: uuid('contract_version_id')
    .notNull()
    .references(() => contractVersions.id, { onDelete: 'cascade' }),
  fileName: varchar('file_name', { length: 500 }).notNull(),
  fileSize: integer('file_size').notNull(),
  mimeType: varchar('mime_type', { length: 255 }).notNull(),
  storagePath: varchar('storage_path', { length: 1000 }).notNull(),
  uploadedById: uuid('uploaded_by_id')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
