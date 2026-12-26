import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PlatformRole } from './platform-role.decorator.js';
import type { Permission } from './permission.decorator.js';

export const PLATFORM_PERMISSIONS: Record<string, Permission[]> = {
  platform: [
    'platform.dashboard.read',
    'platform.settings.read',
    'platform.settings.update',
    'platform.audit.read',
  ],
  admins: [
    'platform.admins.read',
    'platform.admins.create',
    'platform.admins.update',
    'platform.admins.suspend',
  ],
  roles: ['platform.roles.read', 'platform.roles.assign'],
  pricing: [
    'pricing.plans.read',
    'pricing.plans.create',
    'pricing.plans.update',
    'pricing.prices.create',
    'pricing.prices.submit',
    'pricing.prices.approve',
    'pricing.prices.publish',
    'pricing.prices.archive',
  ],
  billing: [
    'billing.subscriptions.read',
    'billing.subscriptions.manage',
    'billing.invoices.read',
    'billing.transactions.read',
    'billing.analytics.read',
  ],
  customers: ['customers.read', 'customers.manage'],
  analytics: ['analytics.platform.read'],
  security: ['platform.security.read', 'platform.security.manage'],
};

const ROLE_PERMISSION_MAP: Record<PlatformRole, Permission[]> = {
  PLATFORM_SUPER_ADMIN: [
    'platform.dashboard.read',
    'platform.settings.read',
    'platform.settings.update',
    'platform.audit.read',
    'platform.admins.read',
    'platform.admins.create',
    'platform.admins.update',
    'platform.admins.suspend',
    'platform.roles.read',
    'platform.roles.assign',
    'pricing.plans.read',
    'pricing.plans.create',
    'pricing.plans.update',
    'pricing.prices.create',
    'pricing.prices.submit',
    'pricing.prices.approve',
    'pricing.prices.publish',
    'pricing.prices.archive',
    'billing.subscriptions.read',
    'billing.subscriptions.manage',
    'billing.invoices.read',
    'billing.transactions.read',
    'billing.analytics.read',
    'customers.read',
    'customers.manage',
    'analytics.platform.read',
    'platform.security.read',
    'platform.security.manage',
  ],
  ADMIN: [
    'platform.dashboard.read',
    'platform.settings.read',
    'platform.admins.read',
    'platform.roles.read',
    'pricing.plans.read',
    'pricing.plans.create',
    'pricing.plans.update',
    'pricing.prices.create',
    'pricing.prices.submit',
    'billing.subscriptions.read',
    'billing.subscriptions.manage',
    'billing.invoices.read',
    'billing.transactions.read',
    'billing.analytics.read',
    'customers.read',
    'customers.manage',
    'analytics.platform.read',
    'platform.security.read',
  ],
  BILLING_ADMIN: [
    'platform.dashboard.read',
    'platform.settings.read',
    'pricing.plans.read',
    'pricing.plans.create',
    'pricing.plans.update',
    'pricing.prices.create',
    'pricing.prices.submit',
    'billing.subscriptions.read',
    'billing.subscriptions.manage',
    'billing.invoices.read',
    'billing.transactions.read',
    'billing.analytics.read',
    'customers.read',
    'analytics.platform.read',
  ],
  ANALYST: [
    'platform.dashboard.read',
    'platform.settings.read',
    'pricing.plans.read',
    'billing.subscriptions.read',
    'billing.invoices.read',
    'billing.transactions.read',
    'billing.analytics.read',
    'customers.read',
    'analytics.platform.read',
  ],
};

@Injectable()
export class PermissionService {
  constructor(private readonly prisma: PrismaService) {}

  async hasPermissions(
    userId: string,
    permissions: Permission[],
    mode: 'any' | 'all' = 'all',
  ): Promise<boolean> {
    if (permissions.length === 0) return true;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!user) return false;

    const rolePermissions = ROLE_PERMISSION_MAP[user.role as PlatformRole] ?? [];
    const granted = new Set(rolePermissions);

    // Also check DB-stored role permissions
    const dbRolePerms = await this.prisma.rolePermission.findMany({
      where: { role: user.role as PlatformRole },
      select: { permission: { select: { key: true } } },
    });
    for (const rp of dbRolePerms) {
      granted.add(rp.permission.key);
    }

