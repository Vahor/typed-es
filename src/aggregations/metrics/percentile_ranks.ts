import type { ElasticsearchIndexes } from "../..";
import type { HistogramFieldResult } from "../../types/histogram-field";
import type { PercentileValues } from "../../types/percentile-values";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-percentile-rank-aggregation
 */
export type PercentileRanks<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	percentile_ranks: {
		field?: infer Field extends string;
		script?: unknown;
		values: infer Percents extends readonly number[];
		keyed?: infer Keyed;
	};
}
	? HistogramFieldResult<
			E,
			Index,
			Agg,
			number,
			{ values: PercentileValues<Percents, Keyed> },
			Field
		>
	: never;
