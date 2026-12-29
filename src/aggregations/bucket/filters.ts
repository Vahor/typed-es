import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type {
	ComesBefore,
	FilterName,
	PipelineBuckets,
	Prettify,
} from "../../types/helpers";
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

// NOTE: Infer an overload per key. The order is irrelevant for counting.
type KeyGetterConsumer<Key> = Key extends unknown
	? (get: () => Key) => void
	: never;

type LastKey<Keys> =
	KeyGetterConsumer<Keys> extends (get: infer Get extends () => unknown) => void
		? ReturnType<Get>
		: never;

// NOTE: Stop before comparing every pair of names in a large filter set.
type SmallKeySet<Keys, Seen extends unknown[] = []> = [Keys] extends [never]
	? true
	: Seen["length"] extends 16
		? false
		: SmallKeySet<Exclude<Keys, LastKey<Keys>>, [...Seen, unknown]>;

type FirstKey<
	Keys extends string,
	Key extends string = Keys,
> = Key extends unknown
	? true extends ComesBefore<Exclude<Keys, Key>, Key>
		? never
		: Key
	: never;

type KeyedBucket<Key, Bucket> = Prettify<{ key: Key } & Bucket>;

// NOTE: Elasticsearch sorts named filters by key before appending the other bucket.
type OrderedBuckets<
	Keys extends string,
	Agg,
	Bucket,
	Result extends unknown[] = [],
	First extends string = FirstKey<Keys>,
> = [Keys] extends [never]
	? AppendOther<Agg, Result, KeyedBucket<OtherKey<Agg>, Bucket>>
	: {} extends Record<Keys, unknown>
		? KeyedBucket<Keys | OtherKey<Agg>, Bucket>[]
		: [First] extends [never]
			? [...Result, ...KeyedBucket<Keys | OtherKey<Agg>, Bucket>[]]
			: OrderedBuckets<
					Exclude<Keys, First>,
					Agg,
					Bucket,
					[...Result, KeyedBucket<First, Bucket>]
				>;

type FilterBuckets<Agg, Filters, Keyed, Bucket> =
	Filters extends readonly unknown[]
		? AppendOther<Agg, { -readonly [K in keyof Filters]: Bucket }, Bucket>
		: Filters extends Record<infer Keys, unknown>
			? Keyed extends false
				? SmallKeySet<Keys> extends true
					? OrderedBuckets<FilterName<Keys>, Agg, Bucket>
					: KeyedBucket<FilterName<Keys> | OtherKey<Agg>, Bucket>[]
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
