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
import type {
	HitSource,
	StoredField,
	WithUrlSource,
} from "../types/requested-fields";
import type { AggregationIndexes } from "../types/runtime-fields";

// NOTE: A mapping may not store all requested fields.
type StoredFieldsResult<
	Query,
	E extends ElasticsearchIndexes,
	Index extends string,
	Requested extends string = Exclude<StoredField<Query>, "_source" | "_none_">,
> = [Requested] extends [never]
	? never
	: Partial<
			ElasticsearchOutputFields<{ fields: Requested[] }, E, Index, "fields">
		>;

type BuildFieldsResult<
	Query extends SearchRequest,
	T_Fields,
	T_ScriptFields extends string,
	T_StoredFields,
	Selected = UnionToIntersection<
		| (Extract<"fields" | "docvalue_fields", keyof Query> extends never
				? never
				: T_Fields)
		| ("script_fields" extends keyof Query
				? Record<T_ScriptFields, unknown>
				: never)
	>,
> =
	Extract<
		"fields" | "docvalue_fields" | "script_fields",
		keyof Query
	> extends never
		? T_StoredFields | undefined
		: [T_StoredFields] extends [never]
			? Selected
			: Prettify<Selected & T_StoredFields>;

/**
 * Infer `hits` and `aggregations` from the request while keeping the
 * combined document type for suggestions.
 *
 * @template Query - The input query type
 * @template T_Source - Output type for `_source`
 * @template T_Fields - Output type for `fields`
 * @template T_ScriptFields - Names of the requested script fields
 * @template T_Aggs - Output type for `aggregations`
 * @template T_Doc - Document type for suggestions
 */
type OverrideSearchResponse<
	Query extends SearchRequest,
	T_Source,
	T_Fields,
	T_ScriptFields extends string,
	T_StoredFields,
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
					_source: T_Source;
					fields: BuildFieldsResult<
						Query,
						T_Fields,
						T_ScriptFields,
						T_StoredFields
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
 * Infer the search response, including aggregations and each hit's
 * `sort`, `_source` and `fields`.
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
				HitSource<WithUrlSource<Query>, E, Index>,
				ElasticsearchOutputFields<Query, E, Index, "fields">,
				ExtractScriptFieldsKeys<Query>,
				StoredFieldsResult<Query, E, Index>,
				AggregationOutputs<Query, Query, AggregationIndexes<Query, E>, Index>
			>
		: `Index '${Index}' not found`;
