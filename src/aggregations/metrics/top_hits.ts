import type {
	ElasticsearchIndexes,
	ElasticsearchOutputFields,
	InnerHitsQueryTotal,
	SearchRequest,
} from "../..";
import type { PrettyArray } from "../../types/helpers";
import type { TopHitFields } from "../../types/output-fields";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-top-hits-aggregation
 */
export type TopHits<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	top_hits: infer T extends Record<string, unknown>;
}
	? {
			hits: {
				total: InnerHitsQueryTotal<BaseQuery>;
				max_score: number | null;
				hits: PrettyArray<
					{
						_index: Index;
						_id: string;
						_source: T extends { _source: false }
							? undefined
							: ElasticsearchOutputFields<T, E, Index, "_source">;
						sort: T extends { sort: unknown } ? Array<unknown> : undefined;
						_score: number | null;
					} & TopHitFields<T, E, Index>
				>;
			};
		}
	: never;
