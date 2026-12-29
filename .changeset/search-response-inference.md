---
"@vahor/typed-es": patch
---

Skip unrequested fields and aggregations when inferring search responses.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 62,632 | 60,820 | 1,812 |
| Library and tests | 822,882 | 794,094 | 28,788 |
