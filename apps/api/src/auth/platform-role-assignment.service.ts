import { Injectable, NotFoundException } from '@nestjs/common';
import type { PlatformRole } from './platform-role.decorator.js';

export interface PlatformRoleAssignment {
  userId: string;
  role: PlatformRole;
  assignedBy: string;
  assignedAt: Date;
  revokedAt: Date | null;
}

/**
 * PlatformRoleAssignmentService manages platform-level role assignments
 * (PLATFORM_SUPER_ADMIN, BILLING_ADMIN) separate from organization-level
 * MembershipRole (OWNER/ADMIN/MEMBER/VIEWER).
 *
 * Phase 1 implementation uses an in-memory store. A `platform_role_assignment`
 * database table is required for production persistence (see migration proposal).
 * No database migrations are executed in this stage.
 */
@Injectable()
export class PlatformRoleAssignmentService {
  private readonly assignments = new Map<
    string,
    Map<PlatformRole, PlatformRoleAssignment>
  >();

  assignRole(
    userId: string,
    role: PlatformRole,
    assignedBy: string,
  ): PlatformRoleAssignment {
    const userAssignments = this.assignments.get(userId) ?? new Map();
    const assignment: PlatformRoleAssignment = {
      userId,
      role,
      assignedBy,
      assignedAt: new Date(),
      revokedAt: null,
    };
    userAssignments.set(role, assignment);
    this.assignments.set(userId, userAssignments);
    return assignment;
  }

  revokeRole(userId: string, role: PlatformRole): void {
    const userAssignments = this.assignments.get(userId);
    if (!userAssignments) {
      throw new NotFoundException('No platform role assignments found for user.');
    }
    const existing = userAssignments.get(role);
    if (!existing) {
      throw new NotFoundException(
        `User does not have platform role ${role}.`,
      );
    }
    existing.revokedAt = new Date();
    userAssignments.delete(role);
    if (userAssignments.size === 0) {
      this.assignments.delete(userId);
    }
  }

  getUserRoles(userId: string): PlatformRole[] {
    const userAssignments = this.assignments.get(userId);
    if (!userAssignments) return [];
    return Array.from(userAssignments.keys());
  }

  hasRole(userId: string, role: PlatformRole): boolean {
    const userAssignments = this.assignments.get(userId);
    if (!userAssignments) return false;
    return userAssignments.has(role);
  }

  requireRole(userId: string, role: PlatformRole): PlatformRoleAssignment {
    const userAssignments = this.assignments.get(userId);
    if (!userAssignments) {
      throw new NotFoundException('No platform role assignments found for user.');
    }
    const assignment = userAssignments.get(role);
    if (!assignment) {
      throw new NotFoundException(
        `User does not have platform role ${role}.`,
      );
    }
    return assignment;
  }

  listUsersWithRole(role: PlatformRole): string[] {
    const users: string[] = [];
    for (const [userId, userAssignments] of this.assignments) {
      if (userAssignments.has(role)) {
        users.push(userId);
      }
    }
    return users;
  }
}
