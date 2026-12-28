import type { BucketsPath } from "../../types/helpers";
import type { MetricResult } from "../../types/metric-result";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-bucket-script-aggregation
 */
export type BucketScript<Agg> = Agg extends {
	bucket_script: {
		buckets_path: BucketsPath;
		script: unknown;
	};
}
	? MetricResult<Agg["bucket_script"]> | undefined
	: never;
