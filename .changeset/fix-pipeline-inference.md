---
"@vahor/typed-es": patch
---

Fix pipeline aggregation inference to match the Elasticsearch documentation:

- `moving_fn` results are no longer typed `| undefined`: the documentation shows the key always present, with `value: null` when the window cannot be computed.
- `moving_percentiles` now requires `window`, as documented. Queries without it infer `never` instead of a silent result.
