import type { ElasticsearchIndexes } from "../..";
import type { AggregationFieldTypeResult } from "../helpers";
import type { PercentileValues } from "../percentile-values";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-percentile-aggregation
 */
export type Percentiles<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	percentiles: {
		field?: infer Field extends string;
		script?: unknown;
		percents?: infer Percents;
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
