---
"@vahor/typed-es": patch
---

Reduce type instantiations when resolving index names and nested fields.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 63,580 | 62,781 | 799 |
| Library and tests | 823,462 | 817,825 | 5,637 |
