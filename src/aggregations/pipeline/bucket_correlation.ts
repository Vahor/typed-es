/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-correlation-aggregation
 */
export type BucketCorrelation<Agg> = Agg extends {
	bucket_correlation: unknown;
}
	? {
			value: number | null;
			value_as_string?: string;
		}
	: never;
