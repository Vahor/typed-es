import type { ElasticsearchIndexes, SearchRequest } from "../..";
import type { Prettify, PrettyArray } from "../../types/helpers";
import type {
	AggregationFieldTypeResult,
	BucketBase,
	KeyedBucketBase,
} from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-significanttext-aggregation
 */
export type SignificantText<
	_BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends { significant_text: { field: infer Field extends string } }
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			string,
			Prettify<
				BucketBase & {
					// NOTE: `significant_text` does not support child aggregations.
					buckets: PrettyArray<
						KeyedBucketBase<string> & {
							score: number;
							bg_count: number;
						}
					>;
				}
			>,
			Field
		>
	: never;
