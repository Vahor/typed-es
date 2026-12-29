---
"@vahor/typed-es": patch
---

Fix `range` keys when a bound can be an integer or a decimal.
For example, `to: 10 | 12.5` now gives `"*-10.0" | "*-12.5"`.
