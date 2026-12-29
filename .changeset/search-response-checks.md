---
"@vahor/typed-es": patch
---

Simplify how TypeScript infers search and multi-search responses.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 43,610 | 43,579 | 31 |
| Library and tests | 758,290 | 757,503 | 787 |
