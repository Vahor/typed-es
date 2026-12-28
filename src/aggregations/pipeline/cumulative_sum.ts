import type { MetricResult } from "../../types/metric-result";
/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-cumulative-sum-aggregation
 */
export type CumulativeSum<Agg> = Agg extends {
	cumulative_sum: { buckets_path: string };
}
	? MetricResult<Agg["cumulative_sum"]>
	: never;
