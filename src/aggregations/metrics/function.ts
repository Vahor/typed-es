import type { ElasticsearchIndexes, TypeOfField } from "../..";
import type { HistogramFieldResult } from "../../types/histogram-field";
import type { MetricResult } from "../../types/metric-result";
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

type MetricValue<Fn extends AggFunction, Agg> = Fn extends AggFunctionsCount
	? { value: number }
	: Agg extends Record<Fn, infer Options>
		? MetricResult<Options, Fn extends "sum" ? number : number | null>
		: never;

type FunctionOutput<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
	Fn extends AggFunction,
	Field extends string,
	Result = MetricValue<Fn, Agg>,
	Fallback = Fn extends AggFunctionsNumericField
		? AggregationFieldTypeResult<E, Index, Agg, number, Result, Field>
		: AggregationFieldResult<E, Index, Agg, Result, Field>,
> = Agg extends { cardinality: unknown } | Record<Fn, { missing: unknown }>
	? Fallback
	: HistogramFieldResult<
			E,
			Index,
			Agg,
			number,
			Result,
			Field,
			NonNullable<TypeOfField<Field, E, Index>>,
			Fallback
		>;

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
		: MetricValue<Fn, Agg>
	: never;
