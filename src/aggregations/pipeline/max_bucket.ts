import type { Prettify } from "../../types/helpers";
import type { MetricResult } from "../../types/metric-result";

export type MaxBucketFunction = "max_bucket";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-max-bucket-aggregation
 */
export type MaxBucket<Agg, Key extends string = string> = Agg extends {
	max_bucket: { buckets_path: string };
}
	? Prettify<MetricResult<Agg["max_bucket"]> & { keys: Key[] }>
	: never;
