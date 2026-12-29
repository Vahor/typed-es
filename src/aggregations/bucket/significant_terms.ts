import type {
	AppendSubAggs,
	ElasticsearchIndexes,
	SearchRequest,
	TypeOfField,
} from "../../";
import type { Prettify, PrettyArray } from "../../types/helpers";
import type { TermBucket } from "../../types/term-bucket";
import type { TermKey } from "../../types/term-key";
import type { AggregationFieldTypeResult, BucketBase } from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-significantterms-aggregation
 */
export type SignificantTerms<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends { significant_terms: { field: infer Field extends string } }
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			string | number | boolean | Date,
			Prettify<
				BucketBase & {
					bg_count: number;
					buckets: PrettyArray<
						TermBucket<
							TermKey<E, Index, Agg["significant_terms"]>,
							TypeOfField<Field, E, Index>,
							"significant_terms",
							Agg["significant_terms"]
						> & {
							score: number;
							bg_count: number;
						} & AppendSubAggs<BaseQuery, E, Index, Agg>
					>;
				}
			>,
			Field
		>
	: never;
