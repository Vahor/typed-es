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
import type {
	IsNever,
	Optional,
	Prettify,
	UnionToIntersection,
} from "../types/helpers";

type BuildFieldsResult<
	Query extends SearchRequest,
	T_Fields,
	T_ScriptFields extends string,
> =
	| ("fields" extends keyof Query ? T_Fields : never)
	| ("docvalue_fields" extends keyof Query ? T_Fields : never)
	| ("script_fields" extends keyof Query
			? Record<T_ScriptFields, unknown>
			: never)
	| ("fields" extends keyof Query
			? never
			: "docvalue_fields" extends keyof Query
				? never
				: "script_fields" extends keyof Query
					? never
					: undefined);

/**
 * Internal helper type that overrides the runtime Search Response
 * to provide a strongly-typed `hits` and `aggregations` payloads based on the
 * input query types.
 *
 * Keep the document type for suggestions. The query supplies its own
 * aggregation results, hits and hit sources.
 *
 * @template Query - The input query type
 * @template T_Source - Output type for _source
 * @template T_Fields - Output type for fields
 * @template T_Aggs - Output type for aggregations
 * @template T_Doc - Combined doc type (source|fields)
 */
type OverrideSearchResponse<
	Query extends SearchRequest,
	T_Source,
	T_Fields,
	T_ScriptFields extends string,
	T_Aggs,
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
					_source: Query["_source"] extends false ? undefined : T_Source;
					fields: UnionToIntersection<
						BuildFieldsResult<Query, T_Fields, T_ScriptFields>
					>;
					sort: "sort" extends keyof Query ? estypes.SortResults : undefined;
					inner_hits: IsNever<ExtractHasChildInnerHitsKeys<Query>> extends true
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
	} & {
		aggregations: IsNever<ExtractAggs<Query>> extends true
			? undefined
			: NonNullable<T_Aggs>;
	} & {
		"~type": "TypedSearchResponse";
	}
>;

/**
 *
 * Add strongly-typed `sort`, `_source`, `fields` to your search request.
 *
 * @template Query - The input query type
 * @template E - Elasticsearch index map
 * @template Index - The index string (defaulted via RequestedIndex<Query>)
 */
export type TypedSearchResponse<
	Query extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string = RequestedIndex<Query>,
> =
	Index extends ElasticsearchIndex<E>
		? OverrideSearchResponse<
				Query,
				ElasticsearchOutputFields<Query, E, Index, "_source">,
				ElasticsearchOutputFields<Query, E, Index, "fields">,
				ExtractScriptFieldsKeys<Query>,
				AggregationOutputs<Query, Query, E, Index>
			>
		: `Index '${Index}' not found`;
