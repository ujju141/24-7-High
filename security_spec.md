# 24×7 HIGH — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict RBAC Role Escalation Block**: Self-registered users in `/users/{userId}` may only initialize with `role: "CUSTOMER"` (except the bootstrapped platform administrator email when `email_verified == true`). Only `SUPER_ADMIN` may modify any user's `role`.
2. **PII Isolation**: Sensitive user contact fields (`email`, `phone`, `address`) live in `/users/{userId}/private/{docId}`, readable and writable strictly by the document owner or `SUPER_ADMIN`.
3. **Order & Payment Integrity**: Orders and payments require `customerId == request.auth.uid` (for customers) or `isStaffOrAbove()`, immutable `createdAt`, `request.time` timestamps, and strict state progression. Completed/Cancelled orders are locked against non-staff modifications.
4. **Transactional Reservation Integrity**: Reservations require valid `tableId` existence (`exists()`), verified `customerId`, and a deterministic `slotLockKey` to prevent double bookings.
5. **Catalog & Compliance Protection**: Only `MANAGER` or `SUPER_ADMIN` may create, edit, or delete `beverages`, `food_items`, `products`, `categories`, `events`, `promotions`, `suppliers`, `purchases`, and `expenses`. Only `SUPER_ADMIN` may modify `settings/venue` compliance rules.
6. **Immutable Audit Trail**: `/audit_logs` supports `create` by authenticated staff/admin only, `get`/`list` by `SUPER_ADMIN` only, and strictly denies `update` and `delete`.

## 2. Dirty Dozen Attack Payloads
1. **Role Escalation on Registration**: Customer attempts `POST /users/{uid}` with `role: "SUPER_ADMIN"`. Expected: `PERMISSION_DENIED`.
2. **Shadow Field Injection**: Customer creates `/orders/{id}` with an unwhitelisted ghost field `discountOverride: 100`. Expected: `PERMISSION_DENIED`.
3. **Spoofed Unverified Admin Claim**: Attacker sets email to admin email with `email_verified: false`. Expected: `PERMISSION_DENIED`.
4. **Cross-User Order Scraping**: Customer A runs `list` on `/orders` without `customerId == uid`. Expected: `PERMISSION_DENIED`.
5. **PII Snooping**: Customer A requests `/users/{customerB}/private/info`. Expected: `PERMISSION_DENIED`.
6. **Terminal Order Tampering**: Customer modifies `total` or `status` on an order whose status is already `Completed`. Expected: `PERMISSION_DENIED`.
7. **ID Poisoning**: Client submits a 300-character document ID containing special characters (`../../admin`). Expected: `PERMISSION_DENIED`.
8. **Timestamp Forgery**: Client attempts to set `createdAt` to a past timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
9. **Unauthorized Menu Price Tampering**: Customer attempts `updateDoc` on `/beverages/{id}` to set `price: 1`. Expected: `PERMISSION_DENIED`.
10. **Audit Log Deletion**: Staff or manager attempts `deleteDoc` on `/audit_logs/{logId}`. Expected: `PERMISSION_DENIED`.
11. **Financial Expense Injection**: Customer or staff attempts to write `/expenses/{id}`. Expected: `PERMISSION_DENIED`.
12. **Orphaned Reservation**: Client creates `/reservations/{id}` referencing a non-existent `tableId`. Expected: `PERMISSION_DENIED`.
