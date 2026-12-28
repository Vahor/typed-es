import type { ElasticsearchIndexes } from "../..";
import type { MetricResult } from "../../types/metric-result";
import type { AggregationFieldTypeResult } from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-median-absolute-deviation-aggregation
 */
export type MedianAbsoluteDeviation<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	median_absolute_deviation: {
		field?: infer Field extends string;
		script?: unknown;
	};
}
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			number,
			MetricResult<Agg["median_absolute_deviation"]>,
			Field
		>
	: never;
