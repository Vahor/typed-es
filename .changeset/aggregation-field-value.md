---
"@vahor/typed-es": patch
---

Reuse the inferred field type when checking aggregation inputs.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 44,162 | 44,066 | 96 |
| Library and tests | 763,844 | 761,788 | 2,056 |
