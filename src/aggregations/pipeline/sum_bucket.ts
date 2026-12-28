import type { MetricResult } from "../../types/metric-result";
/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-sum-bucket-aggregation
 */
export type SumBucket<Agg> = Agg extends {
	sum_bucket: { buckets_path: string };
}
	? MetricResult<Agg["sum_bucket"]>
	: never;
