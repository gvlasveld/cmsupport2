import { z } from 'zod';

export const createContractTypeSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  description: z.string().max(500).optional(),
});

export const updateContractTypeSchema = createContractTypeSchema.partial().extend({
  isActive: z.boolean().optional(),
});
