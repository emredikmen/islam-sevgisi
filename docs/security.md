# Security baseline

- Firebase proves external identity; PostgreSQL application users, status, type, and roles remain the source of authorization decisions. Never accept a client-supplied user ID or role as authority.
- The web application never receives Firebase Admin credentials. Public Firebase Web configuration is environment-provided; service-account JSON, `private_key`, and Admin `client_email` remain server-only.
- Firebase Web SDK owns browser persistence. ID tokens are obtained when required, attached transiently as Bearer credentials, and never copied into local storage, session storage, cookies, query strings, rendered DOM, or logs.
- The API stores no user passwords. Firebase and provider credentials belong in the deployment secret manager, not Git, images, logs, or `.env` artifacts.
- Use separate least-privileged PostgreSQL migration and runtime roles. Restrict network access and require encrypted provider connections in production.
- CORS is an explicit production allowlist with credentials support; wildcard production origins are rejected. CORS is a browser control, not authentication.
- Helmet supplies baseline response headers. The one MiB body limit and process-local request limiter reduce generic abuse; edge/WAF controls remain necessary for distributed attacks.
- Trust forwarded client addresses only through the explicitly configured number of controlled proxy hops. Leave `TRUST_PROXY_HOPS=0` for direct exposure.
- Public errors contain a safe message and request ID. Unexpected exceptions do not expose stack traces, SQL, internal paths, credentials, tokens, or provider responses.
- Push tokens and device identifiers are private operational data. Limit their access, never include them in public API projections, and remove invalid tokens through the notification lifecycle.
- Direct media upload uses short-lived presigned operations. Treat full presigned URLs as credentials: do not persist or log their query strings. The application stores the validated storage key as source of truth.
- Moderation actions must pass server-side role checks and retain the existing audit trail. Audit records do not justify logging report bodies or secrets in infrastructure logs.
- Profile, follow, block and report mutations derive the actor from the verified Firebase Bearer identity. The client supplies only the target username or post id and never an actor user id. Public `accountType` badges are presentation metadata, not authorization roles.
- Browser geolocation is requested only after explicit user action. Precise coordinates used for Prayer/Qibla requests remain in transient component memory and are not copied into browser storage, analytics, application logs, or rendered UI. Provider credentials remain server-only.
- Hadith reads and private bookmark listing derive the actor from the Firebase Bearer identity. The web client does not accept or send an actor user ID, fetch external religious content, synthesize translations or grading, or render backend religious strings as raw HTML.
- Search derives the actor from the Firebase Bearer identity. Block/private filtering, parameterized SQL, and wildcard escaping remain server-side; the application does not create a separate search-history record, write queries to browser storage, add analytics, call external/AI search services, send actor IDs, or render results as raw HTML. Shareable URL state may naturally remain in browser history. HTTP structured logging records `request.path`, not query strings.
- Block visibility and mutual-follow cleanup remain server-side rules. A blocked profile 404 is rendered without revealing which party initiated the block. Report and block are distinct, explicit operations.
- Rotate exposed credentials immediately, revoke affected sessions or keys, preserve safe audit evidence, and investigate using request IDs rather than sensitive payloads.
