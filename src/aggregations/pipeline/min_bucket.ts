import type { Prettify } from "../../types/helpers";
import type { MetricResult } from "../../types/metric-result";
/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-min-bucket-aggregation
 */
export type MinBucket<Agg, Key extends string = string> = Agg extends {
	min_bucket: { buckets_path: string };
}
	? Prettify<MetricResult<Agg["min_bucket"]> & { keys: Key[] }>
	: never;
