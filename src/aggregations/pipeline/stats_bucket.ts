import type { Statistics } from "../../types/statistics";
/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-stats-bucket-aggregation
 */
export type StatsBucket<Agg> = Agg extends {
	stats_bucket: { buckets_path: string };
}
	? Statistics<Agg["stats_bucket"]>
	: never;
