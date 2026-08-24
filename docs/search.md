# PostgreSQL Search Foundation

Search Foundation: **IMPLEMENTED**. Engine: **PostgreSQL**. Sections: **USERS, POSTS, QURAN, DHIKR, HADITH**.

`GET /v1/search` returns requested domains as independent grouped sections. Each section uses database-side visibility, relevance ordering, `limitPerType + 1`, and a deterministic `hasMore`. Scores are internal and are never compared across domains or exposed. Global Cross-Domain Ranking: **NOT IMPLEMENTED BY DESIGN**.

User and post results exclude inactive/deleted records and both directions of blocking before ranking and limiting. Dhikr search is restricted to active predefined formulas; custom Dhikr is private and excluded. Quran search reads canonical Tanzil Arabic text without trimming, normalization, overwrite, checksum changes, or other data mutation. A single active default Turkish translation may participate when one exists; missing translations remain `null`. Hadith search currently covers active bibliographic metadata and returns an empty section while the production catalog is empty.

The query is trimmed and repeated whitespace is collapsed. SQL uses bound parameters, and literal `%`, `_`, and backslash characters are escaped. PostgreSQL `pg_trgm` supports the targeted profile, post, Surah, Dhikr, and Hadith indexes. No search cache, generic search-index table, background indexing, or external search provider exists.

Semantic Search: **NOT IMPLEMENTED**. Search History: **NOT IMPLEMENTED**. Autocomplete: **NOT IMPLEMENTED**. Advanced Arabic Normalization: **NOT IMPLEMENTED**. Elasticsearch/OpenSearch: **NOT REQUIRED FOR MVP**.

Future work may evaluate a derived diacritic-insensitive Quran index, licensed Turkish meal search, verified Hadith original/translation full-text search, autocomplete, hashtags/mentions, per-domain cursor pagination, analytics, and semantic/vector search only after a demonstrated product need. Existing backlogs remain unchanged: Phase 8B external Diyanet access, Phase 9B Hadith source/license research, Phase 10B Quran audio rights research, and Phase 11B FCM delivery/scheduling architecture.
