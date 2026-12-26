# Phase P14 — Environment Variable Contract

## Key variables
- DATABASE_URL (secret, required).
- AI_PLATFORM_INTERNAL_SECRET (secret, required).
- AI_PLATFORM_BASE_URL (non-secret, required).
- AI_PROVIDER_BASE_URL / AI_PROVIDER_API_KEY (secret, optional).
- NODE_ENV, PORT, etc.

## Validation
- Zod/class-validator in NestJS; pydantic-settings in Python.
