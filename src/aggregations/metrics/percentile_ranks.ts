import type { ElasticsearchIndexes } from "../..";
import type { AggregationFieldTypeResult } from "../helpers";
import type { PercentileValues } from "../percentile-values";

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
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			number,
			{ values: PercentileValues<Percents, Keyed> },
			Field
		>
	: never;
