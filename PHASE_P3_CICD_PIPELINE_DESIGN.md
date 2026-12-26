# Phase P3 — CI/CD Pipeline Design

## Stages
1. Install deps.
2. Lint.
3. Typecheck.
4. Unit tests.
5. Integration tests.
6. Security scan.
7. Container build.
8. Image scan.
9. Artifact publish (manual).
10. Manual approval gate.

## Notes
- No auto-deploy to production.
- Existing GitHub Actions present (inspect .github).
