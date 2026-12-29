import type { estypes } from "@elastic/elasticsearch";
import type { BucketsPath } from "../../types/helpers";
import type { MetricResult } from "../../types/metric-result";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-movfn-aggregation
 */
export type MovingFunction<Agg> = Agg extends {
	moving_fn: {
		buckets_path: infer Path extends BucketsPath;
		window: number;
		script: string | estypes.Script;
	};
}
	?
			| MetricResult<Agg["moving_fn"]>
			// NOTE: The document count is present even in empty buckets.
			| (Path extends "_count" ? never : undefined)
	: never;
