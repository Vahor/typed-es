import type {
	AppendSubAggs,
	ElasticsearchIndexes,
	SearchRequest,
	TypeOfField,
} from "../..";
import type { PrettyArray } from "../../types/helpers";
import type { TermBucket } from "../../types/term-bucket";
import type { TermError, TermErrorBound, TermKey } from "../../types/term-key";
import type { AggregationFieldResult } from "../helpers";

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
						TypeOfField<Field, E, Index>,
						"terms",
						Agg["terms"]
					> &
						TermError<Agg["terms"]> &
						AppendSubAggs<BaseQuery, E, Index, Agg>
				>;
			},
			Field
		>
	: never;
