---
"@vahor/typed-es": patch
---

Reduce type instantiations for `fields` inside arrays of objects.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 45,705 | 44,417 | 1,288 |
| Library and tests | 779,937 | 777,365 | 2,572 |
