import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { AdjacencyMatrixKey } from "../../types/adjacency-matrix-key";
import type { PrettyArray } from "../../types/helpers";
import type { KeyedBucketBase } from "../helpers";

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
						AdjacencyMatrixKey<Extract<Keys, string>, Separator>
					> &
						AppendSubAggs<BaseQuery, E, Index, Agg>
				>;
			}
		: never
	: never;
