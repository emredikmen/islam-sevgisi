# Hadith module and provenance

Hadith Module Foundation: **IMPLEMENTED**. Production Hadith Dataset: **NOT IMPORTED**. Original Arabic/Text Source: **NOT SELECTED**. Turkish Translation: **NOT SELECTED / LICENSE REVIEW REQUIRED**. Topics: **FOUNDATION ONLY / NO DATA**. Bookmarks and active guest/registered support: **IMPLEMENTED**.

Hadith bibliographic identity is not an original digital text source, a translation source, commentary, or grading. These concepts have separate records and provenance. A classical work's bibliographic identity does not grant republication permission for a modern edition or translation. Unknown license fields remain null; no license or authenticity claim is inferred.

The public API is read-only for canonical content. It never synthesizes Arabic text, translations, summaries, explanations, grading, or topics. If an active default or explicitly selected source has no text, the corresponding response field is null. There is no scraping, provider download, remote Hadith fetch, or production seed in Phase 9A.

Bookmarks are private and owned through the server-resolved Firebase identity to application-user mapping. Because anonymous-to-registered Firebase linking preserves the application user, bookmarks remain attached to that user.

Phase 9B: **VERIFIED SOURCE + LICENSE + IMPORT PIPELINE**. It requires reviewed provenance, licensing evidence, manifests, checksums, validation, dry-run support, and a transactional idempotent importer before any religious content is loaded.

W8 web integration uses the authenticated collection, book, topic, source-aware list/detail, and private bookmark-list contracts. A successful empty collection response is rendered as content unavailable rather than as a network failure. Original text is rendered exactly as plain RTL text when supplied; translations are rendered only from an actual selected/default translation source. The web client never infers grading, narrator, authenticity, explanation, or recommendation.

Bookmark ownership remains private and server-derived. Although add/remove endpoints exist, the current public list/detail DTO omits the internal Hadith ID required by those mutation paths. W8 therefore exposes the private saved list but intentionally does not fabricate an ID or enable unsafe add/remove controls. Closing that contract gap requires a separately reviewed backend change.

Phase 8B remains **BLOCKED / EXTERNAL ACCESS PENDING**: official Diyanet Awqat Salah agreement and credentials are required.
