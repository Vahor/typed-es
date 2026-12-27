import type {
	AppendSubAggs,
	ElasticsearchIndexes,
	SearchRequest,
	TypeOfField,
} from "../..";
import type { ArrayItem, PrettyArray } from "../../types/helpers";
import type { KeyedBucketBase } from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-frequent-item-sets-aggregation
 */
export type FrequentItemSets<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	frequent_item_sets: {
		fields: infer Fields extends readonly { field: string }[];
	};
}
	? {
			buckets: PrettyArray<
				KeyedBucketBase<{
					[K in Fields[number]["field"]]: ArrayItem<TypeOfField<K, E, Index>>[];
				}> & {
					support: number;
				} & AppendSubAggs<BaseQuery, E, Index, Agg>
			>;
		}
	: never;
