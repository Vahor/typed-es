---
"@vahor/typed-es": patch
---

Skip field variant lookups when inferring `_source`.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 63,580 | 63,520 | 60 |
| Library and tests | 823,462 | 822,910 | 552 |
