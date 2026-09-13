# Account deletion lifecycle

`DELETE /v1/me/account` is authenticated, self-only and server-authoritative. Registered identities must have an `auth_time` no older than `ACCOUNT_DELETION_MAX_AUTH_AGE_SECONDS` (default 300); anonymous identities use their current authenticated session. Passwords and provider credentials never reach the API.

The API durably records one deletion job, moves the application user to `DELETION_PENDING`, deletes only DB-owned R2 keys with bounded concurrency, deletes the Firebase identity, and transactionally removes public/private application data. The retained user row is an anonymized `DELETED` tombstone so reports and immutable moderation audit references remain stable. Profile and username are removed, so the username may be reused without attaching old audit history to its new owner. Privileged accounts must first have their database role removed through the controlled role-bootstrap process.

Deleted data includes profile, posts/media metadata, interactions, follows, blocks, Quran state, user Dhikr state/custom Dhikr, Hadith bookmarks, notification preferences/reminders/devices and roles. Reports and moderation audit rows remain; their UI projection falls back to “Silinmiş hesap”. Completed jobs retain only internal stable IDs and timing/stage metadata; Firebase UID and other PII are cleared.

External systems cannot share a database transaction. A failed job stays durable and normal application mutations remain blocked. R2 deletes and Firebase `auth/user-not-found` are idempotent. Operators list incomplete jobs without exposing PII and retry one reviewed job with:

```text
SELECT id, user_id, status, stage, error_code, updated_at FROM account_deletion_jobs WHERE status <> 'COMPLETED';
pnpm account-deletion:retry -- --job=<uuid>
```

After deletion, cached Cloudflare responses can survive until their configured edge TTL; production QA must verify the bucket object itself is absent and review/purge CDN cache when policy requires immediate revocation.
