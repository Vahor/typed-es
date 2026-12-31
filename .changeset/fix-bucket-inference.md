---
"@vahor/typed-es": patch
---

Fix bucket aggregation inference to match the Elasticsearch documentation:

- `time_series` now infers a keyed map when `keyed` is omitted, matching the documented default (`keyed: true`). Explicit `keyed: false` still infers an array, and a dynamic `boolean` infers both shapes.
- `rare_terms` now requires `field`, as documented. Queries without a field infer `never` instead of a silent result.
- `significant_text` no longer infers child aggregations in its buckets, which Elasticsearch does not support.
