import type { ElasticsearchIndexes, ExtractAggs } from "../../lib";
import type { Percentiles } from "../metrics/percentiles";

type PercentileOutput<
	Siblings,
	Path,
	E extends ElasticsearchIndexes,
	Index extends string,
> = Path extends keyof Siblings
	? Percentiles<E, Index, Siblings[Path]> | undefined
	: Path extends `${infer Name}>${infer Rest}`
		? Name extends keyof Siblings
			? PercentileOutput<ExtractAggs<Siblings[Name]>, Rest, E, Index>
			: never
		: never;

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
	moving_percentiles: { buckets_path: infer BucketPath };
}
	? PercentileOutput<SiblingAggregations, BucketPath, E, Index>
	: never;
