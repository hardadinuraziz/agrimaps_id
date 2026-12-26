# Customer Mobile App — Stage 1 Audit

## Existing Components
- React Native app at apps/mobile (bare RN 0.76.5 + NativeWind + SQLite offline foundation).
- Screens: Home, Login, Fields, Satellite, AI, CropCycles, FarmActivities, Harvests, Finance, Expenses.
- Services: api.ts, auth, offline, sync, conflict resolver, attachment queue.
- Native: Kotlin LocationModule, iOS Podfile/Info.plist scaffold.
- Tests: __tests__ present; Jest config.

## Reusable
- NativeWind theme, UI components (Button, Input, Card, Badge, StateViews).
- SQLite outbox + sync engine + conflict resolver.
- Kotlin location module.

## Missing
- Subscription/billing portal screens.
- Customer 360 / profile / org settings.
- Push notifications, biometric, deep links.
- E2E tests, accessibility.

## Risks
- Jest/RN 0.76.5 incompatibility (error-guard TS).
- Bare RN vs Expo (master plan says Expo Dev Build).
- No real AI integration; uses stubs.

## Next Steps
Stage 2: shared mobile architecture & design system (already largely present; refine).
