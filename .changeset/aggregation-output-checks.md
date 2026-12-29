---
"@vahor/typed-es": patch
---

Reduce type instantiations when inferring aggregation results.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 44,162 | 43,953 | 209 |
| Library and tests | 763,844 | 761,571 | 2,273 |
