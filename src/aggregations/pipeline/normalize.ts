import type { BucketsPath } from "../../types/helpers";

export type NormalizeMethod =
	| "rescale_0_1"
	| "rescale_0_100"
	| "percent_of_sum"
	| "mean"
	| "z-score"
	| "softmax";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-normalize-aggregation
 */
export type Normalize<Agg> = Agg extends {
	normalize: {
		buckets_path: BucketsPath;
		method: NormalizeMethod;
	};
}
	? {
			value: number | null;
			value_as_string?: string;
		}
	: never;
