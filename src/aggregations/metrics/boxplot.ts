import type { ElasticsearchIndexes } from "../..";
import type { HistogramFieldResult } from "../../types/histogram-field";

type BoxplotValues = {
	min: number | "Infinity";
	max: number | "-Infinity";
	q1: number | "NaN";
	q2: number | "NaN";
	q3: number | "NaN";
	lower: number | "NaN";
	upper: number | "-Infinity";
};

type BoxplotResult<Options> = Options extends { format: string }
	? BoxplotValues & { [K in keyof BoxplotValues as `${K}_as_string`]: string }
	: BoxplotValues;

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
	? HistogramFieldResult<
			E,
			Index,
			Agg,
			number,
			BoxplotResult<Agg["boxplot"]>,
			Field
		>
	: never;
