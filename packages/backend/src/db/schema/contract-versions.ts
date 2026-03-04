import {
  pgTable,
  uuid,
  varchar,
  integer,
  boolean,
  numeric,
  text,
  date,
  timestamp,
  jsonb,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { contracts } from './contracts';
import { contractTypes } from './contract-types';
import { contacts } from './contacts';
import { users } from './users';

export const contractStatusEnum = pgEnum('contract_status', [
  'draft',
  'active',
  'expired',
  'terminated',
]);

export const contractVersions = pgTable('contract_versions', {
  id: uuid('id').primaryKey().defaultRandom(),
  contractId: uuid('contract_id')
    .notNull()
    .references(() => contracts.id, { onDelete: 'cascade' }),
  versionNumber: integer('version_number').notNull(),
  title: varchar('title', { length: 500 }).notNull(),
  referenceNumber: varchar('reference_number', { length: 100 }),
  contractTypeId: uuid('contract_type_id').references(() => contractTypes.id),
  contactId: uuid('contact_id').references(() => contacts.id),
  status: contractStatusEnum('status').notNull().default('draft'),
  startDate: date('start_date'),
  endDate: date('end_date'),
  renewalDate: date('renewal_date'),
  signedDate: date('signed_date'),
  autoRenew: boolean('auto_renew').notNull().default(false),
  renewalPeriodDays: integer('renewal_period_days'),
  noticePeriodDays: integer('notice_period_days'),
  totalValue: numeric('total_value', { precision: 15, scale: 2 }),
  currency: varchar('currency', { length: 3 }).default('EUR'),
  paymentTerms: varchar('payment_terms', { length: 500 }),
  description: text('description'),
  customFields: jsonb('custom_fields').default({}),
  createdById: uuid('created_by_id')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
