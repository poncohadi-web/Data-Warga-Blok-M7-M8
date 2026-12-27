# Security Specification — Peta Denah & Data Warga Blok M7, M8, M9

## Data Invariants

1. **PII Isolation**: Resident names (`headOfFamily`), WhatsApp phone numbers (`phone`), and household notes (`notes`) live strictly inside `/residents/{plotId}`, separated from public `/plots/{plotId}` structural map data. Unauthenticated users and non-admin signed-in users cannot `get` or `list` `/residents`.
2. **Plot Integrity**: Every `/residents/{plotId}` and `/dues/{dueId}` write references an existing or atomically created `/plots/{plotId}` via `existsAfter()`.
3. **Admin Authorization**: Only verified Google users (`email_verified == true`) matching the bootstrapped admin email (`ponco.hadi@gmail.com`) or listed in `/admins/{uid}` can create, update, or delete plots, residents, dues, activities, or community config.
4. **Strict Keys & Types**: Every entity enforces `keys().hasAll(...) && keys().hasOnly(...)` on create, explicit `affectedKeys().hasOnly(...)` on update, bounded string lengths, enum validation, numeric bounds, and `request.time` timestamp validation.
5. **Immutable Identity & Timestamps**: `ownerId` and `createdAt` cannot be modified after creation.
6. **Secure List Queries**: Every `allow list` checks `resource.data` directly (`visibility == 'public'` for public non-PII collections, `isAdmin() || resource.data.ownerId == request.auth.uid` for restricted collections).

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Unauthenticated PII Read**: `GET /residents/M9-01` with `auth: null`.
2. **Non-Admin Resident List**: `LIST /residents` by verified non-admin user `bob@example.com`.
3. **Spoofed Admin Email (Unverified)**: `WRITE /plots/M9-01` with `email: 'ponco.hadi@gmail.com'`, `email_verified: false`.
4. **Shadow Field Injection on Plot**: `CREATE /plots/M9-01` by admin with extra field `isAdmin: true`.
5. **Forged Owner UID on Activity**: `CREATE /activities/act-1` by admin with `ownerId: 'other-uid'`.
6. **Orphaned Resident Record**: `CREATE /residents/GHOST-99` where `/plots/GHOST-99` does not exist.
7. **ID Poisoning**: `CREATE /plots/<150-char-invalid-id>` with spaces/symbols.
8. **Value Poisoning on Dues**: `UPDATE /dues/M9-01_2026-12` setting `kasAmount: -50000` or string `"5000"`.
9. **Client-Forged Timestamp**: `CREATE /activities/act-2` with `createdAt` set to a past client timestamp instead of `request.time`.
10. **Immutable Field Overwrite**: `UPDATE /plots/M9-01` modifying `createdAt` or `ownerId`.
11. **Self-Assigned Admin Escalation**: Non-admin executes `CREATE /admins/<selfUid>`.
12. **Public Dues Scraping**: `LIST /dues` by unauthenticated visitor or non-admin user.
