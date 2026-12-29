---
"@vahor/typed-es": patch
---

Reduce type instantiations when reading index names from arrays.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 62,765 | 62,627 | 138 |
| Library and tests | 819,438 | 819,169 | 269 |
