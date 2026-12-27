import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { PrettyArray } from "../../types/helpers";
import type { TermError, TermErrorBound, TermKey } from "../../types/term-key";
import type { AggregationFieldResult, KeyedBucketBase } from "../helpers";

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
					KeyedBucketBase<TermKey<E, Index, Agg["terms"]>> &
						TermError<Agg["terms"]> &
						AppendSubAggs<BaseQuery, E, Index, Agg>
				>;
			},
			Field
		>
	: never;
