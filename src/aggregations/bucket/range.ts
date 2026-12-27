import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type {
	IsNever,
	KeyedArrayToObject,
	Prettify,
	ToDecimal,
	ToString,
} from "../../types/helpers";
import type { AggregationFieldTypeResult, KeyedBucketBase } from "../helpers";

type RangeSpec = {
	from?: number | null;
	to?: number | null;
};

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
	Ranges extends readonly RangeSpec[],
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
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			number,
			Ranges extends readonly RangeSpec[]
				? Keyed extends true
					? {
							buckets: KeyedArrayToObject<
								RangeOutput<BaseQuery, E, Index, Agg, Ranges>
							>;
						}
					: {
							// array default (keyed: false)
							buckets: RangeOutput<BaseQuery, E, Index, Agg, Ranges>;
						}
				: never,
			Field
		>
	: never;
