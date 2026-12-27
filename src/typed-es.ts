import type { estypes } from "@elastic/elasticsearch";
import type {
	ElasticsearchIndexes,
	OverwrittenSearchRequestFields,
	TypedClient,
	TypedSearchRequest,
	ValidateTypedSearchRequest,
} from ".";

/**
 * Build a search request with autocomplete for `index`, `_source` and
 * `fields`. The client uses the literal query to infer hits and aggregations.
 * Check aggregation diagnostics on the inferred result of `client.search`.
 *
 * @template Indexes - Index definitions inferred from the client.
 * @template Query - The literal search request inferred from `query`.
 * @param _client - The typed client used for inference only.
 * @param query - The Elasticsearch search request.
 * @returns The same request, with standard `SearchRequest` options such as
 * `timeout`, `size` and `from` available for assignment after creation.
 *
 * @example Select fields and set a page size
 * ```typescript
 * import { type TypedClient, typedEs } from "@vahor/typed-es";
 *
 * type Indexes = { products: { id: number; name: string; price: number } };
 * declare const client: TypedClient<Indexes>;
 * const query = typedEs(client, {
 *   index: "products",
 *   _source: ["id", "name"],
 * });
 * query.size = 10;
 *
 * const result = await client.search(query);
 * const source = result.hits.hits[0]?._source;
 * //    ^? { id: number; name: string } | undefined
 * ```
 *
 * @example Match `created_at` with a wildcard
 * ```typescript
 * import { type TypedClient, typedEs } from "@vahor/typed-es";
 *
 * type Indexes = { products: { id: number; name: string; created_at: string } };
 * declare const client: TypedClient<Indexes>;
 * const query = typedEs(client, {
 *   index: "products",
 *   _source: ["id", "*_at"],
 * });
 *
 * const result = await client.search(query);
 * const source = result.hits.hits[0]?._source;
 * //    ^? { id: number; created_at: string } | undefined
 * ```
 *
 * @example Aggregate a field omitted from `_source`
 * ```typescript
 * import { type TypedClient, typedEs } from "@vahor/typed-es";
 *
 * type Indexes = { products: { name: string; price: number } };
 * declare const client: TypedClient<Indexes>;
 * const query = typedEs(client, {
 *   index: "products",
 *   _source: ["name"],
 *   aggs: { price_stats: { stats: { field: "price" } } },
 * });
 *
 * const result = await client.search(query);
 * const count = result.aggregations.price_stats.count; // number
 * ```
 *
 * @see {@link TypedClient} for client setup
 * @see {@link TypedSearchRequest} for available query options
 */
export function typedEs<
	Indexes extends ElasticsearchIndexes,
	const Query extends TypedSearchRequest<Indexes>,
>(
	_client: TypedClient<Indexes>,
	query: Query & ValidateTypedSearchRequest<Indexes, Query>,
): Query & Omit<estypes.SearchRequest, OverwrittenSearchRequestFields> {
	return query as Query &
		Omit<estypes.SearchRequest, OverwrittenSearchRequestFields>;
}
