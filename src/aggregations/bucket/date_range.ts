import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type {
	KeyedArrayToObject,
	PipelineBuckets,
	Prettify,
} from "../../types/helpers";
import type { SortByBounds, SortNumbers } from "../../types/sort-numbers";
import type { AggregationFieldTypeResult, KeyedBucketBase } from "../helpers";

type DateBound = string | number | Date;

type RangeSpec = {
	from?: DateBound | undefined;
	to?: DateBound | undefined;
};

type EpochFormat = "epoch_millis" | "epoch_second";

type Integer<N> = N extends number | string
	? `${N}` extends `${bigint}`
		? `${N}` extends `${infer Value extends number}`
			? Value
			: number
		: number
	: number;

type Milliseconds<Format, N extends number> = Format extends "epoch_millis"
	? N
	: Format extends "epoch_second"
		? N extends 0
			? 0
			: `${N}000` extends `${infer Value extends number}`
				? Value
				: number
		: number;

type CalendarFormat = "yyyy-MM-dd" | "strict_date";
type DateOrder<S, Format = CalendarFormat> = Format extends CalendarFormat
	? S extends `${infer Y}-${infer M}-${infer D}`
		? Integer<`${Y}${M}${D}`>
		: number
	: number;

type DateBounds<
	Ranges extends readonly RangeSpec[],
	Agg,
	Format = Agg extends { date_range: { format: infer F } } ? F : CalendarFormat,
> = {
	[K in keyof Ranges]: {
		from: Ranges[K] extends { from: infer F } ? DateOrder<F, Format> : null;
		to: Ranges[K] extends { to: infer T } ? DateOrder<T, Format> : null;
	};
};

type Formatted<Format, N> = Format extends EpochFormat
	? `${Integer<N>}`
	: Format extends CalendarFormat
		? number extends DateOrder<N>
			? string
			: N & string
		: string;
type FormatToKey<Format, N> = undefined extends N ? "*" : Formatted<Format, N>;

type RangeOutput<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg extends Record<string, unknown>,
	Ranges extends readonly RangeSpec[],
	Format = Agg extends { date_range: { format: infer F } } ? F : unknown,
> = {
	-readonly [index in keyof Ranges]: Ranges[index] extends {
		from?: infer F;
		to?: infer T;
		key?: infer CustomKey;
	}
		? Prettify<
				KeyedBucketBase<
					undefined extends CustomKey
						? `${FormatToKey<Format, F>}-${FormatToKey<Format, T>}`
						: CustomKey
				> & {
					[K in "from" | "from_as_string" as F extends DateBound
						? K
						: never]: K extends "from_as_string"
						? Formatted<Format, F>
						: Milliseconds<Format, Integer<F>>;
				} & {
					[K in "to" | "to_as_string" as T extends DateBound
						? K
						: never]: K extends "to_as_string"
						? Formatted<Format, T>
						: Milliseconds<Format, Integer<T>>;
				}
			> &
				AppendSubAggs<BaseQuery, E, Index, Agg>
		: never;
};

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-daterange-aggregation
 */
export type DateRange<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	date_range: {
		field?: infer Field extends string;
		script?: unknown;
		keyed?: infer Keyed;
		ranges: infer Ranges;
	};
}
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			string | Date,
			Ranges extends readonly RangeSpec[]
				? {
						buckets: PipelineBuckets<
							Agg,
							Keyed extends true
								? KeyedArrayToObject<
										RangeOutput<BaseQuery, E, Index, Agg, Ranges>
									>
								: Agg extends { date_range: { format: EpochFormat } }
									? SortNumbers<RangeOutput<BaseQuery, E, Index, Agg, Ranges>>
									: SortByBounds<
											RangeOutput<BaseQuery, E, Index, Agg, Ranges>,
											DateBounds<Ranges, Agg>
										>
						>;
					}
				: never,
			Field
		>
	: never;
