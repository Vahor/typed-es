import type { AggregationFieldTypeResult } from "../aggregations/helpers";
import type { ElasticsearchIndexes, TypeOfField } from "../lib";
import type { ArrayItem, AtLeastOneOf } from "./helpers";

type Bound = "gt" | "gte" | "lt" | "lte";
type RangeValue<T> = AtLeastOneOf<Record<Bound, T>, Bound>;

// NOTE: Pre-aggregated histograms provide counts only.
type HistogramValue<Agg> = Agg extends
	| { date_histogram: unknown }
	| { histogram: { missing: unknown } }
	| { aggs: unknown }
	| { aggregations: unknown }
	? never
	: { values: readonly number[]; counts: readonly number[] };

type ObjectField<Agg, Expected> =
	| HistogramValue<Agg>
	| (Agg extends { range: unknown } ? never : RangeValue<Expected>);

export type HistogramFieldResult<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
	Expected,
	Result,
	Field extends string,
	Value = NonNullable<ArrayItem<TypeOfField<Field, E, Index>>>,
	Fallback = AggregationFieldTypeResult<E, Index, Agg, Expected, Result, Field>,
> = [Value] extends [never]
	? Fallback
	: [Value] extends [ObjectField<Agg, Expected>]
		? Result
		: Fallback;
