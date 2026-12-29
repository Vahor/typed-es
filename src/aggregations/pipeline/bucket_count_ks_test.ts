import type { BucketsPath, Prettify } from "../../types/helpers";

type BucketCountKSTestAlternative = "greater" | "less" | "two_sided";

// NOTE: Elasticsearch serializes p-values as `"NaN"` for insufficient samples.
type BucketCountKSTestOutput<Alternatives> =
	Alternatives extends readonly BucketCountKSTestAlternative[]
		? Record<Alternatives[number], number | "NaN">
		: Record<BucketCountKSTestAlternative, number | "NaN">;

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-count-ks-test-aggregation
 */
export type BucketCountKSTest<Agg> = Agg extends {
	bucket_count_ks_test: {
		buckets_path: BucketsPath;
		alternative?: infer Alternatives;
	};
}
	? Prettify<BucketCountKSTestOutput<Alternatives>>
	: never;
