export const PERMISSIONS = {
  // Contracts
  CONTRACTS_VIEW: 'contracts.view',
  CONTRACTS_CREATE: 'contracts.create',
  CONTRACTS_UPDATE: 'contracts.update',
  CONTRACTS_DELETE: 'contracts.delete',
  CONTRACTS_CHANGE_STATUS: 'contracts.change_status',
  CONTRACTS_VIEW_VERSIONS: 'contracts.view_versions',
  CONTRACTS_EXPORT: 'contracts.export',

  // Contract Types
  CONTRACT_TYPES_VIEW: 'contract_types.view',
  CONTRACT_TYPES_CREATE: 'contract_types.create',
  CONTRACT_TYPES_UPDATE: 'contract_types.update',
  CONTRACT_TYPES_DELETE: 'contract_types.delete',

  // Contacts
  CONTACTS_VIEW: 'contacts.view',
  CONTACTS_CREATE: 'contacts.create',
  CONTACTS_UPDATE: 'contacts.update',
  CONTACTS_DELETE: 'contacts.delete',

  // Documents
  DOCUMENTS_VIEW: 'documents.view',
  DOCUMENTS_UPLOAD: 'documents.upload',
  DOCUMENTS_DOWNLOAD: 'documents.download',
  DOCUMENTS_DELETE: 'documents.delete',

  // Users
  USERS_VIEW: 'users.view',
  USERS_CREATE: 'users.create',
  USERS_UPDATE: 'users.update',
  USERS_DELETE: 'users.delete',
  USERS_MANAGE_PERMISSIONS: 'users.manage_permissions',

  // Roles
  ROLES_VIEW: 'roles.view',
  ROLES_CREATE: 'roles.create',
  ROLES_UPDATE: 'roles.update',
  ROLES_DELETE: 'roles.delete',

  // Notifications
  NOTIFICATIONS_VIEW: 'notifications.view',
  NOTIFICATIONS_MANAGE_PREFERENCES: 'notifications.manage_preferences',

  // Audit Logs
  AUDIT_LOGS_VIEW: 'audit_logs.view',

  // Dashboard
  DASHBOARD_VIEW: 'dashboard.view',
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS = Object.values(PERMISSIONS);

export const PERMISSION_CATEGORIES: Record<string, { label: string; permissions: string[] }> = {
  contracts: {
    label: 'Contracts',
    permissions: [
      PERMISSIONS.CONTRACTS_VIEW,
      PERMISSIONS.CONTRACTS_CREATE,
      PERMISSIONS.CONTRACTS_UPDATE,
      PERMISSIONS.CONTRACTS_DELETE,
      PERMISSIONS.CONTRACTS_CHANGE_STATUS,
      PERMISSIONS.CONTRACTS_VIEW_VERSIONS,
      PERMISSIONS.CONTRACTS_EXPORT,
    ],
  },
  contract_types: {
    label: 'Contract Types',
    permissions: [
      PERMISSIONS.CONTRACT_TYPES_VIEW,
      PERMISSIONS.CONTRACT_TYPES_CREATE,
      PERMISSIONS.CONTRACT_TYPES_UPDATE,
      PERMISSIONS.CONTRACT_TYPES_DELETE,
    ],
  },
  contacts: {
    label: 'Contacts',
    permissions: [
      PERMISSIONS.CONTACTS_VIEW,
      PERMISSIONS.CONTACTS_CREATE,
      PERMISSIONS.CONTACTS_UPDATE,
      PERMISSIONS.CONTACTS_DELETE,
    ],
  },
  documents: {
    label: 'Documents',
    permissions: [
      PERMISSIONS.DOCUMENTS_VIEW,
      PERMISSIONS.DOCUMENTS_UPLOAD,
      PERMISSIONS.DOCUMENTS_DOWNLOAD,
      PERMISSIONS.DOCUMENTS_DELETE,
    ],
  },
  users: {
    label: 'Users',
    permissions: [
      PERMISSIONS.USERS_VIEW,
      PERMISSIONS.USERS_CREATE,
      PERMISSIONS.USERS_UPDATE,
      PERMISSIONS.USERS_DELETE,
      PERMISSIONS.USERS_MANAGE_PERMISSIONS,
    ],
  },
  roles: {
    label: 'Roles',
    permissions: [
      PERMISSIONS.ROLES_VIEW,
      PERMISSIONS.ROLES_CREATE,
      PERMISSIONS.ROLES_UPDATE,
      PERMISSIONS.ROLES_DELETE,
    ],
  },
  notifications: {
    label: 'Notifications',
    permissions: [
      PERMISSIONS.NOTIFICATIONS_VIEW,
      PERMISSIONS.NOTIFICATIONS_MANAGE_PREFERENCES,
    ],
  },
  audit_logs: {
    label: 'Audit Logs',
    permissions: [PERMISSIONS.AUDIT_LOGS_VIEW],
  },
  dashboard: {
    label: 'Dashboard',
    permissions: [PERMISSIONS.DASHBOARD_VIEW],
  },
};
