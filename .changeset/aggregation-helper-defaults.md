---
"@vahor/typed-es": patch
---

Remove unused defaults from aggregation field and precision checks.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 43,610 | 43,544 | 66 |
| Library and tests | 758,290 | 758,224 | 66 |
