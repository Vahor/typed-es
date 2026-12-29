import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { Prettify } from "../../types/helpers";
import type { HistogramFieldResult } from "../../types/histogram-field";
import type { KeyedBucketBase } from "../helpers";

type HistogramAggOutput<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg extends Record<string, unknown>,
> = Prettify<
	KeyedBucketBase<number> &
		(Agg extends { histogram: { format: string } }
			? { key_as_string: string }
			: {}) &
		AppendSubAggs<BaseQuery, E, Index, Agg>
>;

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-histogram-aggregation
 */
export type Histogram<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	histogram: {
		field?: infer Field extends string;
		script?: unknown;
		interval: number;
		keyed?: infer Keyed;
	};
}
	? HistogramFieldResult<
			E,
			Index,
			Agg,
			number,
			Keyed extends true
				? {
						buckets: Record<
							Agg extends { histogram: { format: string } }
								? string
								: `${number}`,
							HistogramAggOutput<BaseQuery, E, Index, Agg>
						>;
					}
				: {
						// array default (keyed: false)
						buckets: Array<HistogramAggOutput<BaseQuery, E, Index, Agg>>;
					},
			Field
		>
	: never;
