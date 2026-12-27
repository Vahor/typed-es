import type { ExtendedStatistics } from "../../types/statistics";
/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-extended-stats-bucket-aggregation
 */
export type ExtendedStatsBucket<Agg> = Agg extends {
	extended_stats_bucket: { buckets_path: string };
}
	? ExtendedStatistics
	: never;
