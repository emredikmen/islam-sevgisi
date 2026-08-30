# Moderation and Admin Workflow

Report Submission: **IMPLEMENTED**. Block: **IMPLEMENTED**. Moderation Authorization: **IMPLEMENTED**. Report Review Queue: **IMPLEMENTED**. Post Remove/Restore: **IMPLEMENTED**. User Suspend/Reactivate: **IMPLEMENTED**. Audit Trail: **IMPLEMENTED**.

Profile account type (`STANDARD`, `VERIFIED`, `OFFICIAL`) is not an authorization role. Moderation authorization comes only from PostgreSQL `user_roles`: active registered users may hold `MODERATOR` or `ADMIN`; no role row means a standard application user. Firebase custom claims and client input are not authorization sources. There is no HTTP grant/revoke endpoint. Initial role assignment is a controlled database operation; future role-management tooling should validate an active registered user, require an explicit role, remain idempotent, and record bootstrap accountability.

Authenticated ACTIVE REGISTERED users can discover only their own server-authoritative UX capabilities through `GET /v1/me/moderation-capabilities`. The read-only response contains the deterministic role array plus `canAccessModeration` and `canViewAudit`; it exposes no user, Firebase or role-row identifiers. An account without a DB role receives an empty role array and false capabilities. This discovery response never replaces the guards on moderation endpoints and is not accepted back from the client as authority.

Reports follow `PENDING → IN_REVIEW → RESOLVED|REJECTED`. Claiming is serialized with a row lock, cannot steal another moderator's assignment, and final decisions require the assigned actor. Resolution notes are internal. Report decisions never automatically remove content or suspend accounts.

Moderation report list, detail and report-returning mutation responses include `isAssignedToCurrentActor`. This value is computed on the server by comparing internal application-user IDs; usernames and profiles are display metadata and are never used to infer ownership. Release and finalization still re-check assignment inside the backend transaction.

Post removal (`ACTIVE ↔ REMOVED`) and user suspension (`ACTIVE ↔ SUSPENDED`) are explicit, audited, and reversible. User-deleted posts and deleted accounts are not restored. Self-suspension is prohibited; moderators cannot act on privileged accounts, admins may suspend moderators, and admin-to-admin suspension is prohibited. Suspension does not automatically remove historical posts. Media is retained.

For USER reports, `targetId` is the stable `users.id` application-user identifier. Authorized stable-ID suspend/reactivate routes operate directly on this ID, so users without a profile remain moderatable. Existing username routes remain compatible and delegate to the same canonical user moderation logic. Report workflow and target moderation remain independent.

Every critical mutation and its append-only audit insert share one transaction. Audit records have no update/delete HTTP surface and the query endpoint is ADMIN-only. Metadata contains only an optional internal note and never credentials, Firebase identifiers, push tokens, email, or phone.

Moderation Web UI: **IMPLEMENTED**. The fail-closed `/moderation` workspace discovers capabilities from `GET /v1/me/moderation-capabilities`, provides the report queue with status/target-type/reason filters and opaque cursor pagination, and supports the assignment-aware claim/release/resolve/reject workflow. Report finalization remains independent from post/user moderation, and user actions use stable application-user IDs. Audit history is read-only and visible only when the server returns `canViewAudit=true` (ADMIN). `accountType`, username and Firebase claims never authorize this UI.

Role Management UI: **NOT IMPLEMENTED**. Appeals: **NOT IMPLEMENTED**. Timed Suspension: **NOT IMPLEMENTED**. Automated/AI Moderation: **NOT IMPLEMENTED**. Future moderation may evaluate appeals, temporary suspensions, bulk actions, abuse signals, and controlled role tooling. Existing Phase 8B, 9B, 10B, and 11B backlogs remain unchanged.
