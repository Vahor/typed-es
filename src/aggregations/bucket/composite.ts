import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { CompositeKey, CompositeSources } from "../../types/composite-key";
import type { PrettyArray } from "../../types/helpers";
import type { KeyedBucketBase } from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-composite-aggregation
 */
export type Composite<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	composite: { sources: infer Sources extends CompositeSources };
}
	? {
			after_key?: CompositeKey<E, Index, Sources>;
			buckets: PrettyArray<
				KeyedBucketBase<CompositeKey<E, Index, Sources>> &
					AppendSubAggs<BaseQuery, E, Index, Agg>
			>;
		}
	: never;
