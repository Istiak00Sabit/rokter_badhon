# Security Specification — Rokter Badhon Ghatail

## 1. Data Invariants
1. **Default-deny safety net**: Every unlisted collection or subcollection is denied (`read, write: if false`).
2. **Authoritative admission**: Protected reads/writes require either an active `auth_links/{uid}` mapping to an active, login-enabled `users/{user_id}` document with a recognized `access_role`, OR the verified bootstrapped administrator (`request.auth.token.email == 'khishtiak@gmail.com' && request.auth.token.email_verified == true`).
3. **No self-assigned roles or shadow fields**: All creates enforce `hasAll` and `hasOnly` exact key lists; all updates enforce `diff(...).affectedKeys().hasOnly(...)` and run entity validation helpers first.
4. **Path variable hardening**: Single-document `get`, `create`, `update`, and `delete` operations validate document IDs with `isValidId()` (alphanumeric, `_`, `-`, length 1–128).
5. **String size limits**: Every string field enforces explicit `.size()` bounds matching `firebase-blueprint.json`.
6. **PII isolation**: Private `users/{id}` documents (email, address, RBAC fields) are readable only by their owner or verified bootstrapped admin; `user_directory/{id}` contains only the 6 presentation fields.
7. **Atomic sync**: Own-profile edits must atomically update both `users/{id}` and `user_directory/{id}` (`getAfter`). Donor approvals atomically update `donor_submissions/{id}`, create `donors/{id}`, and reserve `donor_phone_keys/{phone}`.
8. **Secure list queries**: Every `allow list` enforces `resource.data` predicates (`active == true`, `status == 'published'`, `status == 'active'`, `status == 'pending'`, or role/ownership checks).
9. **Terminal state locking**: Approved/rejected `donor_submissions` cannot be mutated again.
10. **Temporal integrity**: Server timestamps (`request.time`) are enforced on `created_at`, `updated_at`, `requested_at`, `submitted_at`, `approved_at`, `rejected_at`, and `reserved_at`.

## 2. "Dirty Dozen" Attack Payloads
1. Unauthenticated read of `donors/d1` -> `PERMISSION_DENIED`.
2. Signed-in unlinked user reading `users/other-id` -> `PERMISSION_DENIED`.
3. Spoofed admin email with `email_verified: false` reading `audit_logs/a1` -> `PERMISSION_DENIED`.
4. Registration request with extra shadow field `access_role: "developer_admin"` -> `PERMISSION_DENIED`.
5. Registration request with `status: "approved"` -> `PERMISSION_DENIED`.
6. Profile update changing `access_role` or `phone` -> `PERMISSION_DENIED`.
7. Profile update writing `users/u1` without updating synchronized `user_directory/u1` -> `PERMISSION_DENIED`.
8. Donor submission with invalid phone `"12345"` or oversized `name` (> 120 chars) -> `PERMISSION_DENIED`.
9. Donor update modifying immutable `phone` or `total_donations` -> `PERMISSION_DENIED`.
10. Donor approval attempting to re-approve an already `rejected` submission -> `PERMISSION_DENIED`.
11. Blood request created with forged `created_by` != `ownId()` or forged `status: "fulfilled"` -> `PERMISSION_DENIED`.
12. Path poisoning with oversized document ID (> 128 chars) on `donors/{id}` -> `PERMISSION_DENIED`.
