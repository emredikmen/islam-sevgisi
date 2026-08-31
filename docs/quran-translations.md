# Quran translation provenance and import policy

## Current sources

- Arabic Quran text: Tanzil Uthmani 1.1. Its license and provenance are documented separately in `quran-data.md`.
- Turkish translation: official Tanzil Quran Translations Repository identifier `tr.yazir`, displayed as Elmalılı Hamdi Yazır.
- Diyanet: an unverified template only; no Diyanet artifact is included or importable without reviewed permission evidence.

Tanzil Quran Text licensing does not apply to translations. The official translation repository terms permit the listed translations for non-commercial purposes; other use requires permission from the translator or publisher. The Arabic CC BY 3.0 terms must never be represented as the `tr.yazir` translation license. Public/commercial production therefore remains subject to a separate permission/legal review.

## Official artifact and integrity

Acquire `tr.yazir` only from `https://tanzil.net/trans/`, select `Text with aya numbers` (`txt-2`), and save the UTF-8 export as `database/quran/translations/artifacts/tr.yazir.txt`. Artifacts are intentionally gitignored and runtime API/web requests never contact Tanzil.

The tracked manifest records the provider, translation id, language, translator/display name, official repository and terms URL, acquisition format, snapshot label, counts and hashes:

- raw SHA-256: `4c9a6bea6a1a093dde296c60fe22b7c5c06cdaedf808fb052c0589bd9910f926`;
- parsed SHA-256: `e2185fab9c94d4eb892d8261de3d384db2864860352e3f734fb169c3669ca7f8`;
- 114 surahs and 6,236 ayahs;
- sample text hashes from the beginning, middle, Ayat al-Kursi, and end of the artifact.

The validator removes only the structural `surah|ayah|` prefix and ignores official comment/footer lines. It preserves the meal payload exactly. Count, canonical surah boundaries, continuous ordering, duplicates, missing/extra references, empty text, raw hash, parsed hash, and sample drift are hard failures.

## Commands

```text
pnpm quran:translation:validate:tr.yazir
pnpm quran:translation:import:tr.yazir -- --dry-run
pnpm quran:translation:import:tr.yazir
```

Validation never opens a database connection. Dry-run applies the provenance gate and validates all references against the existing canonical Quran database without writes. Import runs in one transaction, creates or verifies the source, inserts missing rows, verifies the final count and default-source rule, and commits. An exact rerun is a no-op; conflicting source metadata or meal text aborts and rolls back.

The official Tanzil disclaimer says translations are not substitutes for the Quran text and Tanzil does not guarantee their authenticity or accuracy. The repository terms restrict translations to non-commercial use and separately restrict redistribution of the repository list. The tracked evidence enables only non-commercial engineering/import use; it is not production/commercial permission.
