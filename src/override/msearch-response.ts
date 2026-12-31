import type { estypes } from "@elastic/elasticsearch";
import type {
	ElasticsearchIndex,
	ElasticsearchIndexes,
	RequestedIndex,
	SearchRequest,
	TypedSearchRequest,
} from "../lib";
import type {
	AlternatingPair,
	Prettify,
	RArray,
	UnionToIntersection,
} from "../types/helpers";
import type { TypedSearchResponse } from "./search-response";

type PairType<E extends ElasticsearchIndexes> = {
	header: Omit<estypes.MsearchMultisearchHeader, "index"> & {
		index?: ElasticsearchIndex<E>;
	};
	request: Omit<TypedSearchRequest<E>, "index">;
};

type PairFromSearchItem<Item> = {
	header: "index" extends keyof Item ? Pick<Item, "index"> : {};
	request: Prettify<Omit<Item, "index">>;
};

type ExtractAllPairs<Data> = Data extends readonly [
	infer Header,
	infer Request,
	...infer Rest,
]
	? [
			{ header: Header; request: Request },
			...ExtractAllPairs<
				Rest extends readonly [unknown, unknown, ...unknown[]] ? Rest : []
			>,
		]
	: Data extends readonly (infer T)[]
		? [T] extends [never]
			? []
			: Array<PairFromSearchItem<UnionToIntersection<T>>>
		: [];

/**
 * @see {@link https://www.elastic.co/docs/api/elasticsearch/operation/operation-msearch | Elasticsearch API documentation}
 */
export type TypedMsearchRequest<Indexes extends ElasticsearchIndexes> = Omit<
	estypes.MsearchRequest,
	"index" | "searches"
> & {
	index: ElasticsearchIndex<Indexes>;
	searches: MRequestSearches<Indexes>;
};

export type MRequestSearches<E extends ElasticsearchIndexes> =
	| AlternatingPair<PairType<E>["header"], PairType<E>["request"]>
	| RArray<PairType<E>["header"] | PairType<E>["request"]>;

type ParsedSearches<
	Query extends TypedMsearchRequest<E>,
	E extends ElasticsearchIndexes,
	P = ExtractAllPairs<Query["searches"]>,
> = {
	[index in keyof P]: [P[index]] extends [never]
		? never
		: P[index] extends PairType<E>
			? {
					Index: [RequestedIndex<P[index]["header"]>] extends [never]
						? RequestedIndex<Query>
						: RequestedIndex<P[index]["header"]>;
					Query: P[index]["request"];
				}
			: never;
};

type InheritRestTotalHitsAsInt<Search, Parent> = Search extends {
	rest_total_hits_as_int: unknown;
}
	? Search
	: Parent extends { rest_total_hits_as_int: infer RestTotalHitsAsInt }
		? Search & { rest_total_hits_as_int: RestTotalHitsAsInt }
		: Search;

type TypedMSearchResponseForPair<
	Query extends TypedMsearchRequest<E>,
	E extends ElasticsearchIndexes,
	Pair,
> = Pair extends {
	Index: infer Index extends string;
	Query: infer Search;
}
	? { index: Index } & Omit<
			InheritRestTotalHitsAsInt<Search, Query>,
			"index"
		> extends infer ResponseQuery extends SearchRequest
		? TypedSearchResponse<ResponseQuery, E> &
				Pick<estypes.MsearchMultiSearchItem, "status">
		: never
	: never;

/**
 * @see {@link https://www.elastic.co/docs/api/elasticsearch/operation/operation-msearch | Elasticsearch API documentation}
 */
export type TypedMSearchResponse<
	Query extends TypedMsearchRequest<E>,
	E extends ElasticsearchIndexes,
	Pairs = ParsedSearches<Query, E>,
> = Omit<estypes.MsearchResponse, "responses"> & {
	responses: {
		[Index in keyof Pairs]:
			| TypedMSearchResponseForPair<Query, E, Pairs[Index]>
			| (estypes.ErrorResponseBase & { hits: undefined });
	};
};
