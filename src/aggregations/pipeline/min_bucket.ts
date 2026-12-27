/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-min-bucket-aggregation
 */
export type MinBucket<Agg, Key extends string = string> = Agg extends {
	min_bucket: { buckets_path: string };
}
	? {
			value: number | null;
			value_as_string?: string;
			keys: Key[];
		}
	: never;
