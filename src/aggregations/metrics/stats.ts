import type { ElasticsearchIndexes } from "../..";
import type { Statistics } from "../../types/statistics";
import type { AggregationFieldTypeResult } from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-stats-aggregation
 */
export type Stats<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	stats: {
		field?: infer Field extends string;
		script?: unknown;
	};
}
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			number,
			Statistics<Agg["stats"]>,
			Field
		>
	: never;
