---
"@vahor/typed-es": patch
---

Reduce type instantiations when matching wildcard field names.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 44,162 | 43,915 | 247 |
| Library and tests | 763,844 | 762,619 | 1,225 |
