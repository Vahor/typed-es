import type { ElasticsearchIndexes } from "../..";
import type { Prettify } from "../../types/helpers";
import type { AggregationFieldTypeResult } from "../helpers";

type Distribution = Record<string, number> | null;

type CharacterDistribution<Options> = Options extends {
	show_distribution: true;
}
	? { distribution: Distribution }
	: true extends Options[keyof Options & "show_distribution"]
		? { distribution?: Distribution }
		: {};

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-string-stats-aggregation
 */
export type StringStats<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	string_stats: {
		field?: infer Field extends string;
		script?: unknown;
	};
}
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			string,
			Prettify<
				{
					count: number;
					min_length: number | null;
					max_length: number | null;
					avg_length: number | null;
					entropy: number | null;
				} & CharacterDistribution<Agg["string_stats"]>
			>,
			Field
		>
	: never;
