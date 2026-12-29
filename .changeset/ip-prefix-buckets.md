---
"@vahor/typed-es": patch
---

Reuse the same bucket type for keyed and unkeyed `ip_prefix` results.

Measured with TypeScript 7.0.2 and `@elastic/elasticsearch` 8.19.2.

| Project | Before | After | Fewer |
| --- | ---: | ---: | ---: |
| Examples | 45,705 | 45,459 | 246 |
| Library and tests | 779,937 | 779,539 | 398 |
