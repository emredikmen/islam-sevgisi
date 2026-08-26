# Web authentication

## Identity model

Firebase proves the external identity. PostgreSQL remains authoritative for the application user type (`GUEST` or `REGISTERED`), account status, profile, and authorization decisions. The browser never sends a trusted user ID or role.

W2 uses Firebase Web SDK in client components and the existing API contracts:

- `POST /v1/auth/session`: idempotently creates or synchronizes the application user.
- `GET /v1/me`: resolves application user, status, profile, and onboarding requirement.
- `PATCH /v1/me/profile`: completes the existing registered-profile onboarding contract.

## Guest and registered sessions

Public pages remain readable without opening an auth wall. The first page load does not create a Firebase identity. Selecting “Misafir olarak devam et” calls Firebase anonymous authentication; the returned ID token is synchronized to an application `GUEST` through the backend.

Firebase local persistence restores the identity across reloads. The auth listener then repeats the idempotent session sync and current-user read without client-supplied identity fields.

A non-anonymous Firebase identity resolves to a backend `REGISTERED` application user. `SUSPENDED` and `DELETED` responses remain controlled unavailable states and are not silently recreated or treated as normal registered accounts.

## Anonymous account linking

An active anonymous identity is upgraded in place:

- Email registration builds an `EmailAuthProvider` credential and calls `linkWithCredential`.
- Google registration calls `linkWithPopup` on the current anonymous user.

`createUserWithEmailAndPassword` and ordinary Google sign-in are used only when no anonymous user exists. This preserves the Firebase UID and therefore lets the existing backend upgrade the same domain user from `GUEST` to `REGISTERED`.

Credential collisions are never auto-merged. `credential-already-in-use` and `email-already-in-use` produce a controlled message asking the user to leave the guest session before signing into the existing account. Guest data merge is outside W2.

## Bearer requests and storage

The central API helper calls the current Firebase user's normal `getIdToken()` and attaches `Authorization: Bearer …`. It does not force-refresh every request, log credentials, or persist raw tokens in local storage, session storage, cookies, URLs, or application state. HTTP 401, 403, 409, 429, and 5xx responses remain distinct; a 403 does not cause a global login redirect.

## Logout and onboarding

Logout calls Firebase `signOut` only. It does not delete either account, remove backend data, or immediately create a new anonymous identity. The user returns to the public unauthenticated experience and may explicitly continue as a new guest later.

For a registered user whose `GET /v1/me` response has `onboardingRequired=true`, the web displays the existing `username`, `displayName`, and optional `bio` fields. Backend validation and case-insensitive uniqueness remain authoritative.

## Public configuration

Required public values:

- `NEXT_PUBLIC_API_BASE_URL`
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Firebase Web API keys are public configuration, not Admin secrets. Never place service-account JSON, Admin private keys, database credentials, or object-storage secrets in `NEXT_PUBLIC_` variables.

## Local and manual smoke test

1. Put the public Firebase Web values in the gitignored root `.env` and keep API CORS allowlisting `http://localhost:3001`.
2. Start the API at `http://localhost:3000` and web at `http://localhost:3001`.
3. In an isolated browser profile, choose guest continuation and confirm the UI resolves `GUEST`.
4. Reload and confirm the same anonymous session/application semantics are restored.
5. Use a privately chosen test credential in the browser to verify anonymous-to-email linking; do not share the password in logs or automation.
6. Verify Google popup linking manually. Popup/redirect behavior on mobile web remains a future compatibility review.

Automated tests mock Firebase at the adapter boundary. They do not require real credentials or introduce an authentication bypass.
