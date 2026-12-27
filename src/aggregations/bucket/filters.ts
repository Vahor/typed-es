import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { PipelineBuckets, Prettify } from "../../types/helpers";
import type { BucketBase } from "../helpers";

type OtherKey<Agg> = Agg extends { filters: { other_bucket: false } }
	? never
	: Agg extends { filters: { other_bucket_key: infer Key extends string } }
		? Key
		: Agg extends { filters: { other_bucket: boolean } }
			? "_other_"
			: never;

type AppendOther<Agg, Buckets extends unknown[], Other> = [
	OtherKey<Agg>,
] extends [never]
	? Buckets
	: Agg extends { filters: { other_bucket: infer Enabled } }
		? boolean extends Enabled
			? Buckets | [...Buckets, Other]
			: [...Buckets, Other]
		: [...Buckets, Other];

type NamedBuckets<Keys extends PropertyKey, Agg, Bucket> = Prettify<
	Record<Keys, Bucket> &
		(Agg extends { filters: { other_bucket: infer Other } }
			? boolean extends Other
				? Partial<Record<OtherKey<Agg>, Bucket>>
				: Record<OtherKey<Agg>, Bucket>
			: Record<OtherKey<Agg>, Bucket>)
>;

type FilterBuckets<Agg, Filters, Keyed, Bucket> =
	Filters extends readonly unknown[]
		? AppendOther<Agg, { -readonly [K in keyof Filters]: Bucket }, Bucket>
		: Filters extends Record<infer Keys, unknown>
			? Keyed extends false
				? Array<Prettify<{ key: Keys | OtherKey<Agg> } & Bucket>>
				: NamedBuckets<Keys, Agg, Bucket>
			: never;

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
	? {
			buckets: PipelineBuckets<
				Agg,
				FilterBuckets<
					Agg,
					Filters,
					Keyed,
					Prettify<BucketBase & AppendSubAggs<BaseQuery, E, Index, Agg>>
				>
			>;
		}
	: never;
