import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { DateKey, Prettify, PrettyArray } from "../../types/helpers";
import type { HistogramFieldResult } from "../../types/histogram-field";
import type { KeyedBucketBase } from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-datehistogram-aggregation
 */
export type DateHistogram<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	date_histogram: {
		field?: infer Field extends string;
		script?: unknown;
		keyed?: infer Keyed;
	};
}
	? HistogramFieldResult<
			E,
			Index,
			Agg,
			string | Date,
			Keyed extends true
				? {
						buckets: Record<
							DateKey<Agg["date_histogram"]>,
							Prettify<
								KeyedBucketBase<number> & {
									key_as_string: DateKey<Agg["date_histogram"]>;
								} & AppendSubAggs<BaseQuery, E, Index, Agg>
							>
						>;
					}
				: // array default (keyed: false)
					{
						buckets: PrettyArray<
							KeyedBucketBase<number> & {
								key_as_string: DateKey<Agg["date_histogram"]>;
							} & AppendSubAggs<BaseQuery, E, Index, Agg>
						>;
					},
			Field
		>
	: never;
