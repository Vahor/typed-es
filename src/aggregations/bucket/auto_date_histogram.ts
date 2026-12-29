import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { DateKey, HistogramBuckets, Prettify } from "../../types/helpers";
import type { AggregationFieldTypeResult, KeyedBucketBase } from "../helpers";

type Years = `${1 | 5 | 10 | 20 | 50 | 100}y`;
type Months = `${1 | 3}M` | Years;
type Days = `${1 | 7}d` | Months;
type Hours = `${1 | 3 | 12}h` | Days;
type Minutes = `${1 | 5 | 10 | 30}m` | Hours;

type Intervals = {
	year: Years;
	month: Months;
	day: Days;
	hour: Hours;
	minute: Minutes;
	second: `${1 | 5 | 10 | 30}s` | Minutes;
};

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-autodatehistogram-aggregation
 */
export type AutoDateHistogram<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	auto_date_histogram: {
		field?: infer Field extends string;
		script?: unknown;
		minimum_interval?: infer Minimum;
		buckets?: number;
	};
}
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			string | Date,
			{
				buckets: HistogramBuckets<
					Prettify<
						KeyedBucketBase<number> & {
							key_as_string: DateKey<Agg["auto_date_histogram"]>;
						} & AppendSubAggs<BaseQuery, E, Index, Agg>
					>,
					Agg["auto_date_histogram"]["buckets"]
				>;
				interval: Minimum extends keyof Intervals
					? Intervals[Minimum]
					: Intervals["second"];
			},
			Field
		>
	: never;
