# Quran data provenance

## Current source decisions

- Arabic canonical text: Tanzil Quran Text, Uthmani, version 1.1, CC BY 3.0. The pipeline is ready, but no actual production import has been performed. Import is possible only from an artifact manually downloaded from the official Tanzil download page.
- Turkish translation: not selected.
- Transliteration: not selected.
- Audio/reciter: not selected.
- Surah names and revelation metadata: no production source selected. They must not be inferred from the Tanzil Quran Text license.

The importer never downloads or scrapes content. Place the official file at `database/quran/import/artifacts/tanzil-uthmani-1.1.txt`. Select these official download options and record them in the generated local manifest:

- Quran text type: `Uthmani`
- Output: `Text with aya numbers` (`surah|ayah|text`)
- Include pause marks: enabled
- Include sajdah signs: disabled
- Include rub-el-hizb signs: disabled
- Include tatweel below superscript alefs: disabled
- Include sequential tanweens: disabled

The artifact and generated `*.manifest.local.json` are intentionally gitignored. This avoids silently treating an unreviewed download as a repository source of truth. Reproducibility comes from the fixed official URL/options, locally recorded raw SHA-256, deterministic parsed checksum, importer version, and tracked attribution notice.

## Import procedure

1. Download the file manually from https://tanzil.net/download/ after accepting its terms.
2. Review its origin and exact options, then run `pnpm quran:manifest:tanzil`. The command creates the local manifest once and will not overwrite it.
3. Run `pnpm quran:validate:tanzil`.
4. Run `pnpm quran:import:tanzil -- --dry-run` and review the structural/checksum report.
5. Ensure all 114 `quran_surahs` parent rows come from a separately reviewed, provenance-safe metadata source.
6. Run `pnpm quran:import:tanzil`.

Validation requires 114 surahs, 6,236 ayahs, continuous per-surah numbering, no duplicate references, and non-empty payloads. Parsing separates only the two numeric reference fields from the Arabic payload. It does not trim, normalize, substitute, or otherwise transform the payload.

The actual import is transactional and idempotent. Exact existing Tanzil text is a no-op. Any differing text or source at the same surah/ayah is an integrity conflict and aborts the transaction. A future Tanzil version must use a separately reviewed upgrade process; it is never an automatic overwrite.
