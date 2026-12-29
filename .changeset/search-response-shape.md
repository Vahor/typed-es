---
"@vahor/typed-es": patch
---

Reduce type instantiations when inferring search responses.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 64,422 | 64,326 | 96 |
| Library and tests | 846,576 | 843,650 | 2,926 |
