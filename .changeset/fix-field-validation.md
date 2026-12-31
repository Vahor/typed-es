---
"@vahor/typed-es": patch
---

Fix field validation to match the Elasticsearch documentation:

- `rate` no longer requires `unit`: it defaults to the parent `date_histogram` interval, and queries without it now infer a result instead of `never`.
- `weighted_avg` rejects multi-valued `weight` fields (Elasticsearch aborts the search), while multi-valued `value` fields remain supported.
- `cartesian_bounds`, `geo_bounds`, `geo_centroid`, `geohash_grid`, `geohex_grid` and `geotile_grid` now reject non-spatial fields (for example numeric fields) with a type diagnostic, like `cartesian_centroid` already did.
