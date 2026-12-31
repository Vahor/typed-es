import type { ElasticsearchIndexes } from "../../lib";
import type { Percentiles } from "../metrics/percentiles";

/**
 * `moving_percentiles` inherits the output format of the referenced
 * `percentiles` aggregation.
 *
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-moving-percentiles-aggregation
 */
export type MovingPercentiles<
	SiblingAggregations,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	moving_percentiles: { buckets_path: infer BucketPath; window: number };
}
	? BucketPath extends keyof SiblingAggregations
		? Percentiles<E, Index, SiblingAggregations[BucketPath]> | undefined
		: never
	: never;
