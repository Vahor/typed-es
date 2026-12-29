import type { BucketsPath } from "../../types/helpers";

type BucketCountKSTestAlternative = "greater" | "less" | "two_sided";

/**
 * Elasticsearch serializes p-values as `"NaN"` for insufficient samples.
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-count-ks-test-aggregation
 */
export type BucketCountKSTest<Agg> = Agg extends {
	bucket_count_ks_test: {
		buckets_path: BucketsPath;
		alternative?: infer Alternatives;
	};
}
	? Alternatives extends readonly BucketCountKSTestAlternative[]
		? { [K in Alternatives[number]]: number | "NaN" }
		: { [K in BucketCountKSTestAlternative]: number | "NaN" }
	: never;
