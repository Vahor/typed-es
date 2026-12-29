import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { HistogramBuckets, Prettify } from "../../types/helpers";
import type { AggregationFieldTypeResult, KeyedBucketBase } from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-variablewidthhistogram-aggregation
 */
export type VariableWidthHistogram<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	variable_width_histogram: {
		field?: infer Field extends string;
		script?: unknown;
		buckets?: number;
	};
}
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			number,
			{
				buckets: HistogramBuckets<
					Prettify<
						KeyedBucketBase<number> & {
							min: number;
							max: number;
						} & (Agg["variable_width_histogram"] extends { format: string }
								? {
										min_as_string: string;
										key_as_string: string;
										max_as_string: string;
									}
								: {}) &
							AppendSubAggs<BaseQuery, E, Index, Agg>
					>,
					Agg["variable_width_histogram"]["buckets"]
				>;
			},
			Field
		>
	: never;
