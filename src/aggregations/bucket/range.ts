import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type {
	IsNever,
	KeyedArrayToObject,
	PipelineBuckets,
	Prettify,
	ToDecimal,
	ToString,
} from "../../types/helpers";
import type { HistogramFieldResult } from "../../types/histogram-field";
import type { NumericRange, SortNumbers } from "../../types/sort-numbers";
import type { KeyedBucketBase } from "../helpers";

type RangeEndpoint<N> =
	IsNever<ToDecimal<N>> extends false
		? ToDecimal<N>
		: null extends N
			? "*"
			: ToString<N>;

type RangeKey<Agg, Key, From, To> = Key extends string
	? Key
	: Agg extends { range: { format: string } }
		? string
		: `${RangeEndpoint<From>}-${RangeEndpoint<To>}`;

type RangeOutput<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg extends Record<string, unknown>,
	Ranges extends readonly NumericRange[],
> = {
	-readonly [index in keyof Ranges]: Ranges[index] extends {
		from?: infer F;
		to?: infer T;
		key?: infer K;
	}
		? Prettify<
				KeyedBucketBase<RangeKey<Agg, K, F, T>> & {
					[K in "from" as F extends number ? K : never]: F;
				} & {
					[K in "to" as T extends number ? K : never]: T;
				} & (Agg extends { range: { format: string } }
						? {
								[P in "from_as_string" as F extends number ? P : never]: string;
							} & {
								[P in "to_as_string" as T extends number ? P : never]: string;
							}
						: {}) &
					AppendSubAggs<BaseQuery, E, Index, Agg>
			>
		: never;
};

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-range-aggregation
 */
export type Range<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	range: {
		field?: infer Field extends string;
		script?: unknown;
		keyed?: infer Keyed;
		ranges: infer Ranges;
	};
}
	? HistogramFieldResult<
			E,
			Index,
			Agg,
			number,
			Ranges extends readonly NumericRange[]
				? {
						buckets: PipelineBuckets<
							Agg,
							Keyed extends true
								? KeyedArrayToObject<
										RangeOutput<BaseQuery, E, Index, Agg, Ranges>
									>
								: SortNumbers<RangeOutput<BaseQuery, E, Index, Agg, Ranges>>
						>;
					}
				: never,
			Field
		>
	: never;
