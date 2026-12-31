import type { ElasticsearchIndexes } from "../..";
import type {
	AggregationFieldResult,
	AggregationFieldTypeResult,
} from "../helpers";

type ExtractAggField<Agg> = Agg extends unknown
	? {
			[Fn in Extract<keyof Agg, AggFunction>]: Agg[Fn] extends {
				field: infer F;
			}
				? { fn: Fn; field: F }
				: Agg[Fn] extends { script: unknown }
					? { fn: Fn; field: undefined }
					: never;
		}[Extract<keyof Agg, AggFunction>]
	: never;

type AggFunctionsCount = "value_count" | "cardinality";
type AggFunctionsNumericField = "sum" | "avg";
type AggFunctionsNumericOrDateField = "max" | "min";

export type AggFunction =
	AggFunctionsCount | AggFunctionsNumericField | AggFunctionsNumericOrDateField;

type MetricValue<Fn extends AggFunction> = {
	value_as_string?: string;
	value: number | (Fn extends "avg" | "min" | "max" ? null : never);
};

type FunctionOutput<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
	Fn extends AggFunction,
	Field extends string,
	Result = MetricValue<Fn>,
> = Fn extends AggFunctionsNumericField
	? AggregationFieldTypeResult<E, Index, Agg, number, Result, Field>
	: AggregationFieldResult<E, Index, Agg, Result, Field>;

/**
 * Single-value metrics: `avg`, `sum`, `min`, `max`, `value_count` and
 * `cardinality`.
 *
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-avg-aggregation
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-sum-aggregation
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-min-aggregation
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-max-aggregation
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-valuecount-aggregation
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-cardinality-aggregation
 */
export type Function<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
	FieldAgg = ExtractAggField<Agg>,
> = FieldAgg extends {
	fn: infer Fn extends AggFunction;
	field: infer Field;
}
	? Field extends string
		? FunctionOutput<E, Index, Agg, Fn, Field>
		: MetricValue<Fn>
	: never;
