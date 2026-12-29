---
"@vahor/typed-es": patch
---

Reuse field list inference for `_source` and its include and exclude filters.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 43,331 | 43,266 | 65 |
| Library and tests | 755,932 | 755,374 | 558 |
