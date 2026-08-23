# Quran translation provenance and import policy

## Current state

- Arabic: Tanzil Uthmani 1.1 — `IMPORTED / VERIFIED`.
- Turkish meal candidate: Diyanet İşleri Başkanlığı Kur’an-ı Kerim Meali — `LICENSE / REDISTRIBUTION PERMISSION PENDING`.
- Turkish meal imported: `NO`.
- Transliteration: not selected.
- Audio: not selected.

Tanzil Quran Text licensing does not apply to translations. Every translation source requires separate authoritative evidence. The production rule is: **no verified license and permission, no import**.

## License gate

The importer requires a source-matched local evidence record with all of the following before it opens an artifact or connects to the database:

- status `VERIFIED`;
- a non-empty verification basis and timestamp;
- redistribution explicitly allowed;
- digital publication explicitly allowed;
- commercial use explicitly allowed for this production pipeline;
- non-empty license name, license URL, and attribution text;
- exact agreement between the reviewed evidence and local import manifest.

There is no force, skip-license, ignore-permission, remote URL, HTTP endpoint, startup import, or public API bypass. Tracked Diyanet files are deliberately `UNVERIFIED` examples and are not evidence.

## Import workflow

Permission review → authoritative manual artifact acquisition → raw checksum → normalized record validation → deterministic parsed checksum → database mapping dry-run → transactional import → count and default-source verification.

The normalized artifact is an ordered JSON record set containing `surahNumber`, `ayahNumber`, and exact `text`. The importer preserves the source payload and does not rewrite, correct, normalize, paraphrase, or summarize it. References are resolved exclusively against existing `quran_ayahs` through public surah and ayah numbers.

Commands:

```text
pnpm quran:translation:validate -- --source=diyanet
pnpm quran:translation:import -- --source=diyanet --dry-run
pnpm quran:translation:import -- --source=diyanet
```

The current validation command reports the candidate as blocked. Both import variants fail with a non-zero exit until authoritative evidence and a reviewed artifact exist. Dry-run still enforces the complete license gate and performs database reference resolution, but writes zero rows.

Actual imports resolve/create one translation source and all 6,236 ayah mappings inside a transaction, insert or validate translations, verify the final count and default-source rule, then commit. Exact repeats are no-ops; conflicting text or source metadata causes rollback. The importer writes neither canonical Arabic text nor transliteration.
