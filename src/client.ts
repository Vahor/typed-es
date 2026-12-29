import type { Client, estypes } from "@elastic/elasticsearch";
import type {
	TransportRequestOptions,
	TransportRequestOptionsWithMeta,
	TransportRequestOptionsWithOutMeta,
	TransportResult,
} from "@elastic/transport";
import type { ElasticsearchIndexes, TypedSearchRequest } from ".";
import type { TypedAsyncSearchGetResponse } from "./override/async-search-get-response";
import type { TypedAsyncSearchSubmitResponse } from "./override/async-search-submit-response";
import type {
	TypedMSearchResponse,
	TypedMsearchRequest,
} from "./override/msearch-response";
import type { TypedSearchResponse } from "./override/search-response";

type TransportOptions =
	| TransportRequestOptionsWithMeta
	| TransportRequestOptionsWithOutMeta
	| TransportRequestOptions;

type WithTransport<
	T extends TransportOptions,
	Data,
> = T extends TransportRequestOptionsWithMeta
	? Promise<TransportResult<Data>>
	: Promise<Data>;

/**
 * Wrap the Elasticsearch client to infer search results from the query.
 *
 * @template E - Your Elasticsearch index type definitions
 *
 * @example
 * ```typescript
 * import { Client } from "@elastic/elasticsearch";
 * import { type TypedClient, typedEs } from "@vahor/typed-es";
 *
 * type MyIndexes = {
 *   "users": {
 *     id: number;
 *     name: string;
 *     email: string;
 *   }
 * };
 *
 * const client = new Client({
 *   node: "http://localhost:9200"
 * }) as unknown as TypedClient<MyIndexes>;
 *
 * const query = typedEs(client, {
 *   index: "users",
 *   _source: ["id", "name"]
 * });
 *
 * const result = await client.search(query);
 * const source = result.hits.hits[0]?._source;
 * //    ^? { id: number; name: string } | undefined
 * ```
 *
 * The cast gives the Elasticsearch client the index definitions used for
 * inference. It performs no runtime validation of the index mappings.
 */
export type TypedClient<E extends ElasticsearchIndexes> = Omit<
	Client,
	"search" | "msearch" | "asyncSearch"
> & {
	/**
	 * Search for documents and infer hits and aggregations from the request.
	 * Use `typedEs` to preserve literal field names. If you supply both `q`
	 * and a query in the request body, Elasticsearch uses `q`.
	 *
	 * With security enabled, you need `read` on the target index, data stream
	 * or alias. A point-in-time (PIT) search on an alias requires `read` on
	 * the underlying indices or data streams. For cross-cluster searches,
	 * check the remote cluster privileges.
	 *
	 * **Search slicing**
	 *
	 * Use `slice` and `pit` to page through slices independently. Elasticsearch
	 * splits the work across shards and then within each shard. With two
	 * shards and four slices, the first shard handles slices 0 and 2 and
	 * the second handles 1 and 3.
	 *
	 * Reuse the same PIT ID for all slices. Lucene document IDs can change
	 * between snapshots, so different PIT IDs can cause gaps or duplicates.
	 *
	 * @see {@link https://www.elastic.co/docs/api/elasticsearch/operation/operation-search | Elasticsearch API documentation}
	 */
	search<
		Query extends TypedSearchRequest<E>,
		O extends TransportOptions = TransportRequestOptionsWithOutMeta,
	>(query: Query, options?: O): WithTransport<O, TypedSearchResponse<Query, E>>;

	/**
	 * Run multiple independent searches in a single request. Alternate
	 * headers and request bodies in `searches`. Use `as const` to preserve
	 * each result's position in `responses`.
	 *
	 * @see {@link https://www.elastic.co/docs/api/elasticsearch/operation/operation-msearch | Elasticsearch API documentation}
	 */
	msearch<
		Query extends TypedMsearchRequest<E>,
		O extends TransportOptions = TransportRequestOptionsWithOutMeta,
	>(
		params: Query,
		options?: O,
	): WithTransport<O, TypedMSearchResponse<Query, E>>;

	asyncSearch: Omit<Client["asyncSearch"], "get" | "submit"> & {
		/**
		 * Retrieve a submitted search by ID. Pass the original query type to
		 * `client.asyncSearch.get<typeof query>({ id })` so TypeScript can infer
		 * the nested `response`.
		 *
		 * With security enabled, only the submitting user or API key can
		 * retrieve the results.
		 *
		 * @see {@link https://www.elastic.co/docs/api/elasticsearch/operation/operation-async-search-get | Elasticsearch API documentation}
		 */
		get<
			Query extends TypedSearchRequest<E>,
			O extends TransportOptions = TransportRequestOptionsWithOutMeta,
		>(
			params: estypes.AsyncSearchGetRequest,
			options?: O,
		): WithTransport<O, TypedAsyncSearchGetResponse<Query, E>>;

		/**
		 * Submit an asynchronous search. If the primary sort uses an indexed
		 * field, Elasticsearch orders shards by their minimum and maximum
		 * values and returns partial results in the requested sort order.
		 *
		 * Async search does not support scrolling or requests containing only
		 * `suggest`. Storing a response larger than 10 MB fails by default.
		 * Adjust `search.max_async_search_response_size` to change this limit.
		 *
		 * @see {@link https://www.elastic.co/docs/api/elasticsearch/operation/operation-async-search-submit | Elasticsearch API documentation}
		 */
		submit<
			Query extends TypedSearchRequest<E>,
			O extends TransportOptions = TransportRequestOptionsWithOutMeta,
		>(
			// NOTE: `typedEs` also exposes `scroll` as an optional search setting.
			params: Query extends { scroll: unknown } ? never : Query,
			options?: O,
		): WithTransport<O, TypedAsyncSearchSubmitResponse<Query, E>>;
	};
};
