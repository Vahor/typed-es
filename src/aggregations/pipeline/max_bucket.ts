export type MaxBucketFunction = "max_bucket";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-max-bucket-aggregation
 */
export type MaxBucket<Agg, Key extends string = string> = Agg extends {
	max_bucket: { buckets_path: string };
}
	? {
			value: number | null;
			value_as_string?: string;
			keys: Key[];
		}
	: never;
