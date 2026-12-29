import type {
	AppendSubAggs,
	ElasticsearchIndexes,
	SearchRequest,
	TypeOfField,
} from "../..";
import type { PrettyArray } from "../../types/helpers";
import type { TermBucket } from "../../types/term-bucket";
import type { TermKey } from "../../types/term-key";
import type { AggregationFieldResult } from "../helpers";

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
					TermBucket<
						TermKey<E, Index, Agg["rare_terms"]>,
						TypeOfField<Field, E, Index>,
						"rare_terms",
						Agg["rare_terms"]
					> &
						AppendSubAggs<BaseQuery, E, Index, Agg>
				>;
			},
			Field
		>
	: never;
