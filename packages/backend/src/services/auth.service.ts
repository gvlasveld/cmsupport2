import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import {
  organizations,
  users,
  roles,
  rolePermissions,
  permissions,
  contractTypes,
} from '../db/schema/index.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { ALL_PERMISSIONS } from '@cmsupport2/shared';
import { AppError } from '../middleware/error-handler.js';

const DEFAULT_CONTRACT_TYPES = [
  { name: 'Non-Disclosure Agreement (NDA)', description: 'Confidentiality agreement between parties' },
  { name: 'Service Level Agreement (SLA)', description: 'Agreement defining service expectations' },
  { name: 'Vendor Agreement', description: 'Contract with an external vendor or supplier' },
  { name: 'Employment Contract', description: 'Agreement between employer and employee' },
  { name: 'Licensing Agreement', description: 'Agreement granting usage rights' },
  { name: 'Lease Agreement', description: 'Property or equipment rental agreement' },
  { name: 'Partnership Agreement', description: 'Agreement between business partners' },
  { name: 'Consulting Agreement', description: 'Contract with a consultant or advisor' },
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function registerOrganization(data: {
  organizationName: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}) {
  // Check if email already exists
  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, data.email));

  if (existingUser) {
    throw new AppError(409, 'Email already registered', 'EMAIL_EXISTS');
  }

  // Check if org slug already exists
  const slug = slugify(data.organizationName);
  const [existingOrg] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.slug, slug));

  if (existingOrg) {
    throw new AppError(409, 'Organization name already taken', 'ORG_EXISTS');
  }

  // Create organization
  const [org] = await db
    .insert(organizations)
    .values({ name: data.organizationName, slug })
    .returning();

  // Create admin role with all permissions
  const [adminRole] = await db
    .insert(roles)
    .values({
      organizationId: org.id,
      name: 'Organization Administrator',
      description: 'Full access to all organization features',
      isDefault: true,
    })
    .returning();

  // Assign all permissions to admin role
  const allPerms = await db.select().from(permissions);
  if (allPerms.length > 0) {
    await db.insert(rolePermissions).values(
      allPerms.map((p) => ({
        roleId: adminRole.id,
        permissionId: p.id,
      })),
    );
  }

  // Create admin user
  const passwordHash = await hashPassword(data.password);
  const [user] = await db
    .insert(users)
    .values({
      organizationId: org.id,
      email: data.email,
      passwordHash,
      firstName: data.firstName,
      lastName: data.lastName,
      roleId: adminRole.id,
    })
    .returning();

  // Seed default contract types
  await db.insert(contractTypes).values(
    DEFAULT_CONTRACT_TYPES.map((ct) => ({
      ...ct,
      organizationId: org.id,
    })),
  );

  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      organizationId: org.id,
      organizationName: org.name,
      roleId: adminRole.id,
      roleName: adminRole.name,
      permissions: ALL_PERMISSIONS as unknown as string[],
    },
  };
}

export async function login(email: string, password: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email));

  if (!user || !user.isActive) {
    throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const [org] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.id, user.organizationId));

  const [role] = await db
    .select()
    .from(roles)
    .where(eq(roles.id, user.roleId));

  // Get permissions
  const rolePerms = await db
    .select({ code: permissions.code })
    .from(rolePermissions)
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(rolePermissions.roleId, user.roleId));

  const userPermsResult = await db
    .select({ code: permissions.code })
    .from((await import('../db/schema/index.js')).userPermissions)
    .innerJoin(permissions, eq((await import('../db/schema/index.js')).userPermissions.permissionId, permissions.id))
    .where(eq((await import('../db/schema/index.js')).userPermissions.userId, user.id));

  const allPerms = new Set([
    ...rolePerms.map((p) => p.code),
    ...userPermsResult.map((p) => p.code),
  ]);

  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      organizationId: org.id,
      organizationName: org.name,
      roleId: role.id,
      roleName: role.name,
      permissions: Array.from(allPerms),
    },
  };
}
