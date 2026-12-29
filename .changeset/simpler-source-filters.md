---
"@vahor/typed-es": patch
---

Reduce type instantiations when checking `_source` filters.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 62,632 | 61,668 | 964 |
| Library and tests | 822,882 | 821,597 | 1,285 |
