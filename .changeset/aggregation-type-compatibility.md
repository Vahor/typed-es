---
"@vahor/typed-es": patch
---

Reduce type instantiations when checking aggregation field types.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 43,610 | 43,430 | 180 |
| Library and tests | 758,290 | 756,821 | 1,469 |
