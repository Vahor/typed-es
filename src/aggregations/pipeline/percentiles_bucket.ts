import type { PercentileValues } from "../../types/percentile-values";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-percentiles-bucket-aggregation
 */
export type PercentilesBucket<Agg> = Agg extends {
	percentiles_bucket: {
		buckets_path: string;
		percents?: infer Percents;
		keyed?: infer Keyed;
	};
}
	? {
			values: PercentileValues<
				Percents,
				Keyed,
				Agg["percentiles_bucket"],
				"requested"
			>;
		}
	: never;
