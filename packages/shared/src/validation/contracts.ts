import { z } from 'zod';

export const createContractSchema = z.object({
  title: z.string().min(1, 'Title is required').max(500),
  referenceNumber: z.string().max(100).optional(),
  contractTypeId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
  status: z.enum(['draft', 'active', 'expired', 'terminated']).optional().default('draft'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  renewalDate: z.string().optional(),
  signedDate: z.string().optional(),
  autoRenew: z.boolean().optional().default(false),
  renewalPeriodDays: z.number().int().positive().optional(),
  noticePeriodDays: z.number().int().positive().optional(),
  totalValue: z.string().optional(),
  currency: z.string().max(3).optional().default('EUR'),
  paymentTerms: z.string().max(500).optional(),
  description: z.string().optional(),
  customFields: z.record(z.unknown()).optional(),
});

export const updateContractSchema = createContractSchema.partial().required({ title: true });

export const changeStatusSchema = z.object({
  status: z.enum(['draft', 'active', 'expired', 'terminated']),
});
