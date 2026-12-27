import type { ElasticsearchIndexes, TypeOfField } from "../..";
import type {
	AggFunction,
	AggFunctionsNumericField,
	ExtractAggField,
	MetricValue,
} from "../../types/metric-function";
import type {
	AggregationFieldResult,
	AggregationFieldTypeResult,
} from "../helpers";

export type { AggFunction } from "../../types/metric-function";

type FunctionOutput<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
	Fn extends AggFunction,
	Field extends string,
	Result = MetricValue<Fn, TypeOfField<Field, E, Index>>,
> = Fn extends AggFunctionsNumericField
	? AggregationFieldTypeResult<E, Index, Agg, number, Result, Field>
	: AggregationFieldResult<E, Index, Agg, Result, Field>;

export type Function<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
	FieldAgg = ExtractAggField<Agg>,
> = FieldAgg extends {
	fn: infer Fn extends AggFunction;
	field: infer Field extends string;
}
	? FunctionOutput<E, Index, Agg, Fn, Field>
	: never;
