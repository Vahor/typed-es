import type { Prettify } from "../../types/helpers";

export type OtherBucketKey<Agg> = Agg extends {
	filters: { other_bucket: false };
}
	? never
	: Agg extends { filters: { other_bucket_key: infer Key extends string } }
		? Key
		: Agg extends { filters: { other_bucket: boolean } }
			? "_other_"
			: never;

export type NamedBuckets<Keys extends PropertyKey, Agg, Bucket> = Prettify<
	Record<Keys, Bucket> &
		(Agg extends { filters: { other_bucket: infer Other } }
			? boolean extends Other
				? Partial<Record<OtherBucketKey<Agg>, Bucket>>
				: Record<OtherBucketKey<Agg>, Bucket>
			: Record<OtherBucketKey<Agg>, Bucket>)
>;
