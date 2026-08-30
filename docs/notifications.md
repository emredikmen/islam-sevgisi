# Notifications and reminders

Notification Foundation: **IMPLEMENTED**. Push Device Registration: **IMPLEMENTED**. Notification Preferences: **IMPLEMENTED**. Dhikr Reminder Definitions: **IMPLEMENTED**.

Actual Push Delivery: **NOT IMPLEMENTED**. Firebase Cloud Messaging Delivery: **NOT IMPLEMENTED**. Background Scheduler: **NOT IMPLEMENTED**. Prayer Reminders: **NOT IMPLEMENTED**; the prayer provider integration does not add scheduling or delivery.

The existing `devices` domain is reused for application-user-owned installation registrations. `installationId` is a client-generated UUID and never replaces Firebase identity. Push tokens are sensitive routing identifiers: they are stored for future delivery, never returned by list/registration responses, logged, or included in Swagger examples. Registration supports token rotation and safely deactivates another active registration for the same token.

Preferences are explicit opt-ins. Missing rows mean disabled. Creating a reminder or registering a device never enables a preference. Future delivery eligibility requires all three conditions together: an enabled reminder + enabled notification preference + active push registration.

Dhikr reminders store recurring wall-clock intent as local `HH:mm`, an IANA timezone, and a seven-bit weekday mask. Bit 0 is Monday through bit 6 Sunday; `127` means every day. The public API uses weekday names and never exposes the bitmask. Reminder targets must be an active predefined Dhikr or the current user's active custom Dhikr.

The disabled provider-neutral sender performs no FCM/APNs request. There is no scheduler, cron loop, Redis/BullMQ dependency, outbox, delivery/history table, prayer schedule generation, social/marketing notification, or arbitrary send endpoint.

The web `/settings` route reads effective `DHIKR_REMINDER` and `PRAYER_REMINDER` preferences from the existing API and changes each value only after an explicit user switch action. Missing rows continue to resolve as disabled on the backend. Both authenticated GUEST and REGISTERED application users may manage their own preferences. The client does not send an actor user ID.

Dhikr reminder definitions remain private and continue to use the W6 `/dhikr` CRUD experience; changing the account-level preference does not create, edit or delete a definition. `PRAYER_REMINDER` remains preference-only because no prayer schedule contract exists. The web does not request browser notification permission, register a push device, persist tokens or imply that a saved preference guarantees delivery.

Phase 11B will evaluate a real FCM sender, server credential verification, scheduling/worker architecture, due-reminder calculation, transactional outbox/idempotency, retries, invalid-token deactivation, delivery observability, and real mobile smoke testing. Redis/BullMQ remains an undecided implementation choice.

Existing backlogs remain: Phase 9B requires verified Hadith source/license research and Phase 10B requires Quran audio source/rights research. Prayer reminder generation still requires a separate scheduler and delivery design.
