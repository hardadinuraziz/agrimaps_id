import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FinanceAuthorizationService } from './finance-authorization.service.js';
import type { FinanceRole } from './finance-role.constants.js';

export const FINANCE_ROLES_KEY = 'finance_roles';

export const RequireFinanceRole = (...roles: FinanceRole[]) =>
  Reflect.metadata(FINANCE_ROLES_KEY, roles);

@Injectable()
export class FinanceRoleGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly financeAuth: FinanceAuthorizationService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.get<FinanceRole[]>(
      FINANCE_ROLES_KEY,
      context.getHandler(),
    );

    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const userId = request.user?.id;
    const financeEntityId = request.params?.financeEntityId || request.body?.financeEntityId;

    if (!userId) {
      throw new ForbiddenException('User not authenticated.');
    }

    if (!financeEntityId) {
      throw new ForbiddenException('Finance entity ID is required.');
    }

    const hasRole = await this.financeAuth.requireFinanceRole(
      userId,
      financeEntityId,
      requiredRoles,
    );

    return !!hasRole;
  }
}
