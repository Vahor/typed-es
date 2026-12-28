import type { MetricResult } from "../../types/metric-result";
/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-avg-bucket-aggregation
 */
export type AvgBucket<Agg> = Agg extends {
	avg_bucket: { buckets_path: string };
}
	? MetricResult<Agg["avg_bucket"]>
	: never;
