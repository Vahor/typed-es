import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { Prettify, PrettyArray } from "../../types/helpers";
import type { BucketBase, KeyedBucketBase } from "../helpers";

type OtherKey<Agg> = Agg extends { filters: { other_bucket: false } }
	? never
	: Agg extends { filters: { other_bucket_key: infer Key extends string } }
		? Key
		: Agg extends { filters: { other_bucket: boolean } }
			? "_other_"
			: never;

type NamedBuckets<Keys extends PropertyKey, Agg, Bucket> = Prettify<
	Record<Keys, Bucket> &
		(Agg extends { filters: { other_bucket: infer Other } }
			? boolean extends Other
				? Partial<Record<OtherKey<Agg>, Bucket>>
				: Record<OtherKey<Agg>, Bucket>
			: Record<OtherKey<Agg>, Bucket>)
>;

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-filters-aggregation
 */
export type Filters<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	filters: {
		keyed?: infer Keyed;
		filters: infer Filters;
	};
}
	? Filters extends readonly unknown[]
		? // Anonymous filters (array format)
			{
				buckets: PrettyArray<
					BucketBase & AppendSubAggs<BaseQuery, E, Index, Agg>
				>;
			}
		: Filters extends Record<infer Keys, unknown>
			? // Named filters (object format)
				Keyed extends false
				? {
						buckets: PrettyArray<
							KeyedBucketBase<Keys | OtherKey<Agg>> &
								AppendSubAggs<BaseQuery, E, Index, Agg>
						>;
					}
				: {
						buckets: NamedBuckets<
							Keys,
							Agg,
							Prettify<BucketBase & AppendSubAggs<BaseQuery, E, Index, Agg>>
						>;
					}
			: never
	: never;
