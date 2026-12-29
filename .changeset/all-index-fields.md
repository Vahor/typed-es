---
"@vahor/typed-es": patch
---

Reduce type instantiations when listing fields across all indexes.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 64,422 | 63,840 | 582 |
| Library and tests | 846,576 | 825,788 | 20,788 |
