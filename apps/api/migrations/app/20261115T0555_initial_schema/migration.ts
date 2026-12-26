#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1863d496c34a9900a48674d2ccbea110e11a59a22e200053197fdf124dc4c9f4/contract.d.ts';
import type { MigrationPlanOperation } from '@prisma/orm-postgres/components/control';
import startContract from '../../snapshots/1863d496c34a9900a48674d2ccbea110e11a59a22e200053197fdf124dc4c9f4/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/f93aabbb50867915a692f99bb07283d51d191913d47454c9c68411ab3945924d/contract.d.ts';
import endContract from '../../snapshots/f93aabbb50867915a692f99bb07283d51d191913d47454c9c68411ab3945924d/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations(): readonly (MigrationPlanOperation | Promise<MigrationPlanOperation>)[] {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'BillingPlan',
        members: ['FREE', 'PRO', 'ENTERPRISE'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'FarmStatus',
        members: ['ACTIVE', 'INACTIVE', 'SUSPENDED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'FieldStatus',
        members: ['ACTIVE', 'FALLOW', 'HARVESTED', 'PLANNED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'MembershipRole',
        members: ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'SubscriptionStatus',
        members: ['ACTIVE', 'TRIAL', 'PAST_DUE', 'CANCELLED'],
      }),
      this.createTable({
        schema: 'public',
        table: 'Membership',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('organizationId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role', '"MembershipRole"', {
            notNull: true,
            default: lit('MEMBER'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'MembershipRole' } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Organization',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ownerId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Subscription',
        columns: [
          col('amount', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('areaHectares', 'numeric(12,4)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 12, scale: 4 } },
          }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('currency', 'text', {
            notNull: true,
            default: lit('IDR'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('currentPeriodEnd', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('currentPeriodStart', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('organizationId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('plan', '"BillingPlan"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'BillingPlan' } },
          }),
          col('providerSubscriptionId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', '"SubscriptionStatus"', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'SubscriptionStatus' } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'Farm',
        column: col('address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Farm',
        column: col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Farm',
        column: col('status', '"FarmStatus"', {
          notNull: true,
          default: lit('ACTIVE'),
          codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'FarmStatus' } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Field',
        column: col('fieldCode', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Field',
        column: col('harvestDate', 'timestamp(3)', {
          codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Field',
        column: col('perimeterMeters', 'numeric(12,2)', {
          codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 12, scale: 2 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Field',
        column: col('plantingDate', 'timestamp(3)', {
          codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Field',
        column: col('status', '"FieldStatus"', {
          notNull: true,
          default: lit('ACTIVE'),
          codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'FieldStatus' } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('passwordHash', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'Farm',
        column: 'organizationId',
        type: 'text',
      }),
      this.createIndex({
        schema: 'public',
        table: 'Farm',
        index: 'Farm_organizationId_idx',
        columns: ['organizationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Farm',
        index: 'Farm_userId_idx',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Field',
        index: 'Field_farmId_idx',
        columns: ['farmId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Field',
        index: 'Field_fieldCode_key',
        columns: ['fieldCode'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Membership',
        index: 'Membership_organizationId_userId_key',
        columns: ['organizationId', 'userId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Membership',
        index: 'Membership_userId_idx',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Organization',
        index: 'Organization_ownerId_idx',
        columns: ['ownerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Organization',
        index: 'Organization_slug_key',
        columns: ['slug'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Subscription',
        index: 'Subscription_organizationId_key',
        columns: ['organizationId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Subscription',
        index: 'Subscription_providerSubscriptionId_key',
        columns: ['providerSubscriptionId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Subscription',
        index: 'Subscription_status_currentPeriodEnd_idx',
        columns: ['status', 'currentPeriodEnd'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Subscription',
        index: 'Subscription_userId_key',
        columns: ['userId'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Membership',
        foreignKey: {
          name: 'Membership_organizationId_fkey',
          columns: ['organizationId'],
          references: { schema: 'public', table: 'Organization', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Membership',
        foreignKey: {
          name: 'Membership_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Organization',
        foreignKey: {
          name: 'Organization_ownerId_fkey',
          columns: ['ownerId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Farm',
        foreignKey: {
          name: 'Farm_organizationId_fkey',
          columns: ['organizationId'],
          references: { schema: 'public', table: 'Organization', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Subscription',
        foreignKey: {
          name: 'Subscription_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Subscription',
        foreignKey: {
          name: 'Subscription_organizationId_fkey',
          columns: ['organizationId'],
          references: { schema: 'public', table: 'Organization', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
