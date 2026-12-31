import type { estypes } from "@elastic/elasticsearch";
import type {
	AggregationOutputs,
	ElasticsearchIndex,
	ElasticsearchIndexes,
	ElasticsearchOutputFields,
	ExtractAggs,
	ExtractHasChildInnerHitsKeys,
	ExtractScriptFieldsKeys,
	InnerHitsQueryTotal,
	QueryTotal,
	RequestedIndex,
	SearchRequest,
} from "../lib";
import type { Optional, Prettify, UnionToIntersection } from "../types/helpers";

type HitFieldKeys<Query> = Extract<"fields" | "docvalue_fields", keyof Query>;

type BuildFieldsResult<
	Query extends SearchRequest,
	T_Fields,
> = "script_fields" extends keyof Query
	? Prettify<T_Fields & Record<ExtractScriptFieldsKeys<Query>, unknown>>
	: HitFieldKeys<Query> extends never
		? undefined
		: Prettify<T_Fields>;

/**
 * Infer `hits` and `aggregations` from the request while keeping the
 * combined document type for suggestions.
 *
 * @template Query - The input query type
 * @template E - Elasticsearch index map
 * @template Index - The requested index
 * @template T_Source - Output type for `_source`
 * @template T_Fields - Output type for `fields`
 * @template T_Doc - Document type for suggestions
 */
type OverrideSearchResponse<
	Query extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	T_Source = Query["_source"] extends false
		? undefined
		: ElasticsearchOutputFields<Query, E, Index, "_source">,
	T_Fields = HitFieldKeys<Query> extends never
		? {}
		: ElasticsearchOutputFields<Query, E, Index, "fields">,
	T_Doc = UnionToIntersection<T_Source | T_Fields>,
> = Prettify<
	Omit<estypes.SearchResponse<T_Doc>, "hits" | "aggregations"> & {
		hits: Omit<estypes.SearchHitsMetadata, "total" | "hits"> & {
			total: QueryTotal<Query>;
			hits: Array<
				Omit<
					estypes.SearchHit,
					"_source" | "fields" | "sort" | "inner_hits"
				> & {
					_source: T_Source;
					fields: BuildFieldsResult<Query, T_Fields>;
					sort: "sort" extends keyof Query ? estypes.SortResults : undefined;
					inner_hits: [ExtractHasChildInnerHitsKeys<Query>] extends [never]
						? undefined
						: {
								[K in ExtractHasChildInnerHitsKeys<Query> as K["name"]]: Optional<
									{
										hits: {
											total: InnerHitsQueryTotal<Query>;
											hits: Array<estypes.SearchHit<unknown>>;
										};
									},
									K["optional"]
								>;
							};
				}
			>;
		};
		aggregations: [ExtractAggs<Query>] extends [never]
			? undefined
			: AggregationOutputs<Query, Query, E, Index>;
		"~type": "TypedSearchResponse";
	}
>;

/**
 * Infer the search response, including aggregations and each hit's
 * `sort`, `_source` and `fields`.
 *
 * @template Query - The input query type
 * @template E - Elasticsearch index map
 * @template Index - The index string (defaulted via RequestedIndex<Query>)
 *
 * @see {@link https://www.elastic.co/docs/api/elasticsearch/operation/operation-search | Elasticsearch API documentation}
 */
export type TypedSearchResponse<
	Query extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string = RequestedIndex<Query>,
> =
	Index extends ElasticsearchIndex<E>
		? OverrideSearchResponse<Query, E, Index>
		: `Index '${Index}' not found`;
