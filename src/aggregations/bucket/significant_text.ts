import type {
	ElasticsearchIndexes,
	ExtractAggs,
	InvalidPropertyTypeInAggregation,
	SearchRequest,
} from "../..";
import type { ArrayItem, Prettify, PrettyArray } from "../../types/helpers";
import type {
	AggregationFieldTypeResult,
	BucketBase,
	KeyedBucketBase,
} from "../helpers";

// NOTE: A `copy_to` target may only exist in the index, outside `_source`.
type TextFields<Options, Field extends string> = Options extends {
	source_fields: infer Sources extends string | readonly string[];
}
	? ArrayItem<Sources>
	: Field;

type SignificantTextResult<Agg> = Agg extends
	| { aggs: unknown }
	| { aggregations: unknown }
	? InvalidPropertyTypeInAggregation<
			Extract<keyof Agg, "aggs" | "aggregations">,
			Agg,
			ExtractAggs<Agg>,
			undefined,
			"no child aggregations"
		>
	: Prettify<
			BucketBase & {
				bg_count?: number;
				buckets: PrettyArray<
					KeyedBucketBase<string> & {
						score: number;
						bg_count: number;
					}
				>;
			}
		>;

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-significanttext-aggregation
 */
export type SignificantText<
	_BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends { significant_text: { field: infer Field extends string } }
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			string,
			SignificantTextResult<Agg>,
			TextFields<Agg["significant_text"], Field>
		>
	: never;
