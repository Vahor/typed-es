import type {
	ElasticsearchIndexes,
	InvalidFieldTypeInAggregation,
	TypeOfField,
} from "../..";
import type { MetricResult } from "../../types/metric-result";
import type { AggregationTwoFieldTypeResult } from "../helpers";

// NOTE: The shared field check unwraps arrays, but Elasticsearch aborts
// when a document supplies more than one weight.
type WeightedAvgResult<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg extends { weighted_avg: unknown },
	Field extends string,
	Weight = TypeOfField<Field, E, Index>,
> =
	NonNullable<Weight> extends readonly [unknown, unknown, ...unknown[]]
		? InvalidFieldTypeInAggregation<Field, Index, Agg, Weight, number>
		: MetricResult<Agg["weighted_avg"]>;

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
			WeightedAvgResult<E, Index, Agg, WeightField>
		>
	: never;
