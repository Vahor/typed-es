import type { estypes } from "@elastic/elasticsearch";
import type {
	ElasticsearchIndexes,
	OverwrittenSearchRequestFields,
	TypedClient,
	TypedSearchRequest,
	ValidateTypedSearchRequest,
} from ".";

/**
 * Return the query unchanged and infer the response from its literal fields.
 * Check aggregation diagnostics on the inferred result of `client.search`.
 *
 * @returns A query that still accepts standard options such as `timeout`,
 * `size` and `from` after creation.
 *
 * @example
 * ```typescript
 * type MyIndexes = {
 *   "products": {
 *     id: number;
 *     name: string;
 *     price: number;
 *     created_at: string;
 *   }
 * };
 *
 * const client = new Client({...}) as unknown as TypedClient<MyIndexes>;
 *
 * const query = typedEs(client, {
 *   index: "products",
 *   _source: ["id", "name"]
 * });
 *
 * const result = await client.search(query);
 * // result.hits.hits[0]._source is typed as { id: number; name: string }
 * ```
 *
 * @example
 * ```typescript
 * const query = typedEs(client, {
 *   index: "products",
 *   _source: ["id", "*_at"]
 * });
 *
 * const result = await client.search(query);
 * // result.hits.hits[0]._source is typed as { id: number; created_at: string }
 * ```
 *
 * @example
 * ```typescript
 * const query = typedEs(client, {
 *   index: "products",
 *   _source: ["name"],
 *   aggs: {
 *     price_stats: {
 *       stats: { field: "price" }
 *     }
 *   }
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
