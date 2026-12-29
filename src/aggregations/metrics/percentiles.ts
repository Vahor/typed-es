import type { ElasticsearchIndexes } from "../..";
import type { PercentileValues } from "../../types/percentile-values";
import type { AggregationFieldTypeResult } from "../helpers";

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
			{ values: PercentileValues<Percents, Keyed, Agg["percentiles"]> },
			Field
		>
	: never;
