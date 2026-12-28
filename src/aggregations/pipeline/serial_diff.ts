import type { BucketsPath } from "../../types/helpers";
import type { MetricResult } from "../../types/metric-result";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-serialdiff-aggregation
 */
export type SerialDiff<Agg> = Agg extends {
	serial_diff: { buckets_path: BucketsPath };
}
	? MetricResult<Agg["serial_diff"]> | undefined
	: never;
