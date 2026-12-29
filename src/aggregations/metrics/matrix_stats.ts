import type { ElasticsearchIndexes } from "../..";
import type { IsStringLiteral } from "../../types/helpers";
import type { AggregationFieldTypeResult } from "../helpers";

// NOTE: A single sample or constant data can leave statistics undefined.
type Statistic = number | "NaN";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-matrix-stats-aggregation
 */
export type MatrixStats<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	matrix_stats: {
		fields: infer Field extends readonly string[];
	};
}
	? {
			doc_count: number;
			// NOTE: Empty results omit `fields`. Rows can arrive in any order.
			fields?: Array<
				{
					[Name in Field[number]]: AggregationFieldTypeResult<
						E,
						Index,
						Agg,
						number,
						{
							name: Name;
							count: number;
							mean: number;
							variance: Statistic;
							skewness: Statistic;
							kurtosis: Statistic;
							covariance: Record<Field[number], Statistic>;
							correlation: {
								[K in Field[number]]: K extends Name
									? IsStringLiteral<K> extends true
										? 1
										: Statistic
									: Statistic;
							};
						},
						Name
					>;
				}[Field[number]]
			>;
		}
	: never;
