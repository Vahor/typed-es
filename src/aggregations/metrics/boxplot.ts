import type { ElasticsearchIndexes } from "../..";
import type { AggregationFieldTypeResult } from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-boxplot-aggregation
 */
export type Boxplot<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	boxplot: {
		field?: infer Field extends string;
		script?: unknown;
	};
}
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			number,
			{
				min: number | "Infinity";
				max: number | "-Infinity";
				q1: number | "NaN";
				q2: number | "NaN";
				q3: number | "NaN";
				lower: number | "NaN";
				upper: number | "-Infinity";
			},
			Field
		>
	: never;
