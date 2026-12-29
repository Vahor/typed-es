---
"@vahor/typed-es": patch
---

Reduce type instantiations for field selection, filters and async search.

We checked the same examples and tests before and after the optimizations
using TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project           |  Before |   After | Reduction |
| ----------------- | ------: | ------: | --------: |
| Examples          |  87,761 |  64,741 |    26.23% |
| Library and tests | 887,333 | 809,954 |     8.72% |
