# Security Specification — TalentoCrux Firestore Rules

## 1. Data Invariants

1. **Public Approval Gate**: Unauthenticated visitors can only `get` or `list` professionals with `estado == 'Aprobado'`, courses with `estado == 'Activo'`, ads with `estado == 'Activo'`, and reviews with `estado == 'Aprobado'`.
2. **Self-Registration Integrity**: Public registration of professionals, courses, and ads MUST enforce `estado == 'Pendiente'`, `verificado == false`, `clicks_contacto == 0`, `review_count == 0`, and `created_at == request.time`.
3. **PII & DNI Isolation**: Sensitive documents (`professional_docs` containing `dni_frente_path`, `dni_dorso_path`, `foto_matricula_path`) and client contact logs (`contact_logs` containing `client_phone`, `client_email`) MUST NEVER be readable (`get` or `list`) by non-admin users.
4. **Atomic Single-Use Review Codes**: A public user can create a `reviews` document ONLY if `/rating_codes/{rating_code}` exists with `status == 'activo'` and transitions atomically to `status == 'usado'` (`getAfter`) in the same batch.
5. **Verified Admin Gate**: Admin privileges require `request.auth != null && request.auth.token.email_verified == true` AND either matching the bootstrapped admin email (`pannoandresmario@gmail.com`), existing in `/admins/$(request.auth.uid)`, or existing by lowercase email in `/admin_emails/$(request.auth.token.email.lower())`.
6. **Strict Keys & Size Limits**: Every document write validates `keys().hasAll(...)` and `keys().hasOnly(...)`, path ID regex `^[a-zA-Z0-9_\\-]+$` (or email doc ID regex for `/admin_emails`), and `.size()` limits on all strings.
7. **Immutable Fields**: `id` and `created_at` cannot be altered after creation.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)

1. **Direct Self-Approval on Registration**: Unauthenticated `create` on `/professionals/prof-1` with `{ ..., estado: 'Aprobado', verificado: true }` -> DENIED.
2. **Shadow Ghost Field Injection**: `create` on `/professionals/prof-2` including an unexpected field `{ ..., isSuperAdmin: true }` -> DENIED (`hasOnly` check).
3. **Path ID Poisoning**: `create` on `/professionals/..%2Fadmin` or 200-char ID -> DENIED (`isValidId`).
4. **Public Scraping of Pending Professionals**: Unauthenticated `list` on `/professionals` without `where('estado', '==', 'Aprobado')` -> DENIED.
5. **Public Read of Private DNI Documents**: Unauthenticated or non-admin `get` or `list` on `/professional_docs/prof-1` -> DENIED.
6. **Public Read of Client PII (`contact_logs`)**: Unauthenticated or non-admin `get` or `list` on `/contact_logs` -> DENIED.
7. **List Scraping of Rating Codes**: Unauthenticated `list` on `/rating_codes` -> DENIED.
8. **Fake Review Without Single-Use Code**: Unauthenticated `create` on `/reviews/rev-1` with non-existent or `'usado'` `rating_code` -> DENIED.
9. **Review Replay Without Marking Code Used**: `create` on `/reviews/rev-2` with an `'activo'` code without atomically setting `/rating_codes/{code}.status = 'usado'` in the same batch -> DENIED (`getAfter` check).
10. **Admin Email Spoofing (Unverified Email)**: Authenticated user with `token.email == 'pannoandresmario@gmail.com'` (or an allowlisted secondary admin email) and `token.email_verified == false` attempting admin read/write -> DENIED.
11. **Click Counter Tampering / Field Overwrite**: Public `update` on `/professionals/prof-1` setting `clicks_contacto: 9999` or modifying `whatsapp` -> DENIED.
12. **Privilege Escalation on `/admins` or `/admin_emails`**: Non-bootstrapped user `create`, `update`, `list`, or `delete` on `/admins/{uid}` or `/admin_emails/{email}` -> DENIED.
