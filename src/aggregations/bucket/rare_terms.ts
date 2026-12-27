import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { PrettyArray } from "../../types/helpers";
import type { TermKey } from "../../types/term-key";
import type { AggregationFieldResult, KeyedBucketBase } from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-rare-terms-aggregation
 */
export type RareTerms<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	rare_terms: { field?: infer Field extends string; script?: unknown };
}
	? AggregationFieldResult<
			E,
			Index,
			Agg,
			{
				buckets: PrettyArray<
					KeyedBucketBase<TermKey<E, Index, Agg["rare_terms"]>> &
						AppendSubAggs<BaseQuery, E, Index, Agg>
				>;
			},
			Field
		>
	: never;
