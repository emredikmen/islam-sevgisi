# Prayer times and Qibla

Current foundation provides coordinate/date/timezone request contracts, a provider-neutral `PrayerTimesProvider`, bounded in-memory TTL caching, active guest/registered access, and deterministic Qibla bearing calculation.

The future primary provider candidate is the official T.C. Diyanet İşleri Başkanlığı Awqat Salah API: https://awqatsalah.diyanet.gov.tr/. **OFFICIAL API ACCESS PENDING.** Official credentials must be obtained through the provider request process before Phase 8B. Credentials remain server-side and must never be committed or returned to clients. Official websites must not be scraped.

The Phase 8A Diyanet adapter makes no remote calls and produces no fallback prayer times. Disabled or unavailable provider requests return a controlled service-unavailable response. Phase 8B will implement the verified official API contract, real provider smoke testing, and provider/cache validation.

Qibla uses the great-circle initial bearing from the request coordinate to the centrally defined Kaaba coordinate `21.4225, 39.8262`, based on the commonly used WGS84 geospatial reference coordinate. Bearings are degrees clockwise from true north. Direction is undefined at the Kaaba coordinate and is rejected instead of returning `NaN`.

Prayer reminders, saved locations, notifications, azan audio, routine polling, background jobs, Hijri calendar, and offline prayer calculation are **NOT IMPLEMENTED**. Redis remains optional and is not required by this module.

The W7 web integration requests browser geolocation only after an explicit user action. Coordinates remain in component memory for the current page session; the web client does not persist or log them. Daily requests use the user's local `YYYY-MM-DD` calendar date and browser IANA timezone, while the modest range view uses the existing maximum-31-day backend contract.

Qibla remains available independently of the prayer-time provider. The web visualization rotates a static indicator using the backend-returned bearing; it is not a live device compass and does not request orientation-sensor permission. Provider `503`, temporary upstream failure, invalid input, no-data, and network states are rendered separately. No fake times, scraping, geocoding service, or third-party prayer provider is used.
