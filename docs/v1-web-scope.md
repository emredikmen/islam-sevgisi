# V1 web surface scope

The V1 web interface exposes only features with complete product behavior and operational readiness.

The following foundations remain in the repository and backend, but are intentionally absent from production-facing navigation and controls:

- Hadith reading, bookmarks, navigation, and search results
- Quran audio playback and availability controls
- Notification preferences, reminder delivery, device controls, and Dhikr reminder controls
- The unfinished profile media tab

Direct access to `/hadith` returns the standard not-found response. The `/dev/design-system` route remains available for local development and returns not-found in production. These are presentation boundaries only; API contracts, database schema, and deferred implementation code remain unchanged.
