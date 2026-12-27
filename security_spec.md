# Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: Every document in `/users/{userId}` holds private account data (`email`, `fullName`, `photoURL`) and may only be read, created, updated, or deleted when `request.auth.uid == userId`.
2. **No Collection Enumeration**: `allow list: if false;` on `/users/{userId}` blocks any user from listing or scraping member records.
3. **Immutable Identity Fields**: `uid`, `email`, `provider`, and `createdAt` cannot be modified after profile creation.
4. **No Shadow or Privilege Fields**: `hasOnly(...)` blocks extra fields such as `role`, `isAdmin`, or `verified`.
5. **Server Timestamps**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. **Safe URL & Size Bounds**: `fullName` (1–120 chars), `email` (3–254 chars, email format), `photoURL` (`""` or `https://`, ≤1024 chars), `uid` (1–128 chars, alphanumeric/`_`/`-`).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Unauthenticated `get` on `/users/alice` → DENIED
2. Authenticated user `bob` reading `/users/alice` → DENIED
3. Authenticated user `bob` running `list` on `/users` → DENIED
4. Creating `/users/alice` with `uid: "bob"` (spoofed identity) → DENIED
5. Creating `/users/alice` with extra field `isAdmin: true` (shadow field) → DENIED
6. Creating `/users/alice` with `provider: "admin"` (invalid enum) → DENIED
7. Creating `/users/alice` with `photoURL: "javascript:alert(1)"` (unsafe URL) → DENIED
8. Creating `/users/alice` with client-forged `createdAt` timestamp → DENIED
9. Creating `/users/alice` with `fullName` > 120 chars → DENIED
10. Updating `/users/alice` to change `email` or `provider` (immutable field) → DENIED
11. Updating `/users/alice` to include `role: "owner"` (shadow update) → DENIED
12. Deleting `/users/alice` while signed in as `bob` → DENIED
