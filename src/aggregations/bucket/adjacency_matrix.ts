import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { PrettyArray } from "../../types/helpers";
import type { KeyedBucketBase } from "../helpers";

// Elasticsearch orders each pair lexicographically. For unknown characters allow either order.
type PrintableAscii =
	" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~";
type Before<
	A extends string,
	B extends string,
> = A extends `${infer First}${infer Rest}`
	? B extends `${infer Other}${infer Tail}`
		? First extends Other
			? Before<Rest, Tail>
			: PrintableAscii extends `${string}${Other}${string}${First}${string}`
				? false
				: true
		: false
	: true;

type Pairs<
	A extends string,
	B extends string,
	Sep extends string,
> = A extends unknown
	? B extends unknown
		? A extends B
			? never
			: Before<A, B> extends true
				? `${A}${Sep}${B}`
				: never
		: never
	: never;
type MatrixKey<K extends string, Sep extends string> = K | Pairs<K, K, Sep>;

type DefaultSeparator = "&";
type GetSeparator<S> = S extends string ? S : DefaultSeparator;

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-adjacency-matrix-aggregation
 */
export type AdjacencyMatrix<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	adjacency_matrix: {
		filters: infer Filters;
		separator?: infer Separator;
	};
}
	? Filters extends Record<infer Keys, unknown>
		? {
				buckets: PrettyArray<
					KeyedBucketBase<
						MatrixKey<Extract<Keys, string>, GetSeparator<Separator>>
					> &
						AppendSubAggs<BaseQuery, E, Index, Agg>
				>;
			}
		: never
	: never;
