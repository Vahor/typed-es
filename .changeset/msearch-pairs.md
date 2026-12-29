---
"@vahor/typed-es": patch
---

Reduce type instantiations when inferring `msearch` responses.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 64,700 | 64,531 | 169 |
| Library and tests | 848,305 | 847,789 | 516 |
