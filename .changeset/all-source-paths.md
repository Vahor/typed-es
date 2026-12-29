---
"@vahor/typed-es": patch
---

Reduce type instantiations when matching `_source` paths across all indexes.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 62,632 | 48,423 | 14,209 |
| Library and tests | 822,882 | 809,936 | 12,946 |
