# Security Specification: Office Expense Ledger

## 1. Data Invariants
1. Every `Expense` document must have `ownerId == request.auth.uid`, a verified email (`request.auth.token.email_verified == true`), positive numeric `amount` (`> 0 && <= 100000000`), valid `YYYY-MM-DD` `date`, matching `YYYY-MM` `monthKey`, bounded `description` (`1..300` chars), allowlisted `category`, allowlisted `paymentMethod`, valid `voucherNo` (`1..32` chars), and server-generated `createdAt`/`updatedAt == request.time`.
2. Users may only read (`get` and `list`), create, update, or delete `Expense` documents where `ownerId == request.auth.uid`.
3. `UserProfile` documents at `/users/{userId}` are strictly owner-isolated (`request.auth.uid == userId`), `list` is forbidden, `delete` is forbidden, and `uid`/`createdAt` are immutable.
4. No arbitrary extra ("shadow") fields are allowed on any document (`keys().hasOnly(...)` + `affectedKeys().hasOnly(...)`).
5. All document path IDs must pass `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Create**: `{ ownerId: "anon", amount: 500, ... }` with `auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Create**: `{ ownerId: "userA", amount: 500, ... }` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing (Owner Impersonation)**: User A creates expense with `{ ownerId: "userB", ... }` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: User A creates expense with extra field `{ ..., isApproved: true }` -> `PERMISSION_DENIED`.
5. **Negative / Zero / Overflow Amount**: User A creates expense with `{ ..., amount: -100 }` or `{ ..., amount: 0 }` or `{ ..., amount: 9999999999 }` -> `PERMISSION_DENIED`.
6. **Client-Spoofed Timestamp**: User A creates expense with `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
7. **Mismatched `monthKey` Partition**: User A sets `date: "2026-12-15"` and `monthKey: "2026-01"` -> `PERMISSION_DENIED`.
8. **Oversized Description (DoW Attack)**: User A submits `description` of 5,000 characters -> `PERMISSION_DENIED`.
9. **Path ID Poisoning**: User A writes to `/expenses/../../admin` or 500-char doc ID -> `PERMISSION_DENIED`.
10. **Cross-Tenant Read / List Scraping**: User B queries `collection(db, "expenses")` without `where("ownerId", "==", "userB")` or calls `getDoc` on User A's expense -> `PERMISSION_DENIED`.
11. **Immutable Field Tampering on Update**: User A updates `ownerId` or `createdAt` on an existing expense -> `PERMISSION_DENIED`.
12. **User Enumeration (`list /users`)**: Authenticated user attempts to `list` `/users` -> `PERMISSION_DENIED`.
