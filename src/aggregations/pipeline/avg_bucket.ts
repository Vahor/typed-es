/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-avg-bucket-aggregation
 */
export type AvgBucket<Agg> = Agg extends {
	avg_bucket: { buckets_path: string };
}
	? {
			value: number | null;
			value_as_string?: string;
		}
	: never;
