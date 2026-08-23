# Dhikr module

Current foundation supports active guest and registered users equally. Firebase anonymous-to-registered linking preserves the same application user ID, so custom dhikr, goals, current counters, and lifetime counters remain attached to the account.

Implemented:

- private custom dhikr create, update, and soft delete;
- per-user targets;
- manually reset current counters and monotonic lifetime counters;
- offline batch increments from 1 to 10,000;
- retry-safe client UUID `operationId` processing;
- personalized predefined-plus-owned-custom listing without N+1 queries;
- predefined religious-content source/provenance model.

Predefined religious content: **NOT IMPORTED / SOURCE REVIEW PENDING**. The production database is intentionally not seeded with unreviewed dhikr, hadith, dua, or attribution data. Custom entries are private user-generated content and are explicitly returned as `CUSTOM`.

Counter operations use `(user_id, operation_id)` uniqueness. An exact retry is a no-op success; reusing the ID with another dhikr or increment is an integrity conflict. Reset changes only the manually controlled current counter. It never decreases lifetime count, and reaching a target never resets automatically.

Not implemented: reminders, push notifications, daily reset semantics, timezone logic, streaks, calendar/statistics, achievements, social features, audio, scheduling, Redis, or BullMQ.
