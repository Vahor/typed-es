---
"@vahor/typed-es": patch
---

Simplify how TypeScript infers `fields` and `docvalue_fields` results.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 45,705 | 45,696 | 9 |
| Library and tests | 779,937 | 766,995 | 12,942 |
