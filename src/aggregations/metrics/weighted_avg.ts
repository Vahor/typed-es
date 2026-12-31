import type { ElasticsearchIndexes } from "../..";
import type { AggregationTwoFieldTypeResult } from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-weight-avg-aggregation
 */
export type WeightedAvg<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	weighted_avg: {
		value: {
			field?: infer ValueField extends string;
			script?: unknown;
		};
		weight: {
			field?: infer WeightField extends string;
			script?: unknown;
		};
	};
}
	? AggregationTwoFieldTypeResult<
			E,
			Index,
			Agg,
			ValueField,
			number | Array<number>,
			WeightField,
			number,
			{
				value: number | null;
				value_as_string?: string;
			},
			// NOTE: `weight` rejects multi-valued fields (the search aborts),
			// so the array item is not unwrapped for the weight check.
			false
		>
	: never;
