import type {
	AppendSubAggs,
	ElasticsearchIndexes,
	SearchRequest,
} from "../../";
import type { PrettyArray, SeparatedString } from "../../types/helpers";
import type { TermError, TermErrorBound, TermKey } from "../../types/term-key";
import type { AggregationFieldResult, KeyedBucketBase } from "../helpers";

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
						KeyedBucketBase<{
							-readonly [K in keyof Terms]: TermKey<
								E,
								Index,
								Terms[K],
								"multi_terms"
							>;
						}> &
							TermError<Agg["multi_terms"]> & {
								key_as_string: SeparatedString<"|", Terms["length"]>;
							} & AppendSubAggs<BaseQuery, E, Index, Agg>
					>;
				},
				Field
			>
		: never
	: never;
