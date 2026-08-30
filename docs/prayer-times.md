# Prayer times and Qibla

Prayer times are supplied server-side by the community-operated [Ezan Vakti API](https://ezanvakti.emushaf.net), which republishes prayer times published by Diyanet. It is not an official Diyanet API. The web never contacts the upstream service directly.

The backend exposes normalized country, city, and district lists plus district daily/range endpoints under `/v1/prayer-times`. Provider fields map to the stable public clock contract: `Imsak → imsak`, `Gunes → sunrise`, `Ogle → dhuhr`, `Ikindi → asr`, `Aksam → maghrib`, and `Yatsi → isha`. Dates are normalized separately to `YYYY-MM-DD`; prayer values remain wall-clock `HH:mm`. The upstream ISO timestamp offset is deliberately ignored because the provider documents that it can contain Turkey's timezone outside Turkey.

The provider returns a multi-day district dataset. The service caches that dataset and location lists in bounded process memory for `PRAYER_TIMES_CACHE_TTL_SECONDS` (default four hours), so daily and range requests for the same district share one upstream call. Redis and database persistence are not required. Expired entries are refetched; provider failures return a controlled 503 and are not cached. Stale-on-error is not implemented because the current cache has no stale-value contract.

Configuration:

- `PRAYER_TIMES_PROVIDER=emushaf`
- `EMUSHAF_PRAYER_TIMES_BASE_URL=https://ezanvakti.emushaf.net`
- `EMUSHAF_PRAYER_TIMES_TIMEOUT_MS=8000`
- `PRAYER_TIMES_CACHE_TTL_SECONDS=14400`
- `PRAYER_TIMES_CACHE_MAX_ENTRIES=1000`

The web defaults to Turkey by finding it in the normalized country response, then lets the user choose city and district. The selected normalized location is stored in browser local storage and restored on refresh. Precise geolocation is still requested only after the explicit “Konumumu Kullan” action and is used only for Qibla; it is not persisted or sent to the prayer-times provider. No reverse-geocoding provider, background polling, prayer reminder scheduling, Redis requirement, or database migration is included.

Qibla remains an independent deterministic great-circle bearing from the provided coordinate to the centrally defined Kaaba coordinate `21.4225, 39.8262`. The visualization is a fixed bearing, not a live device compass.
