---
"@vahor/typed-es": patch
---

Infer the scalar key of `terms`, `rare_terms` and `significant_terms` from the field, including arrays and literal unions. Account for missing values and per-bucket count errors. Preserve broad keys for scripts and dynamic fields.
