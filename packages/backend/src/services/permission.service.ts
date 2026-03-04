import { db } from '../db/index.js';
import { permissions } from '../db/schema/index.js';

export async function listPermissions() {
  const result = await db
    .select()
    .from(permissions)
    .orderBy(permissions.category, permissions.code);

  return result;
}
