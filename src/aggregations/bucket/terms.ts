import type {
	AppendSubAggs,
	ElasticsearchIndexes,
	SearchRequest,
	TypeOfField,
} from "../..";
import type { PrettyArray } from "../../types/helpers";
import type { TermError, TermErrorBound, TermKey } from "../../types/term-key";
import type { AggregationFieldResult, KeyedBucketBase } from "../helpers";

type BooleanBucket<Key> = Key extends 1
	? KeyedBucketBase<1> & { key_as_string: "true" }
	: KeyedBucketBase<0> & { key_as_string: "false" };

type TermBucket<Key, Value> = [NonNullable<Value>] extends [
	boolean | readonly boolean[],
]
	? [Key] extends [0 | 1]
		? BooleanBucket<Key>
		: NumericOrTextBucket<Key>
	: NumericOrTextBucket<Key>;

type NumericOrTextBucket<Key> = KeyedBucketBase<Key> &
	([Extract<Key, number>] extends [never] ? {} : { key_as_string?: string });

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-terms-aggregation
 */
export type Terms<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	terms: { field?: infer Field extends string; script?: unknown };
}
	? AggregationFieldResult<
			E,
			Index,
			Agg,
			{
				doc_count_error_upper_bound: TermErrorBound<Agg["terms"]>;
				sum_other_doc_count: number;
				buckets: PrettyArray<
					TermBucket<
						TermKey<E, Index, Agg["terms"]>,
						TypeOfField<Field, E, Index>
					> &
						TermError<Agg["terms"]> &
						AppendSubAggs<BaseQuery, E, Index, Agg>
				>;
			},
			Field
		>
	: never;
