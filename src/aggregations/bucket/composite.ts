import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { DateKey, PrettyArray } from "../../types/helpers";
import type { TileKey } from "../../types/spatial-field";
import type { TermKey } from "../../types/term-key";
import type { KeyedBucketBase } from "../helpers";

type CompositeSources = readonly Record<string, unknown>[];

type SourceValue<E extends ElasticsearchIndexes, Index extends string, Source> =
	| (Source extends { terms: infer Options }
			? TermKey<E, Index, Options, "composite">
			: Source extends { geotile_grid: infer Options }
				? TileKey<Options>
				: Source extends { date_histogram: { format: string } }
					? DateKey<Source[keyof Source]>
					: Source extends { date_histogram: unknown } | { histogram: unknown }
						? number
						: unknown)
	| ("missing_bucket" extends keyof Source[keyof Source]
			? true extends Source[keyof Source]["missing_bucket"]
				? null
				: never
			: never);

type CompositeKey<
	E extends ElasticsearchIndexes,
	Index extends string,
	Sources extends CompositeSources,
> = {
	[Source in Sources[number] as keyof Source]: SourceValue<
		E,
		Index,
		Source[keyof Source]
	>;
};

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-composite-aggregation
 */
export type Composite<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	composite: { sources: infer Sources extends CompositeSources };
}
	? {
			after_key?: CompositeKey<E, Index, Sources>;
			buckets: PrettyArray<
				KeyedBucketBase<CompositeKey<E, Index, Sources>> &
					AppendSubAggs<BaseQuery, E, Index, Agg>
			>;
		}
	: never;
