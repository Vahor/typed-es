import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type {
	KeyedArrayToObject,
	PipelineBuckets,
	Prettify,
} from "../../types/helpers";
import type { AggregationFieldTypeResult, KeyedBucketBase } from "../helpers";

type RangeSpec = {
	from?: string | number | undefined;
	to?: string | number | undefined;
};

type FormatToKey<N> = undefined extends N ? "*" : string;

type RangeOutput<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg extends Record<string, unknown>,
	Ranges extends readonly RangeSpec[],
> = {
	-readonly [index in keyof Ranges]: Ranges[index] extends {
		from?: infer F;
		to?: infer T;
		key?: infer CustomKey;
	}
		? Prettify<
				KeyedBucketBase<
					undefined extends CustomKey
						? `${FormatToKey<F>}-${FormatToKey<T>}`
						: CustomKey
				> & {
					[K in "from" | "from_as_string" as F extends string | number
						? K
						: never]: K extends "from_as_string" ? string : number;
				} & {
					[K in "to" | "to_as_string" as T extends string | number
						? K
						: never]: K extends "to_as_string" ? string : number;
				}
			> &
				AppendSubAggs<BaseQuery, E, Index, Agg>
		: never;
};

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-daterange-aggregation
 */
export type DateRange<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	date_range: {
		field?: infer Field extends string;
		script?: unknown;
		keyed?: infer Keyed;
		ranges: infer Ranges;
	};
}
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			string | Date,
			Ranges extends readonly RangeSpec[]
				? {
						buckets: PipelineBuckets<
							Agg,
							Keyed extends true
								? KeyedArrayToObject<
										RangeOutput<BaseQuery, E, Index, Agg, Ranges>
									>
								: RangeOutput<BaseQuery, E, Index, Agg, Ranges>
						>;
					}
				: never,
			Field
		>
	: never;
