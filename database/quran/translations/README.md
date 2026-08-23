# Translation import workspace

Provider artifacts must be acquired manually from an authoritative source only after license and publication permissions are verified. Place reviewed artifacts under `artifacts/`, the reviewed local manifest at `<source>.manifest.local.json`, and authoritative evidence at `licenses/<source>-license-evidence.local.json`. These paths are gitignored.

The tracked Diyanet files are `UNVERIFIED` templates, not permission evidence. No Diyanet meal text is included in this repository.

The normalized artifact format is a JSON array of exact source payloads:

```json
[{ "surahNumber": 1, "ayahNumber": 1, "text": "SOURCE_TEXT" }]
```

The importer does not rewrite, correct, normalize, or paraphrase `text`.
