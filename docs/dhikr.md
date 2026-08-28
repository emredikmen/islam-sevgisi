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

Predefined dataset: **CORE V1 IMPORTED**. It contains five reviewed short dhikr formulas, with bibliographic provenance based on Müslim 591, Müslim 597, and official corroboration from the T.C. Diyanet İşleri Başkanlığı Din İşleri Yüksek Kurulu. Meaning/translation is **NOT INCLUDED**. Additional predefined content **REQUIRES REVIEW**. Custom entries remain private user-generated content and are explicitly returned as `CUSTOM`.

Recommended counts are **not** modeled as a property of a dhikr. The existing goal is a personal target, not a religious recommendation. Reviewed counts and context are modeled by the separate Dhikr Routine/Preset model with ordered items and separate provenance.

Routine/Preset dataset: **CORE V1 IMPORTED**.

- `Namaz Sonrası Üç İstiğfar`: Müslim 591 provenance, one item repeated 3 times.
- `Namaz Sonrası 33-33-33 Tesbihatı`: Müslim 597 provenance, ordered counts `33 + 33 + 33 + 1`.

These routines represent only the currently reviewed content scope; neither claims to be the complete/full post-prayer adhkar. The other post-prayer formula referenced with Müslim 591 has not been reviewed or included. Formula provenance (`dhikr.source_id`) and ordering/count/context provenance (`routine.source_id`) are deliberately separate. Personal user goals remain independent from religious routine repeat counts. Routine sessions/history and custom routines are **NOT IMPLEMENTED**.

Counter operations use `(user_id, operation_id)` uniqueness. An exact retry is a no-op success; reusing the ID with another dhikr or increment is an integrity conflict. Reset changes only the manually controlled current counter. It never decreases lifetime count, and reaching a target never resets automatically.

Dhikr reminder definitions are implemented in the notification module with private ownership, local wall-clock time, IANA timezone, and weekday selection. Actual push delivery, sender, scheduler, daily reset semantics, streaks, calendar/statistics, achievements, social features, audio, Redis, and BullMQ are not implemented.
