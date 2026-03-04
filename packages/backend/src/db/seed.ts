import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import bcrypt from 'bcrypt';
import { ALL_PERMISSIONS, PERMISSION_CATEGORIES } from '@cmsupport2/shared';
import * as schema from './schema/index.js';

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

async function seed() {
  console.log('Seeding database...');
  const pglite = new PGlite('./pgdata');
  const db = drizzle(pglite, { schema });

  // Run migrations first
  await migrate(db, { migrationsFolder: './drizzle' });

  // Seed permissions
  console.log('Seeding permissions...');
  const permissionRows = ALL_PERMISSIONS.map((code) => {
    const category = Object.entries(PERMISSION_CATEGORIES).find(([, cat]) =>
      cat.permissions.includes(code),
    );
    return {
      code,
      description: `Permission to ${code.replace('.', ' ').replace('_', ' ')}`,
      category: category ? category[0] : 'other',
    };
  });

  await db.insert(schema.permissions).values(permissionRows).onConflictDoNothing();

  // Fetch inserted permissions for reference
  const allPerms = await db.select().from(schema.permissions);
  const permMap = new Map(allPerms.map((p) => [p.code, p.id]));

  // Create default dev organization
  console.log('Creating default organization...');
  const [org] = await db
    .insert(schema.organizations)
    .values({
      name: 'Demo Organization',
      slug: 'demo-org',
    })
    .returning();

  // Create default admin role
  console.log('Creating admin role...');
  const [adminRole] = await db
    .insert(schema.roles)
    .values({
      organizationId: org.id,
      name: 'Organization Administrator',
      description: 'Full access to all organization features',
      isDefault: true,
    })
    .returning();

  // Assign all permissions to admin role
  const rolePermValues = allPerms.map((p) => ({
    roleId: adminRole.id,
    permissionId: p.id,
  }));
  await db.insert(schema.rolePermissions).values(rolePermValues);

  // Create default admin user
  console.log('Creating admin user...');
  const passwordHash = await bcrypt.hash('Admin123!', 12);
  await db.insert(schema.users).values({
    organizationId: org.id,
    email: 'admin@demo-org.com',
    passwordHash,
    firstName: 'Admin',
    lastName: 'User',
    roleId: adminRole.id,
  });

  // Seed default contract types
  console.log('Seeding contract types...');
  await db.insert(schema.contractTypes).values(
    DEFAULT_CONTRACT_TYPES.map((ct) => ({
      ...ct,
      organizationId: org.id,
    })),
  );

  console.log('Seed complete!');
  console.log('Default login: admin@demo-org.com / Admin123!');

  await pglite.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
