import type { estypes } from "@elastic/elasticsearch";
import type {
	ElasticsearchIndex,
	ElasticsearchIndexes,
	RequestedIndex,
	SearchRequest,
} from "../lib";
import type { Prettify } from "../types/helpers";
import type { TypedSearchResponse } from "./search-response";

/**
 * Keep the async search metadata and infer the nested `response` using
 * the same query and index map as a regular search.
 *
 * @template Query - The input query type
 * @template E - Elasticsearch index map
 * @template Index - The index string (defaulted via RequestedIndex<Query>)
 *
 * @see {@link https://www.elastic.co/docs/api/elasticsearch/operation/operation-async-search-submit | Elasticsearch API documentation}
 */
export type TypedAsyncSearchSubmitResponse<
	Query extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string = RequestedIndex<Query>,
> =
	Index extends ElasticsearchIndex<E>
		? Prettify<
				Omit<estypes.AsyncSearchSubmitResponse, "response"> & {
					response: TypedSearchResponse<Query, E>;
				}
			>
		: `Index '${Index}' not found`;
