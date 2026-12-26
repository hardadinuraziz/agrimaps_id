from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum


class OperatorRole(str, Enum):
    SUPER_ADMIN = "super_admin"
    AI_PLATFORM_ADMIN = "ai_platform_admin"
    AI_ENGINEER = "ai_engineer"
    AI_OPERATOR = "ai_operator"
    FINANCE_OPERATOR = "finance_operator"
    CUSTOMER_SUPPORT = "customer_support"
    SECURITY_AUDITOR = "security_auditor"


@dataclass
class OperatorPermissions:
    role: OperatorRole
    can_manage_models: bool = False
    can_manage_tenants: bool = False
    can_view_finops: bool = False


def permissions_for(role: OperatorRole) -> OperatorPermissions:
    mapping = {
        OperatorRole.SUPER_ADMIN: OperatorPermissions(role, True, True, True),
        OperatorRole.AI_PLATFORM_ADMIN: OperatorPermissions(role, True, True, True),
        OperatorRole.AI_ENGINEER: OperatorPermissions(role, True, False, False),
        OperatorRole.AI_OPERATOR: OperatorPermissions(role, False, True, False),
        OperatorRole.FINANCE_OPERATOR: OperatorPermissions(role, False, False, True),
        OperatorRole.CUSTOMER_SUPPORT: OperatorPermissions(role, False, False, False),
        OperatorRole.SECURITY_AUDITOR: OperatorPermissions(role, False, False, False),
    }
    return mapping[role]
