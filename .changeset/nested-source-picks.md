---
"@vahor/typed-es": patch
---

Reduce type instantiations when selecting nested `_source` fields.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 64,700 | 64,632 | 68 |
| Library and tests | 848,305 | 847,142 | 1,163 |
