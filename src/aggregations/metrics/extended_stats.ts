import type { ElasticsearchIndexes } from "../..";
import type { ExtendedStatistics } from "../../types/statistics";
import type { AggregationFieldTypeResult } from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-extendedstats-aggregation
 */
export type ExtendedStats<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	extended_stats: {
		field?: infer Field extends string;
		script?: unknown;
	};
}
	? AggregationFieldTypeResult<E, Index, Agg, number, ExtendedStatistics, Field>
	: never;
