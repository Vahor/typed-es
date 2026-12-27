import type {
	ElasticsearchIndexes,
	ElasticsearchOutputFields,
	InnerHitsQueryTotal,
	SearchRequest,
} from "../..";
import type { PrettyArray } from "../../types/helpers";

// NOTE: Each index can map the same field to a different type.
type TopHitFields<
	T extends Record<string, unknown>,
	E extends ElasticsearchIndexes,
	Index extends string,
> =
	Extract<"fields" | "docvalue_fields", keyof T> extends never
		? {}
		: {
				fields?: Index extends string
					? Partial<ElasticsearchOutputFields<T, E, Index, "fields">>
					: never;
			};

type ScoreSort = "_score" | { _score: unknown };
type TopHitSort<T> = T extends { sort: infer Sort }
	? Sort extends ScoreSort | readonly [] | readonly [ScoreSort]
		? unknown[] | undefined
		: unknown[]
	: undefined;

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
						sort: TopHitSort<T>;
						_score: number | null;
					} & TopHitFields<T, E, Index>
				>;
			};
		}
	: never;
