import type { MetricResult } from "../../types/metric-result";
/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-cumulative-cardinality-aggregation
 */
export type CumulativeCardinality<Agg> = Agg extends {
	cumulative_cardinality: { buckets_path: string };
}
	? MetricResult<Agg["cumulative_cardinality"], number>
	: never;
