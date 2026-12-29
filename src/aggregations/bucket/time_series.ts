import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { Prettify, PrettyArray } from "../../types/helpers";
import type { BucketBase } from "../helpers";

type TimeSeriesKeyValue = string | number | boolean | null;

export type TimeSeriesKey = Record<string, TimeSeriesKeyValue>;

type TimeSeriesBucket<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg extends Record<string, unknown>,
> = Prettify<
	BucketBase & {
		key: TimeSeriesKey;
	} & AppendSubAggs<BaseQuery, E, Index, Agg>
>;

type TimeSeriesBuckets<Bucket, Keyed> = Keyed extends false
	? PrettyArray<Bucket>
	: Record<string, Bucket>;

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-time-series-aggregation
 */
export type TimeSeries<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends { time_series: infer Options extends object }
	? {
			buckets: TimeSeriesBuckets<
				TimeSeriesBucket<BaseQuery, E, Index, Agg>,
				"keyed" extends keyof Options ? Options["keyed"] : true
			>;
		}
	: never;
