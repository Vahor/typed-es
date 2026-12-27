import type { BucketsPath } from "../../types/helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-movfn-aggregation
 */
export type MovingFunction<Agg> = Agg extends {
	moving_fn: {
		buckets_path: BucketsPath;
		window: number;
		script: string;
	};
}
	?
			| undefined
			| {
					value: number | null;
					value_as_string?: string;
			  }
	: never;
