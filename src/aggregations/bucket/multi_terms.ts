import type {
	AppendSubAggs,
	ElasticsearchIndexes,
	SearchRequest,
} from "../../";
import type { PrettyArray, SeparatedString } from "../../types/helpers";
import type { TermError, TermErrorBound, TermKey } from "../../types/term-key";
import type { AggregationFieldResult, KeyedBucketBase } from "../helpers";

type MultiTermKey<
	E extends ElasticsearchIndexes,
	Index extends string,
	Terms extends readonly object[],
> = {
	-readonly [K in keyof Terms]: Terms[K] extends { format: string }
		? string
		: TermKey<E, Index, Terms[K], "multi_terms">;
};

type KeyPart = string | number | boolean;

// NOTE: Only expand one enum at a time to avoid multiplying large unions.
type LabelPart<Value, All = Value> = Value extends KeyPart
	? [All] extends [Value]
		? Value
		: Value extends string
			? string
			: Value extends number
				? number
				: boolean
	: never;

type KeyLabel<
	Key extends readonly KeyPart[],
	Prefix extends string = "",
	Widen extends boolean = false,
> = Key extends readonly [
	infer Head extends KeyPart,
	...infer Tail extends KeyPart[],
]
	? Tail extends []
		? `${Prefix}${Widen extends true ? LabelPart<Head> : Head}`
		: KeyLabel<
				Tail,
				`${Prefix}${Widen extends true ? LabelPart<Head> : Head}|`,
				[LabelPart<Head>] extends [Head] ? Widen : true
			>
	: string;

type MultiTermBucket<Key extends readonly KeyPart[]> = KeyedBucketBase<Key> & {
	key_as_string: Key extends { 4: unknown }
		? SeparatedString<"|", Key["length"]>
		: KeyLabel<Key>;
};

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-multi-terms-aggregation
 */
export type MultiTerms<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	multi_terms: { terms: infer Terms extends readonly object[] };
}
	? Terms extends readonly {
			field?: infer Field extends string;
			script?: unknown;
		}[]
		? AggregationFieldResult<
				E,
				Index,
				Agg,
				{
					doc_count_error_upper_bound: TermErrorBound<Agg["multi_terms"]>;
					sum_other_doc_count: number;
					buckets: PrettyArray<
						MultiTermBucket<MultiTermKey<E, Index, Terms>> &
							TermError<Agg["multi_terms"]> &
							AppendSubAggs<BaseQuery, E, Index, Agg>
					>;
				},
				Field
			>
		: never
	: never;
