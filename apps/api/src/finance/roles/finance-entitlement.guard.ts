import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FinanceEntitlementService } from '../../billing/finance-entitlement.service.js';

export const FINANCE_ENTITLEMENT_KEY = 'finance_entitlement';

export const RequireFinanceEntitlement = (key: string) =>
  Reflect.metadata(FINANCE_ENTITLEMENT_KEY, key);

@Injectable()
export class FinanceEntitlementGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly financeEntitlement: FinanceEntitlementService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredKey = this.reflector.get<string>(
      FINANCE_ENTITLEMENT_KEY,
      context.getHandler(),
    );

    if (!requiredKey) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const userId = request.user?.sub || request.user?.id;
    const organizationId = request.params?.organizationId || request.body?.organizationId;

    if (!userId) {
      throw new ForbiddenException('User not authenticated.');
    }

    const check = await this.financeEntitlement.checkFinanceEntitlement(
      userId,
      { key: requiredKey, organizationId },
    );

    if (!check.allowed) {
      throw new ForbiddenException(
        `Finance entitlement '${requiredKey}' is not available: ${check.reason}`,
      );
    }

    return true;
  }
}
