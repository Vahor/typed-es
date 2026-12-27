import type { BucketsPath } from "../../types/helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-bucket-script-aggregation
 */
export type BucketScript<Agg> = Agg extends {
	bucket_script: {
		buckets_path: BucketsPath;
		script: unknown;
	};
}
	?
			| {
					value: number | null;
					value_as_string?: string;
			  }
			| undefined
	: never;