    if (mode === 'any') {
      return permissions.some((p) => granted.has(p));
    }
    return permissions.every((p) => granted.has(p));
  }

  async getPermissionsForRole(role: PlatformRole): Promise<Permission[]> {
    return ROLE_PERMISSION_MAP[role] ?? [];
  }

  getRolePermissionMap(): Record<PlatformRole, Permission[]> {
    return ROLE_PERMISSION_MAP;
  }

  async createPermission(input: {
    key: string;
    name: string;
    description?: string;
    category: string;
  }) {
    const existing = await this.prisma.permission.findUnique({
      where: { key: input.key },
    });
    if (existing) {
      throw new BadRequestException(`Permission "${input.key}" already exists.`);
    }
    return this.prisma.permission.create({
      data: {
        key: input.key,
        name: input.name,
        description: input.description ?? null,
        category: input.category,
      },
    });
  }

  async listPermissions() {
    return this.prisma.permission.findMany({
      orderBy: [{ category: 'asc' }, { key: 'asc' }],
    });
  }

  async assignPermissionToRole(
    role: PlatformRole,
    permissionKey: string,
    grantedBy: string,
  ) {
    const permission = await this.prisma.permission.findUnique({
      where: { key: permissionKey },
    });
    if (!permission) {
      throw new NotFoundException(`Permission "${permissionKey}" not found.`);
    }

    const existing = await this.prisma.rolePermission.findUnique({
      where: { role_permissionId: { role, permissionId: permission.id } },
    });
    if (existing) {
      return existing;
    }

    return this.prisma.rolePermission.create({
      data: {
        role,
        permissionId: permission.id,
        grantedBy,
      },
    });
  }

  async revokePermissionFromRole(role: PlatformRole, permissionKey: string) {
    const permission = await this.prisma.permission.findUnique({
      where: { key: permissionKey },
    });
    if (!permission) {
      throw new NotFoundException(`Permission "${permissionKey}" not found.`);
    }

    return this.prisma.rolePermission.delete({
      where: { role_permissionId: { role, permissionId: permission.id } },
    });
  }

  async listRolePermissions(role: PlatformRole) {
    return this.prisma.rolePermission.findMany({
      where: { role },
      include: { permission: true },
    });
  }

  async seedDefaultPermissions() {
    const allPermissions: Array<{
      key: string;
      name: string;
      description: string;
      category: string;
    }> = [
      // Platform
      { key: 'platform.dashboard.read', name: 'Read Platform Dashboard', description: 'View platform dashboard metrics', category: 'PLATFORM' },
      { key: 'platform.settings.read', name: 'Read Platform Settings', description: 'View global platform settings', category: 'PLATFORM' },
      { key: 'platform.settings.update', name: 'Update Platform Settings', description: 'Modify global platform settings', category: 'PLATFORM' },
      { key: 'platform.audit.read', name: 'Read Audit Logs', description: 'View platform audit log entries', category: 'PLATFORM' },
      { key: 'platform.security.read', name: 'Read Security Events', description: 'View security center events', category: 'SECURITY' },
      { key: 'platform.security.manage', name: 'Manage Security', description: 'Manage sessions, MFA, and security settings', category: 'SECURITY' },

      // Admins
      { key: 'platform.admins.read', name: 'Read Administrators', description: 'View administrator accounts', category: 'PLATFORM' },
      { key: 'platform.admins.create', name: 'Create Administrator', description: 'Create new administrator accounts', category: 'PLATFORM' },
      { key: 'platform.admins.update', name: 'Update Administrator', description: 'Modify administrator accounts', category: 'PLATFORM' },
      { key: 'platform.admins.suspend', name: 'Suspend Administrator', description: 'Suspend or reactivate administrator accounts', category: 'PLATFORM' },

      // Roles
      { key: 'platform.roles.read', name: 'Read Roles', description: 'View platform roles and permissions', category: 'PLATFORM' },
      { key: 'platform.roles.assign', name: 'Assign Roles', description: 'Assign permissions to roles', category: 'PLATFORM' },

      // Pricing
      { key: 'pricing.plans.read', name: 'Read Pricing Plans', description: 'View pricing plans', category: 'PRICING' },
      { key: 'pricing.plans.create', name: 'Create Pricing Plan', description: 'Create new pricing plans', category: 'PRICING' },
      { key: 'pricing.plans.update', name: 'Update Pricing Plan', description: 'Modify pricing plans', category: 'PRICING' },
      { key: 'pricing.prices.create', name: 'Create Price', description: 'Create price versions', category: 'PRICING' },
      { key: 'pricing.prices.submit', name: 'Submit Price for Approval', description: 'Submit draft price for approval', category: 'PRICING' },
      { key: 'pricing.prices.approve', name: 'Approve Price', description: 'Approve pending prices', category: 'PRICING' },
      { key: 'pricing.prices.publish', name: 'Publish Price', description: 'Publish approved prices', category: 'PRICING' },
      { key: 'pricing.prices.archive', name: 'Archive Price', description: 'Archive prices', category: 'PRICING' },

      // Billing
      { key: 'billing.subscriptions.read', name: 'Read Subscriptions', description: 'View customer subscriptions', category: 'BILLING' },
      { key: 'billing.subscriptions.manage', name: 'Manage Subscriptions', description: 'Manage customer subscriptions', category: 'BILLING' },
      { key: 'billing.invoices.read', name: 'Read Invoices', description: 'View invoices', category: 'BILLING' },
      { key: 'billing.transactions.read', name: 'Read Transactions', description: 'View payment transactions', category: 'BILLING' },
      { key: 'billing.analytics.read', name: 'Read Billing Analytics', description: 'View billing analytics', category: 'BILLING' },

      // Customers
      { key: 'customers.read', name: 'Read Customers', description: 'View customer accounts', category: 'CUSTOMERS' },
      { key: 'customers.manage', name: 'Manage Customers', description: 'Manage customer accounts', category: 'CUSTOMERS' },

      // Analytics
      { key: 'analytics.platform.read', name: 'Read Platform Analytics', description: 'View platform-wide analytics', category: 'ANALYTICS' },
    ];

    for (const perm of allPermissions) {
      const existing = await this.prisma.permission.findUnique({
        where: { key: perm.key },
      });
      if (!existing) {
        await this.prisma.permission.create({
          data: {
            key: perm.key,
            name: perm.name,
            description: perm.description,
            category: perm.category as any,
          },
        });
      }
    }

    return { permissions: allPermissions.length, status: 'SEEDED' };
  }
}
