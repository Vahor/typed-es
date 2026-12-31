---
"@vahor/typed-es": patch
---

`stored_fields` can no longer be reassigned after `typedEs()`, keeping the inferred `_source` in sync with the request.
