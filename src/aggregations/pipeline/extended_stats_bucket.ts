import type { ExtendedStatsResult } from "../../types/statistics";
/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-extended-stats-bucket-aggregation
 */
export type ExtendedStatsBucket<Agg> = Agg extends {
	extended_stats_bucket: {
		buckets_path: string;
		sigma?: infer Sigma extends number;
	};
}
	? ExtendedStatsResult<Agg, Sigma, Agg["extended_stats_bucket"]>
	: never;
