---
"@vahor/typed-es": patch
---

Remove `PipelineAggregations.BucketSelector`. Replace direct uses with `never`.
Existing `bucket_selector` queries still filter their parent buckets.
