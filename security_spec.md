# MARKETMATE AI — Firestore Security Specification

## 1. Data Invariants
1. Every document in `businessProfiles`, `generatedContents`, `campaigns`, and `savedOffers` belongs strictly to a single verified Firebase Auth user (`ownerId == request.auth.uid`).
2. `businessProfiles/{userId}` document ID must match `request.auth.uid` and `ownerId`. Listing all business profiles is forbidden.
3. All collection `list` queries on `generatedContents`, `campaigns`, and `savedOffers` enforce `resource.data.ownerId == request.auth.uid` server-side in security rules.
4. All string and list fields have strict `.size()` bounds matching `firebase-blueprint.json`.
5. `createdAt` must equal `request.time` on creation and is immutable on updates; `updatedAt` must equal `request.time` on updates.
6. Completed campaigns (`status == 'Completed'`) are terminal and locked from further updates.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: Read or write any collection with `request.auth == null`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` creating a campaign. Expected: `PERMISSION_DENIED`.
3. **Cross-Tenant Profile Read**: User A requesting `GET /businessProfiles/userB`. Expected: `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: User A creating a campaign with `ownerId: "userB"`. Expected: `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Creating a `BusinessProfile` with extra field `isAdmin: true`. Expected: `PERMISSION_DENIED`.
6. **ID Poisoning**: Creating a document with a 200-char or invalid-character ID (`../admin`). Expected: `PERMISSION_DENIED`.
7. **Oversized String Resource Exhaustion**: Setting `businessName` to a 500-character string (limit 120). Expected: `PERMISSION_DENIED`.
8. **Unbounded Array Injection**: Setting `preferredPlatforms` to 15 elements (limit 8) or non-string elements. Expected: `PERMISSION_DENIED`.
9. **Immutable Field Tampering**: Updating a campaign's `ownerId` or `createdAt`. Expected: `PERMISSION_DENIED`.
10. **Forged Client Timestamp**: Creating a campaign with a backdated `createdAt` instead of `request.time`. Expected: `PERMISSION_DENIED`.
11. **Terminal State Violation**: Updating a campaign whose existing `status` is `'Completed'`. Expected: `PERMISSION_DENIED`.
12. **Blanket List Scraping**: Listing `/campaigns` without matching `where('ownerId', '==', uid)` or attempting to list `/businessProfiles`. Expected: `PERMISSION_DENIED`.
