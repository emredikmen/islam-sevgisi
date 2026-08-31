# Quran data provenance

## Current source decisions

- Arabic canonical text: Tanzil Quran Text, Uthmani, version 1.1, CC BY 3.0. The reviewed official artifact was imported on 2026-08-23.
- Turkish translation: Diyanet İşleri Başkanlığı Kur’an-ı Kerim Meali is an import candidate only. License, redistribution, commercial-use, and digital-publication permission remain unverified; it has not been imported.
- Transliteration: not selected.
- Audio/reciter: not selected.
- Surah names, ayah counts, revelation type and revelation order: Tanzil Quran Metadata version 1.0. The artifact header identifies it as `cc-by`; provenance was checked against the official metadata documentation before import. Turkish surah names remain unset.

The importer never downloads or scrapes content. Place the official files at `database/quran/import/artifacts/tanzil-uthmani-1.1.txt` and `database/quran/import/artifacts/quran-data.xml`. Select these official text download options and record both artifacts in the generated local manifest:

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
5. Confirm the metadata license/provenance gate, the 114-surah structure, and the text/metadata count cross-check.
6. Run `pnpm quran:import:tanzil`, then rerun it to verify idempotency.

Validation requires 114 surahs, 6,236 ayahs, continuous per-surah numbering, no duplicate references, and non-empty payloads. Parsing separates only the two numeric reference fields from the Arabic payload. It does not trim, normalize, substitute, or otherwise transform the payload.

The actual import is transactional and idempotent. Exact existing Tanzil text is a no-op. Any differing text, source, or surah metadata at the same reference is an integrity conflict and aborts the transaction. The 2026-08-23 production import produced 114 surahs, 6,236 sourced ayahs, and one active Tanzil source; its immediate rerun inserted zero rows and reported 6,236 unchanged ayahs. Translation, transliteration, and audio data were not imported. A future Tanzil version must use a separately reviewed upgrade process; it is never an automatic overwrite.

The verified production provenance is recorded without committing the source artifacts:

- Tanzil Uthmani 1.1 raw SHA-256: `18c719bb3ba26d32ef457f40dad77cd28c4c5a34156833e26a8e5fcfdd246fb1`
- Quran Metadata 1.0 raw SHA-256: `8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a`
- Parsed Quran dataset SHA-256: `ea3c6d86f32ab82013a0ac946a9f1c50eec6419f52a4b3cc82964eb73a2f7356`
- Metadata structural SHA-256: `43dc4b91ba030fd9d45d0c2429ed24da0e85685a49a083c646ed3784ca79a88e`

The gitignored local manifest records the same values together with acquisition time and filenames.

## Turkish translation

The selected Turkish meal is the official Tanzil Quran Translations Repository `tr.yazir` export, displayed as Elmalılı Hamdi Yazır. Its artifact, hashes, validator/importer workflow, and translation-specific terms are documented in `quran-translations.md`. Those terms are separate from the Arabic Tanzil Quran Text CC BY 3.0 license and require a production permission review.
