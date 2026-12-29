---
"@vahor/typed-es": patch
---

Infer `bucket_count_ks_test` results directly from the requested alternatives.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 43,331 | 43,315 | 16 |
| Library and tests | 755,932 | 755,862 | 70 |
