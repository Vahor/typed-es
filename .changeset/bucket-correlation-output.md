---
"@vahor/typed-es": patch
---

Simplify the inferred `bucket_correlation` result type.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 43,610 | 43,608 | 2 |
| Library and tests | 758,290 | 758,254 | 36 |
